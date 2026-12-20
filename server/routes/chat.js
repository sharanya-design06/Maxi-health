const express=require('express');
const db=require('../db');
const {requireAuth}=require('../middleware/auth');
const {privacyFilter}=require('../safety/privacyFilter');
const {crisisGate}=require('../safety/crisisGate');
const {checkOutput}=require('../safety/outputCheck');
const {askTherapist}=require('../services/lyzr');
const {validateActions}=require('../services/toolValidator');
const {unwrapKey}=require('../crypto/fieldCrypto');
const router=express.Router();
const randomSession=()=>`${process.env.LYZR_AGENT_ID}-${Math.random().toString(36).slice(2,10).padEnd(8,'a')}`;
router.post('/session',requireAuth,(req,res)=>{
  const sid=randomSession(); const r=db.prepare('INSERT INTO chat_sessions(user_id,lyzr_session_id,created_at) VALUES(?,?,?)').run(req.user.uid,sid,Date.now());
  res.json({sessionId:r.lastInsertRowid,lyzrSessionId:sid});
});
router.post('/',requireAuth,async(req,res)=>{
  const filtered=privacyFilter(req.body.message||'');
  if(crisisGate(filtered)){
    db.prepare('INSERT INTO crisis_events(user_id,ts) VALUES(?,?)').run(req.user.uid,Date.now());
    return res.json({crisis:true,reply:'I’m really glad you told me. Are you in immediate danger? Call Tele-MANAS 14416 or 112 now. You deserve support right now.',helplines:[{label:'Tele-MANAS',phone:'14416'},{label:'Emergency',phone:'112'}]});
  }
  let session=db.prepare('SELECT * FROM chat_sessions WHERE id=? AND user_id=?').get(req.body.sessionId,req.user.uid);
  if(!session) return res.status(400).json({error:'Invalid chat session'});
  let reply;
  try{reply=await askTherapist({userId:req.user.uid,sessionId:session.lyzr_session_id,message:filtered});}catch{reply='I’m offline right now, but I’m still here. Try a short breathing exercise or grounding.'}
  let parsedActions=[];
  let cleanReply=reply;
  try{const fenced=reply.replace(/^```json\s*/i,'').replace(/```$/,'').trim(); const parsed=JSON.parse(fenced); if(parsed&&typeof parsed==='object'){cleanReply=parsed.reply||reply; parsedActions=validateActions(parsed.actions);}}catch{}
  if(checkOutput(cleanReply)) cleanReply="I can't help with diagnosis or medication. A doctor or counsellor is the right person for that. I'm happy to help with how you're feeling right now.";
  db.prepare('INSERT INTO messages(session_id,role,content,created_at) VALUES(?,?,?,?)').run(session.id,'user',filtered,Date.now());
  db.prepare('INSERT INTO messages(session_id,role,content,created_at) VALUES(?,?,?,?)').run(session.id,'assistant',cleanReply,Date.now());
  res.json({reply:cleanReply,actions:parsedActions});
});
router.get('/history',requireAuth,(req,res)=>{
  const rows=db.prepare(`SELECT m.* FROM messages m JOIN chat_sessions s ON s.id=m.session_id WHERE s.user_id=? ORDER BY m.created_at ASC`).all(req.user.uid);
  res.json(rows);
});
module.exports=router;
