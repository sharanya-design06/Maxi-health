const express=require('express');
const chrono=require('chrono-node');
const crypto=require('crypto');
const db=require('../db');
const {requireAuth}=require('../middleware/auth');
const {unwrapKey, encryptField, decryptField}=require('../crypto/fieldCrypto');
const router=express.Router();

router.get('/mood',requireAuth,(req,res)=>res.json(db.prepare('SELECT * FROM moods WHERE user_id=? ORDER BY created_at DESC LIMIT 30').all(req.user.uid)));
router.post('/mood',requireAuth,(req,res)=>{
 const {score,note}=req.body; if(!Number.isInteger(score)||score<1||score>5)return res.status(400).json({error:'Invalid mood'});
 db.prepare('INSERT INTO moods(user_id,score,note,created_at) VALUES(?,?,?,?)').run(req.user.uid,score,note||null,Date.now());res.status(201).json({ok:true});
});
router.get('/mood/summary',requireAuth,(req,res)=>res.json(db.prepare('SELECT score,created_at FROM moods WHERE user_id=? ORDER BY created_at DESC LIMIT 30').all(req.user.uid)));
router.get('/todos',requireAuth,(req,res)=>res.json(db.prepare('SELECT * FROM todos WHERE user_id=? ORDER BY completed, deadline').all(req.user.uid)));
router.get('/todos/due',requireAuth,(req,res)=>{
 const now=new Date();
 const rows=db.prepare('SELECT * FROM todos WHERE user_id=? AND completed=0 AND deadline IS NOT NULL AND deadline<=? AND notified_at IS NULL').all(req.user.uid,now.toISOString());
 const update=db.prepare('UPDATE todos SET notified_at=? WHERE id=? AND user_id=?');
 rows.forEach(r=>update.run(Date.now(),r.id,req.user.uid));
 res.json(rows);
});
router.post('/todos',requireAuth,(req,res)=>{
 if(!req.body.title||req.body.title.length>120)return res.status(400).json({error:'Invalid title'});
 if(!req.body.deadline||Number.isNaN(Date.parse(req.body.deadline)))return res.status(400).json({error:'Date and time are required'});
 const r=db.prepare('INSERT INTO todos(user_id,title,deadline,priority,created_at) VALUES(?,?,?,?,?)').run(req.user.uid,req.body.title,new Date(req.body.deadline).toISOString(),req.body.priority||'normal',Date.now());
 res.status(201).json({id:r.lastInsertRowid});
});
router.put('/todos',requireAuth,(req,res)=>{
 if(!req.body.deadline||Number.isNaN(Date.parse(req.body.deadline)))return res.status(400).json({error:'Date and time are required'});
 db.prepare('UPDATE todos SET title=?,deadline=?,priority=?,completed=? WHERE id=? AND user_id=?').run(req.body.title,new Date(req.body.deadline).toISOString(),req.body.priority||'normal',req.body.completed?1:0,req.body.id,req.user.uid);res.json({ok:true});
});
router.delete('/todos',requireAuth,(req,res)=>{db.prepare('DELETE FROM todos WHERE id=? AND user_id=?').run(req.body.id,req.user.uid);res.json({ok:true});});
router.post('/reminders/parse',requireAuth,(req,res)=>{const results=chrono.parse(req.body.text||''); res.json({when:results[0]?.start?.date()||null,text:req.body.text||''});});
router.get('/reminders',requireAuth,(req,res)=>res.json(db.prepare('SELECT * FROM reminders WHERE user_id=? AND dismissed=0').all(req.user.uid)));
router.post('/reminders',requireAuth,(req,res)=>{const when=req.body.when||req.body.due_at;if(!when||Number.isNaN(Date.parse(when)))return res.status(400).json({error:'Invalid date'});const r=db.prepare('INSERT INTO reminders(user_id,text,due_at,created_at) VALUES(?,?,?,?)').run(req.user.uid,req.body.text||'Reminder',new Date(when).toISOString(),Date.now());res.status(201).json({id:r.lastInsertRowid});});
router.delete('/reminders',requireAuth,(req,res)=>{db.prepare('DELETE FROM reminders WHERE id=? AND user_id=?').run(req.body.id,req.user.uid);res.json({ok:true});});
router.get('/reminders/due',requireAuth,(req,res)=>{const now=Date.now();const rows=db.prepare('SELECT * FROM reminders WHERE user_id=? AND dismissed=0').all(req.user.uid).filter(r=>new Date(r.snooze_until||r.due_at).getTime()<=now);res.json(rows);});
router.post('/reminders/:id/snooze',requireAuth,(req,res)=>{const mins=Number(req.params.minutes||req.body.minutes||5); const r=db.prepare('SELECT * FROM reminders WHERE id=? AND user_id=?').get(req.params.id,req.user.uid);if(!r)return res.status(404).json({error:'Not found'});const base=r.snooze_until?new Date(r.snooze_until):new Date(r.due_at);db.prepare('UPDATE reminders SET snooze_until=? WHERE id=?').run(new Date(Math.max(base.getTime(),Date.now())+mins*60000).toISOString(),r.id);res.json({ok:true});});
router.get('/routines',requireAuth,(req,res)=>res.json(db.prepare('SELECT * FROM routines WHERE user_id=?').all(req.user.uid)));
router.post('/routines',requireAuth,(req,res)=>{
 if(!String(req.body.name||'').trim())return res.status(400).json({error:'Routine title is required'});
 const cadence=['Daily','Weekdays','Weekends','Specific days'].includes(req.body.cadence)?req.body.cadence:'Daily';
 if(cadence==='Specific days'&&(!Array.isArray(req.body.specificDays)||!req.body.specificDays.length))return res.status(400).json({error:'Select at least one specific day'});
 const name=String(req.body.name).trim();
 const recent=db.prepare('SELECT id FROM routines WHERE user_id=? AND lower(name)=lower(?) AND created_at>? ORDER BY created_at DESC LIMIT 1').get(req.user.uid,name,Date.now()-3000);
 if(recent)return res.status(409).json({error:'This routine was just created'});
 const r=db.prepare('INSERT INTO routines(user_id,name,time_of_day,items,ticks,cadence,reminder_time,created_at) VALUES(?,?,?,?,?,?,?,?)').run(req.user.uid,String(req.body.name).trim(),req.body.timeOfDay||'Morning',JSON.stringify(req.body.items||[]),JSON.stringify({days:Array.isArray(req.body.specificDays)?req.body.specificDays:[]}),cadence,req.body.reminderTime||null,Date.now());
 res.status(201).json({id:r.lastInsertRowid});
});
router.put('/routines',requireAuth,(req,res)=>{db.prepare('UPDATE routines SET name=?,time_of_day=?,items=?,cadence=?,reminder_time=? WHERE id=? AND user_id=?').run(req.body.name,req.body.timeOfDay||'Morning',JSON.stringify(req.body.items||[]),req.body.cadence||'Daily',req.body.reminderTime||null,req.body.id,req.user.uid);res.json({ok:true});});
router.delete('/routines',requireAuth,(req,res)=>{db.prepare('DELETE FROM routines WHERE id=? AND user_id=?').run(req.body.id,req.user.uid);res.json({ok:true});});
router.post('/routines/:id/tick',requireAuth,(req,res)=>{
 const r=db.prepare('SELECT * FROM routines WHERE id=? AND user_id=?').get(req.params.id,req.user.uid);
 if(!r)return res.status(404).json({error:'Not found'});
 let ticks=JSON.parse(r.ticks||'{}');
 const today=new Date().toISOString().slice(0,10);
 if(Array.isArray(req.body.indexes)&&req.body.indexes.length) ticks[today]=req.body.indexes;
 else delete ticks[today];
 db.prepare('UPDATE routines SET ticks=? WHERE id=?').run(JSON.stringify(ticks),r.id);
 res.json({ok:true});
});
router.get('/journal',requireAuth,(req,res)=>{
 const u=db.prepare('SELECT wrapped_key FROM users WHERE id=?').get(req.user.uid);
 const key=unwrapKey(u.wrapped_key);
 const entries=db.prepare('SELECT id,title,created_at FROM journal_entries WHERE user_id=? ORDER BY created_at DESC').all(req.user.uid);
 res.json(entries.map(entry=>({id:entry.id,title:decryptField(entry.title,key)||'Untitled entry',created_at:entry.created_at})));
});
router.post('/journal',requireAuth,(req,res)=>{const u=db.prepare('SELECT wrapped_key FROM users WHERE id=?').get(req.user.uid);const key=unwrapKey(u.wrapped_key);const r=db.prepare('INSERT INTO journal_entries(user_id,title,content,created_at) VALUES(?,?,?,?)').run(req.user.uid,encryptField(req.body.title||'',key),encryptField(req.body.content||'',key),Date.now());res.status(201).json({id:r.lastInsertRowid});});
router.get('/journal/:id',requireAuth,(req,res)=>{const r=db.prepare('SELECT * FROM journal_entries WHERE id=? AND user_id=?').get(req.params.id,req.user.uid);if(!r)return res.status(404).json({error:'Not found'});const u=db.prepare('SELECT wrapped_key FROM users WHERE id=?').get(req.user.uid);const key=unwrapKey(u.wrapped_key);res.json({id:r.id,title:decryptField(r.title,key),content:decryptField(r.content,key),created_at:r.created_at});});
router.delete('/journal',requireAuth,(req,res)=>{db.prepare('DELETE FROM journal_entries WHERE id=? AND user_id=?').run(req.body.id,req.user.uid);res.json({ok:true});});
router.get('/settings',requireAuth,(req,res)=>{const r=db.prepare('SELECT data FROM settings WHERE user_id=?').get(req.user.uid);res.json(r?JSON.parse(r.data):{})});
router.put('/settings',requireAuth,(req,res)=>{db.prepare('INSERT INTO settings(user_id,data) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data').run(req.user.uid,JSON.stringify(req.body));res.json({ok:true});});
router.get('/export',requireAuth,(req,res)=>{
 const user=db.prepare('SELECT email,display_name,consent FROM users WHERE id=?').get(req.user.uid);
 res.json({user,moods:db.prepare('SELECT score,note,created_at FROM moods WHERE user_id=?').all(req.user.uid),todos:db.prepare('SELECT * FROM todos WHERE user_id=?').all(req.user.uid)});
});
router.delete('/account',requireAuth,(req,res)=>{db.prepare('DELETE FROM users WHERE id=?').run(req.user.uid);res.clearCookie('token');res.json({ok:true});});
router.post('/share/mood',requireAuth,(req,res)=>{const token=crypto.randomBytes(18).toString('hex');db.prepare('INSERT INTO share_links(token,user_id,expires_at) VALUES(?,?,?)').run(token,req.user.uid,Date.now()+86400000);res.json({token,url:`#/share/${token}`});});
module.exports=router;
