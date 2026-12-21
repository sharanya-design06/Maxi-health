const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { createDataKey, wrapKey } = require('../crypto/fieldCrypto');
const router = express.Router();

function cookie(res, token) {
  res.cookie('token', token, { httpOnly:true, sameSite:'strict', secure:process.env.NODE_ENV==='production', maxAge:7*24*60*60*1000 });
}
router.post('/register', async (req,res,next)=>{
 try{
  const email=String(req.body.email||'').trim().toLowerCase();
  const password=String(req.body.password||'');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<10) return res.status(400).json({error:'Please check your details'});
  if(db.prepare('SELECT id FROM users WHERE email=?').get(email)) return res.status(400).json({error:'Unable to create account'});
  const hash=await bcrypt.hash(password,12);
  const key=createDataKey();
  const info=db.prepare('INSERT INTO users(email,display_name,password_hash,wrapped_key,consent,created_at) VALUES(?,?,?,?,?,?)')
    .run(email,String(req.body.displayName||''),hash,wrapKey(key),JSON.stringify({}),Date.now());
  const token=jwt.sign({uid:info.lastInsertRowid,email},process.env.JWT_SECRET,{expiresIn:'7d'});
  cookie(res,token); res.status(201).json({ok:true});
 }catch(e){next(e)}
});
router.post('/login', async (req,res)=>{
  const email=String(req.body.email||'').trim().toLowerCase();
  const password=String(req.body.password||'');
  const user=db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if(!user||!(await bcrypt.compare(password,user.password_hash))) return res.status(401).json({error:'Email or password is incorrect'});
  const token=jwt.sign({uid:user.id,email:user.email},process.env.JWT_SECRET,{expiresIn:'7d'});
  cookie(res,token); res.json({ok:true});
});
router.post('/logout',(req,res)=>{res.clearCookie('token');res.json({ok:true});});
router.get('/me', requireAuth,(req,res)=>{
  const u=db.prepare('SELECT id,email,display_name,consent FROM users WHERE id=?').get(req.user.uid);
  if(!u){res.clearCookie('token');return res.status(401).json({error:'Authentication required'});}
  res.json({id:u.id,email:u.email,displayName:u.display_name,consent:u.consent?JSON.parse(u.consent):null});
});
router.get('/consent',requireAuth,(req,res)=>{
  const u=db.prepare('SELECT consent FROM users WHERE id=?').get(req.user.uid);
  if(!u){res.clearCookie('token');return res.status(401).json({error:'Authentication required'});}
  res.json(JSON.parse(u.consent||'{}'));
});
router.put('/consent',requireAuth,(req,res)=>{
  const u=db.prepare('SELECT id FROM users WHERE id=?').get(req.user.uid);
  if(!u){res.clearCookie('token');return res.status(401).json({error:'Authentication required'});}
  db.prepare('UPDATE users SET consent=? WHERE id=?').run(JSON.stringify({...req.body,updatedAt:Date.now()}),req.user.uid); res.json({ok:true});
});
module.exports=router;
