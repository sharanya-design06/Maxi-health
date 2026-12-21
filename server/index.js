require('dotenv').config();
const path=require('path');
const express=require('express');
const cookieParser=require('cookie-parser');
const helmet=require('helmet');
const rateLimit=require('express-rate-limit');
const db=require('./db');

const app=express();
app.set('trust proxy',1);
app.use(helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],scriptSrc:["'self'"],styleSrc:["'self'","'unsafe-inline'"],imgSrc:["'self'",'data:'],connectSrc:["'self'"]}}}));
app.use(express.json({limit:'100kb'}));
app.use(cookieParser());
const authAttemptLimiter=rateLimit({windowMs:15*60*1000,max:30,standardHeaders:true,legacyHeaders:false,handler:(req,res)=>res.status(429).json({error:'Too many attempts. Please wait and try again.'})});
app.post(['/api/auth/login','/api/auth/register'],authAttemptLimiter);
app.use('/api/chat',rateLimit({windowMs:60*1000,max:30,standardHeaders:true,legacyHeaders:false}));
app.use('/api/auth',require('./routes/auth'));
app.use('/api/chat',require('./routes/chat'));
app.use('/api',require('./routes/features'));
app.get('/api/health',(req,res)=>res.json({status:'ok'}));
app.get('/api/share/:token',(req,res)=>{
 const share=db.prepare('SELECT * FROM share_links WHERE token=? AND expires_at>?').get(req.params.token,Date.now());
 if(!share)return res.status(404).json({error:'Link unavailable'});
 res.json(db.prepare('SELECT score,created_at FROM moods WHERE user_id=? ORDER BY created_at').all(share.user_id));
});
app.use(express.static(path.join(__dirname,'..','public')));
app.use((err,req,res,next)=>{console.error('Request failed',err?.name||'unknown',String(err?.stack||'').split('\\n').slice(0,3).join(' | '));res.status(500).json({error:'Unexpected server error'});});

const port=Number(process.env.PORT||3000);
app.listen(port,'0.0.0.0',()=>console.log(`Running at http://localhost:${port}`));
