import {api} from './api.js';
import {Companion} from './character.js';

const app=document.querySelector('#app');
let me=null;
let companion=null;
const routes=['','home','chat','mood','todo','routines','breathe','ground','journal','settings','privacy','signin','signup','login','register','about','help','terms','onboarding','consent'];
function route(){return (location.hash.slice(2)||'');}
function normalizedRoute(r){
 if(r==='signup'||r==='register') return 'register';
 if(r==='signin'||r==='login') return 'login';
 if(r==='todo'||r==='assistant/todos') return 'todo';
 if(r==='routines'||r==='assistant/routines') return 'routines';
 if(r==='breathe'||r==='coping/breathing') return 'breathe';
 if(r==='ground'||r==='coping/grounding') return 'ground';
 return r;
}
function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function signedInInitials(){
 const name=String(me?.displayName||me?.display_name||'').trim();
 const source=name || String(me?.email||'').split('@')[0].replace(/[._-]+/g,' ');
 const parts=source.split(/\s+/).filter(Boolean);
 if(parts.length>1) return (parts[0][0]+parts[parts.length-1][0]).toUpperCase();
 return (parts[0]||'U').slice(0,2).toUpperCase();
}
function profileButton(extraClass=''){
 const initials=signedInInitials();
 return `<button type="button" class="profile-button ${extraClass}" data-profile aria-label="Open Settings for ${esc(initials)}" title="Account settings">${esc(initials)}</button>`;
}
async function boot(){
 try{me=await api('/auth/me')}catch{me=null}
 const r=normalizedRoute(route());
 if(!me&&['','about','help','privacy','terms'].includes(r)){renderPublic(r||'landing');return}
 if(!me&&['breathe','ground'].includes(r)){renderPublicExercise(r);return}
 if(!me&&(r==='login'||r==='register')){renderAuth(r==='register'?'signup':'signin');return}
 if(r==='privacy'){
   if(me) renderApp(r); else { app.innerHTML=`<main class="consent">${privacyPage()}<p><a href="#/signin">Back to sign in</a></p></main>`; }
   return;
 }
 if(!me){location.hash='#/login';return}
 if(me&&['login','register'].includes(r)){location.hash='#/home';return}
 if(me&&r===''){location.hash='#/home';return}
 if(r==='onboarding'||r==='consent') {renderConsent();return}
 renderApp(r);
}
function companionMarkup(){return `<div class="companion-wrap" id="companion"></div>`}
function publicHeader(active=''){
 return `<header class="public-header"><a class="brand" href="#/" aria-label="Maxi home"><span class="brand-mark">M</span><span>Maxi</span></a><nav aria-label="Primary"><a ${active==='about'?'aria-current="page"':''} href="#/about">About & safety</a><a ${active==='help'?'aria-current="page"':''} href="#/help">Help Now</a><a href="#/privacy">Privacy</a></nav><div class="public-actions"><a class="btn btn-ghost" href="#/login">Log in</a><a class="btn btn-primary" href="#/register">Register</a></div></header>`;
}
function mountLandingMascotVideo(){
 const video=document.querySelector('#landing-mascot-source');
 const canvas=document.querySelector('#landing-mascot-canvas');
 if(!video||!canvas)return;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)return;
 function drawFrame(){
  if(!video.videoWidth||!video.videoHeight)return;
  const scale=Math.min(1,640/Math.max(video.videoWidth,video.videoHeight));
  const width=Math.max(1,Math.round(video.videoWidth*scale));
  const height=Math.max(1,Math.round(video.videoHeight*scale));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;canvas.style.aspectRatio=`${width} / ${height}`;}
  ctx.drawImage(video,0,0,width,height);
  const image=ctx.getImageData(0,0,width,height);
  const pixels=image.data;
  for(let i=0;i<pixels.length;i+=4){
   const red=pixels[i],green=pixels[i+1],blue=pixels[i+2];
   const excess=green-Math.max(red,blue);
   if(excess<=18)continue;
   const amount=Math.max(0,Math.min(1,(excess-18)/62));
   const key=amount*amount*(3-2*amount);
   pixels[i+3]=Math.round(pixels[i+3]*(1-key));
   pixels[i+1]=Math.round(green-excess*key*.88);
  }
  ctx.putImageData(image,0,0);
 }
 function nextFrame(){
  drawFrame();
  if(!video.ended&&typeof video.requestVideoFrameCallback==='function')video.requestVideoFrameCallback(nextFrame);
 }
 video.addEventListener('loadeddata',()=>{
  drawFrame();
  if(typeof video.requestVideoFrameCallback==='function')video.requestVideoFrameCallback(nextFrame);
 });
 video.addEventListener('seeked',drawFrame);
 video.addEventListener('ended',drawFrame);
 video.muted=true;
 video.play().catch(()=>canvas.classList.add('landing-mascot-video-error'));
}
function renderPublic(r){
 const header=publicHeader(r==='about'?'about':r==='help'?'help':'');
 if(r==='help') {
  app.innerHTML=`${header}<main class="public-main help-page"><section class="help-hero"><p class="eyebrow">Immediate support</p><h1>Help is available now.</h1><p>You do not need an account to use this page.</p></section><section class="helpline-grid"><a class="helpline-card urgent" href="tel:14416"><span>Tele-MANAS</span><strong>14416</strong><small>Call now</small></a><a class="helpline-card" href="tel:112"><span>Emergency</span><strong>112</strong><small>Call now</small></a></section><section class="public-exercises"><a href="#/breathe">Start breathing</a><a href="#/ground">Start grounding</a></section></main>`;
  return;
 }
 if(r==='about'||r==='privacy'||r==='terms'){
  const title=r==='about'?'About Maxi':r==='privacy'?'Privacy & data protection':'Terms of use';
  app.innerHTML=`${header}<main class="public-main legal-page"><p class="eyebrow">${r==='about'?'Safety, privacy and purpose':'Document'}</p><h1>${title}</h1><section class="prose-card">${r==='about'?'<p>Maxi is a virtual wellness companion for adults that supports mood, stress and daily routines.</p><p><strong>Maxi is an AI companion, not a doctor or licensed therapist.</strong> It does not diagnose conditions or discuss medication as advice.</p><p>Every chat message passes a privacy filter and crisis gate. If the crisis gate triggers, Maxi directs the person to immediate support rather than contacting an AI agent.</p>':r==='privacy'?'<p>Maxi follows a minimum-data approach. Information is collected only for the features you choose, with item-by-item consent and clear export and deletion controls.</p><p>Sensitive fields are encrypted and the app is not clinically validated. This page is not legal advice.</p>':'<p>Maxi is an adult wellness tool, not a clinical or emergency service. Use of the service does not create a therapeutic relationship.</p>'}</section><div class="legal-actions"><a class="btn btn-primary" href="#/register">Register</a><a class="btn btn-ghost" href="#/">Back home</a></div></main>`;
  return;
 }
 app.innerHTML=`${header}<main class="landing"><section class="landing-copy"><p class="eyebrow">A little support for the whole day</p><h1>Meet <em>Maxi</em>, your calm companion.</h1><p class="lead">A friendly space for academic stress, daily routines and small moments of care.</p><div class="landing-actions"><a class="btn btn-primary" href="#/register">Create account</a><a class="text-link" href="#/login">Already have an account? Log in</a></div><p class="disclaimer">Maxi is an AI companion, not a doctor or therapist.</p></section><section class="landing-art"><div class="orb orb-one"></div><div class="orb orb-two"></div><div class="landing-mascot-video"><video id="landing-mascot-source" src="/assets/character/character_greenscreen.mp4" autoplay muted playsinline preload="auto" aria-hidden="true"></video><canvas id="landing-mascot-canvas" role="img" aria-label="Animated Maxi companion"></canvas></div><div class="floating-note note-one">One small step</div><div class="floating-note note-two">I’m here with you</div></section></main>`;
 mountLandingMascotVideo();
}
function renderPublicExercise(r){
 const header=publicHeader();
 app.innerHTML=`${header}<main class="public-main exercise-public"><p class="eyebrow">${r==='breathe'?'Breathing':'Grounding'}</p><h1>${r==='breathe'?'Take one gentle breath':'Use your senses'}</h1>${r==='breathe'?'<div id="public-breathing"></div>':'<div class="ground-card"><h2>Find 5 things you can see.</h2><input aria-label="A thing you can see" placeholder="Type one thing…"><button id="ground-next-public" class="btn btn-primary">Next</button></div>'}<p><a href="#/help">Back to Help Now</a></p></main>`;
 if(r==='breathe') mountBreathingGuide(document.querySelector('#public-breathing'));
 const next=document.querySelector('#ground-next-public');
 if(next) next.addEventListener('click',()=>{next.closest('.ground-card').querySelector('h2').textContent='Notice 4 things you can feel.'});
}
function authShell(type){
 const signup=type==='signup';
 app.innerHTML=`${publicHeader()}<main class="auth-page"><section class="auth-art"><img class="auth-mood-mascot" src="/assets/moods/mood-3%20(2).png" alt="Maxi smiling"><div class="speech">Welcome ${signup?'to Maxi':'back'}, I'm glad you're here.</div></section><section class="auth-panel"><div class="auth-form"><p class="eyebrow">${signup?'Start gently':'Good to see you'}</p><h1>${signup?'Create your account':'Log in'}</h1><p class="auth-lead">${signup?'Make a little room for support and routines.':'Continue at your own pace.'}</p><form id="auth-form">${signup?'<label>Display name (optional)<input name="displayName" autocomplete="name" placeholder="How should Maxi address you?"></label>':''}<label>Email address<input name="email" type="email" autocomplete="email" required placeholder="you@example.com"></label><label>Password<input name="password" type="password" autocomplete="${signup?'new-password':'current-password'}" required minlength="${signup?10:1}" placeholder="${signup?'At least 10 characters':'Your password'}"></label>${signup?'<label>Confirm password<input name="confirm" type="password" autocomplete="new-password" required></label><label class="check"><input name="consentRequired" type="checkbox" required><span>I am 18 or older and understand Maxi is an AI companion, not a doctor or therapist.</span></label>':''}<div id="auth-error" aria-live="polite"></div><button class="btn btn-primary btn-full" type="submit">${signup?'Create account':'Log in'}</button></form><p class="auth-switch">${signup?'Already have an account? <a href="#/login">Log in</a>':'New here? <a href="#/register">Create an account</a>'}</p><p class="disclaimer">Maxi is an AI companion, not a doctor or therapist · <a href="#/privacy">Privacy</a></p></div></section></main>`;
 document.querySelector('#auth-form').addEventListener('submit',async e=>{
  e.preventEventDefault?e.preventEventDefault():e.preventDefault();
  const fd=new FormData(e.currentTarget), data={email:fd.get('email'),password:fd.get('password'),displayName:fd.get('displayName')};
  if(signup&&data.password!==fd.get('confirm')){document.querySelector('#auth-error').textContent='Passwords do not match';return}
  try{await api(signup?'/auth/register':'/auth/login',{method:'POST',body:data});location.hash=signup?'#/consent':'#/home';boot()}catch(err){document.querySelector('#auth-error').textContent=signup?err.message:'Email or password is incorrect'}
 });
}
function renderAuth(type){authShell(type)}
function renderConsent(){
 app.innerHTML=`<main class="consent consent-page">
   <div class="consent-content">
     <p class="eyebrow">Your choices</p>
     <h1>Choose what Maxi can store</h1>
     <p>I am an AI companion, not a therapist. I am an AI.</p>
     <form id="consent-form">
       <div class="consent-options">
         ${[['required','Required to use the app'],['chats','Store my chat messages'],['moods','Store my mood check-ins'],['journal','Store my journal'],['todos','Store my to-dos and reminders'],['trusted','Share my trusted contact in Help Now']].map(([k,l])=>`<label class="check"><input type="checkbox" name="${k}" ${k==='required'?'checked disabled':''}><span>${l}</span></label>`).join('')}
       </div>
       <button class="primary consent-continue" type="submit">Continue</button>
     </form>
   </div>
 </main>`;
 document.querySelector('#consent-form').addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);const consent={required:true};['chats','moods','journal','todos','trusted'].forEach(k=>consent[k]=fd.has(k));await api('/auth/consent',{method:'PUT',body:consent});location.hash='#/home';boot();});
}
function nav(){return `<aside class="app-sidebar"><a class="brand sidebar-brand" href="#/home"><span class="brand-mark">M</span><span>Maxi</span></a><nav class="side-nav" aria-label="Main navigation"><a href="#/home" data-nav="home"><span>⌂</span>Home</a><a href="#/chat" data-nav="chat"><span>•••</span>Companion</a><a href="#/mood" data-nav="mood"><span>◉</span>Mood</a><a href="#/todo" data-nav="todo"><span>✓</span>To-do</a><a href="#/routines" data-nav="routines"><span>↻</span>Routines</a><a href="#/breathe" data-nav="breathe"><span>◌</span>Breathing</a><a href="#/ground" data-nav="ground"><span>◎</span>Grounding</a><a href="#/journal" data-nav="journal"><span>▤</span>Journal</a></nav><div class="side-footer"><a href="#/settings">Settings</a></div></aside>`}
function renderApp(r){
 app.innerHTML=`<div class="app-shell">${nav()}<main id="page" class="app-main"></main><button class="help" id="help" aria-haspopup="dialog">Help Now</button></div>`;
 const page=document.querySelector('#page');
 const titles={home:'Good to see you',chat:'Your companion',mood:'Mood check-in',todo:'To-do list',routines:'Routines',breathe:'Guided breathing',ground:'Grounding',journal:'Private journal',settings:'Settings',privacy:'Privacy'};
 if(r==='chat'){
   page.innerHTML=`<header class="chat-topbar"><div><p class="eyebrow">MAXI</p><h1>Your companion.</h1><span class="chat-disclaimer">AI companion, not a therapist</span></div>${profileButton('chat-profile')}</header><div id="chat-stage" class="chat-stage"><div class="chat-companion"><img class="chat-mascot-video" src="/assets/character/character_hug_then_stand_transparent.webp" alt="Animated Maxi companion"></div><div id="messages" class="chat-messages" aria-live="polite"></div></div>`;
   document.querySelector('#page').classList.add('chat-page');
 } else {
   page.innerHTML=`<header class="app-topbar"><div><p class="eyebrow">Maxi</p><h1>${titles[r]||r}</h1></div>${profileButton('page-profile')}</header>${r==='privacy'?privacyPage():''}`;
 }
 document.querySelectorAll('[data-profile]').forEach(button=>button.addEventListener('click',()=>{location.hash='#/settings';}));
 document.querySelectorAll('.side-nav a').forEach(a=>a.classList.toggle('active',a.dataset.nav===r));
 document.querySelector('#help').onclick=()=>openHelpNow();
 if(pages[r])pages[r]();
 else if(r!=='privacy')page.insertAdjacentHTML('beforeend','<p>Choose an activity from the sidebar.</p>');
}
function openHelpNow(){
 let panel=document.querySelector('#help-panel');
 if(!panel){panel=document.createElement('section');panel.id='help-panel';panel.className='help-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','help-title');document.body.append(panel)}
 panel.innerHTML=`<button class="panel-close" aria-label="Close Help Now">×</button><p class="eyebrow">Immediate support</p><h2 id="help-title">Help Now</h2><p>If you are in immediate danger, call emergency services.</p><a class="helpline-row" href="tel:14416"><span>Tele-MANAS</span><strong>14416</strong></a><a class="helpline-row" href="tel:112"><span>Emergency</span><strong>112</strong></a><a class="panel-action" href="#/ground">Start grounding</a><p class="panel-foot">Maxi never contacts anyone automatically.</p>`;
 panel.classList.add('open');
 panel.querySelector('.panel-close').onclick=()=>panel.classList.remove('open');
}
function privacyPage(){return `<section class="card"><p>Maxi stores only information you choose to keep, uses field encryption for sensitive entries, and does not provide clinical validation or diagnosis.</p><p>This app is not clinically validated.</p></section>`}
let activeBreathingCleanup=null;
function mountBreathingGuide(container){
 if(activeBreathingCleanup) activeBreathingCleanup();
 container.insertAdjacentHTML('beforeend',`
  <section class="breathing-guide breathing-card">
   <div class="breathing-character" aria-label="Mood character breathing guide">
    <svg class="breathing-svg" viewBox="0 0 320 320" width="260" height="260" role="img" aria-hidden="true">
     <defs>
      <mask id="breathing-mascot-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="320" height="320"><image href="/assets/maxi-breathe.png" x="28" y="20" width="264" height="264" preserveAspectRatio="xMidYMid meet"/></mask>
      <linearGradient id="breathing-blue" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8cc9e2"/><stop offset="1" stop-color="#d4eef8"/></linearGradient>
     </defs>
     <g mask="url(#breathing-mascot-mask)" pointer-events="none"><rect class="breathing-fill" x="28" y="284" width="264" height="0" fill="url(#breathing-blue)" opacity=".52"/><path class="breathing-wave" d="M28 320L292 320L292 320L28 320Z" fill="url(#breathing-blue)" opacity=".62"/></g>
     <image href="/assets/maxi-breathe.png" x="28" y="20" width="264" height="264" preserveAspectRatio="xMidYMid meet"/>
    </svg>
    <div class="breathing-aura" aria-hidden="true"></div>
   </div>
   <div class="breathing-status"><p id="breathing-phase" class="breathing-phase" aria-live="polite">Ready</p><p id="breathing-count" class="breathing-count">4</p></div>
   <div class="breathing-controls">
    <label for="breathing-preset">Preset</label>
    <select id="breathing-preset"><option value="box">Box 4-4-4-4</option><option value="478">Relax 4-7-8</option><option value="46">Calm 4-6</option></select>
    <button id="breathing-toggle" class="primary" type="button"><span aria-hidden="true">▶</span> Play</button>
   </div>
  </section>`);
 const root=container.querySelector('.breathing-guide');
 const character=root.querySelector('.breathing-character');
 const svg=root.querySelector('.breathing-svg');
 const fill=root.querySelector('.breathing-fill');
 const phase=root.querySelector('#breathing-phase');
 const count=root.querySelector('#breathing-count');
 const toggle=root.querySelector('#breathing-toggle');
 const preset=root.querySelector('#breathing-preset');
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const presets={box:[['Inhale',4],['Hold',4],['Exhale',4],['Hold',4]],'478':[['Inhale',4],['Hold',7],['Exhale',8]],'46':[['Inhale',4],['Exhale',6]]};
 let running=false,paused=false,phaseIndex=0,phaseElapsed=0,lastTime=0,raf=0;
 function sequence(){return preset.value==='478'?presets['478']:preset.value==='46'?presets['46']:presets.box;}
 function setFill(level){
  const bottom=302, top=38, clamped=Math.max(0,Math.min(1,level));
  const height=(bottom-top)*clamped;
  if(clamped<=0.001){fill.setAttribute('y','302');fill.setAttribute('height','0');}else{fill.setAttribute('y',String(bottom-height));fill.setAttribute('height',String(height));}
  const wave=root.querySelector('.breathing-wave');
  if(wave){
   const surface=bottom-height;
   wave.setAttribute('d',clamped<=0.001?'M24 320L296 320L296 320L24 320Z':`M24 ${surface}Q94 ${surface-7} 160 ${surface}T296 ${surface}L296 320L24 320Z`);
  }
 }
 function render(){
  const seq=sequence(),[name,duration]=seq[phaseIndex];
  phase.textContent=name;
  const elapsed=Math.min(phaseElapsed,duration);
  count.textContent=Math.max(0,Math.ceil(duration-elapsed));
  let level=0;
  if(name==='Inhale')level=elapsed/duration;
  if(name==='Exhale')level=1-(elapsed/duration);
  if(name==='Hold') level=phaseIndex===seq.length-1?0:1;
  setFill(level);
  character.classList.toggle('hold-full',name==='Hold');
  if(!reduced){
   const scale=name==='Inhale'?1+.12*(elapsed/duration):name==='Exhale'?1.12-.12*(elapsed/duration):name==='Hold'?1.12:1;
   svg.style.transform=`scale(${scale})`;
  }
 }
 function tick(now){
  if(!running||paused)return;
  if(!lastTime)lastTime=now;
  phaseElapsed+=(now-lastTime)/1000;lastTime=now;
  const seq=sequence();
  if(phaseElapsed>=seq[phaseIndex][1]){phaseElapsed=0;phaseIndex=(phaseIndex+1)%seq.length;}
  render();raf=requestAnimationFrame(tick);
 }
 function play(){
  running=true;paused=false;lastTime=0;toggle.innerHTML='<span aria-hidden="true">Ⅱ</span> Pause';raf=requestAnimationFrame(tick);
 }
 function pause(){
  running=false;paused=true;cancelAnimationFrame(raf);toggle.innerHTML='<span aria-hidden="true">▶</span> Play';
 }
 const onToggle=()=>{if(running){pause();}else if(paused){paused=false;running=true;lastTime=0;toggle.innerHTML='<span aria-hidden="true">Ⅱ</span> Pause';raf=requestAnimationFrame(tick);}else{phaseIndex=0;phaseElapsed=0;play();}};
 const onPresetChange=()=>{running=false;paused=false;cancelAnimationFrame(raf);phaseIndex=0;phaseElapsed=0;lastTime=0;toggle.innerHTML='<span aria-hidden="true">▶</span> Play';setFill(0);svg.style.transform='scale(1)';character.classList.remove('hold-full');phase.textContent='Ready';count.textContent=String(sequence()[0][1]);};
 toggle.addEventListener('click',onToggle);
 preset.addEventListener('change',onPresetChange);
 setFill(0);phase.textContent='Ready';count.textContent='4';
 activeBreathingCleanup=()=>{running=false;paused=false;cancelAnimationFrame(raf);toggle.removeEventListener('click',onToggle);preset.removeEventListener('change',onPresetChange);root.remove();activeBreathingCleanup=null;};
}
const pages={
 home(){
  document.querySelector('#page').insertAdjacentHTML('beforeend',`<section class="dashboard"><div class="card"><div class="home-character-media"><img class="home-character-video" src="/assets/character/character_keyed.webp" alt="Animated Maxi companion"></div><p>Take one small step at a time.</p></div><div class="card"><h2>Quick actions</h2><a class="primary" href="#/chat">Chat</a> <a class="primary" href="#/breathe">Breathe</a> <a class="primary" href="#/ground">Ground</a></div></section>`);
 },
 mood(){
  document.querySelector('#page').insertAdjacentHTML('beforeend',`<div class="card mood-checkin-card"><p class="mood-kicker">HOW ARE YOU FEELING?</p><p id="mood-daily-progress" class="mood-daily-progress" aria-live="polite">Daily goal: 0 of 3 check-ins</p><h2>Choose the face that feels closest.</h2><div id="faces" class="mood-face-strip" aria-label="Mood choices"></div><textarea id="mood-note" placeholder="Optional note" aria-label="Optional mood note"></textarea><button id="mood-save" class="primary">Save entry</button><p id="mood-save-status" class="mood-save-status" aria-live="polite"></p></div><div class="card"><h2>Recent trend</h2><canvas id="mood-chart" aria-label="Mood trend chart"></canvas><p id="mood-pattern"></p></div>`);
  let score=3;
  const saveButton=document.querySelector('#mood-save');
  const saveStatus=document.querySelector('#mood-save-status');
  const note=document.querySelector('#mood-note');
  const dailyProgress=document.querySelector('#mood-daily-progress');
  async function updateDailyProgress(){
   try{
    const rows=await api('/mood');
    const today=new Date().toDateString();
    const count=rows.filter(row=>new Date(Number(row.created_at)).toDateString()===today).length;
    dailyProgress.textContent=`Daily goal: ${Math.min(count,3)} of 3 check-ins${count>=3?' complete':' completed'}`;
   }catch{dailyProgress.textContent='Daily goal: 3 check-ins'}
  }
  updateDailyProgress();
  const resetSaveState=()=>{
   if(saveButton.textContent==='Saved'){
    saveButton.textContent='Save entry';
    saveButton.disabled=false;
    saveStatus.textContent='';
   }
  };
  const moodArt=(score)=>{
   const common=`fill="#fffaf2" stroke="#9b746b" stroke-width="2.2" stroke-linejoin="round"`;
   const art=[
    `<path d="M34 104C20 99 18 81 24 61C29 38 43 24 60 24C78 24 92 39 96 61C101 82 95 101 78 106C60 112 47 108 34 104Z" ${common}/><path d="M42 52q5-6 10 0M68 52q5-6 10 0" fill="none" stroke="#6e5752" stroke-width="3" stroke-linecap="round"/><path d="M55 69q5-5 10 0" fill="none" stroke="#6e5752" stroke-width="2.5" stroke-linecap="round"/><path d="M39 58q-2 15-8 22M81 58q2 15 8 22" fill="none" stroke="#9b746b" stroke-width="2"/><ellipse cx="37" cy="79" rx="3" ry="8" fill="#79bde3"/><ellipse cx="83" cy="79" rx="3" ry="8" fill="#79bde3"/><path d="M45 92q15-9 30 0" fill="#fffaf2" stroke="#9b746b" stroke-width="2" stroke-linecap="round"/><circle cx="44" cy="92" r="2" fill="#79bde3"/><circle cx="76" cy="92" r="2" fill="#79bde3"/>`,
    `<path d="M24 91C18 78 21 60 35 49C48 38 69 38 82 49C94 59 99 78 92 91C84 105 31 105 24 91Z" ${common}/><path d="M35 66q7-5 14 0M72 66q7-5 14 0" fill="none" stroke="#6e5752" stroke-width="3" stroke-linecap="round"/><path d="M51 79q9 7 18 0" fill="none" stroke="#9b746b" stroke-width="2.5" stroke-linecap="round"/><path d="M20 88q-10 8-13 2M96 88q10 8 13 2" fill="#fffaf2" stroke="#9b746b" stroke-width="2"/><text x="82" y="27" fill="#75aee3" font-size="19" font-family="Nunito">Z</text><text x="92" y="17" fill="#75aee3" font-size="14" font-family="Nunito">Z</text>`,
    `<path d="M27 102C17 94 18 65 25 48C32 29 45 21 60 21C77 21 91 31 96 50C103 69 103 94 91 102C78 112 40 112 27 102Z" ${common}/><circle cx="45" cy="55" r="5" fill="#6e5752"/><circle cx="75" cy="55" r="5" fill="#6e5752"/><circle cx="43" cy="53" r="1.5" fill="#fff"/><circle cx="73" cy="53" r="1.5" fill="#fff"/><ellipse cx="60" cy="76" rx="4" ry="3" fill="#d99899" opacity=".55"/><path d="M52 84q8 9 16 0" fill="none" stroke="#6e5752" stroke-width="2.5" stroke-linecap="round"/><path d="M28 72q-13-2-13 10M92 72q13-2 13 10" fill="#fffaf2" stroke="#9b746b" stroke-width="2"/>`,
    `<path d="M27 103C16 95 18 65 25 48C32 29 46 20 60 20C78 20 91 31 96 49C104 69 103 95 91 103C78 113 40 113 27 103Z" ${common}/><path d="M39 53q6-7 12 0M69 53q6-7 12 0" fill="none" stroke="#6e5752" stroke-width="3" stroke-linecap="round"/><path d="M49 76q11 10 22 0" fill="none" stroke="#6e5752" stroke-width="3" stroke-linecap="round"/><path d="M27 69q-16-2-17 12M93 69q16-2 17 12" fill="#fffaf2" stroke="#9b746b" stroke-width="2"/><path d="M23 62q-9-8-11 2M97 62q9-8 11 2" fill="#fffaf2" stroke="#9b746b" stroke-width="2"/>`,
    `<path d="M27 103C16 95 18 65 25 48C32 29 46 20 60 20C78 20 91 31 96 49C104 69 103 95 91 103C78 113 40 113 27 103Z" ${common}/><path d="M39 53q6-7 12 0M69 53q6-7 12 0" fill="none" stroke="#6e5752" stroke-width="3" stroke-linecap="round"/><ellipse cx="60" cy="78" rx="12" ry="10" fill="#fff" stroke="#6e5752" stroke-width="2"/><path d="M27 69q-17-4-18 12M93 69q17-4 18 12" fill="#fffaf2" stroke="#9b746b" stroke-width="2"/><path d="M18 61q-11-17-8-27M102 61q11-17 8-27" fill="none" stroke="#9b746b" stroke-width="2"/><path d="M15 42l-5-8M105 42l5-8" stroke="#efb54d" stroke-width="3" stroke-linecap="round"/><path d="M15 34q-8-8-13 1q5 11 13 2q8 9 13-2q-5-9-13-1Z" fill="#ec7a78" stroke="#9b746b" stroke-width="1.5"/>`
   ];
   return `<svg viewBox="0 0 120 120" role="img">${art[score-1]}</svg>`;
  };
  const faces=[
   {score:1,label:'Very low'},
   {score:2,label:'Low'},
   {score:3,label:'Okay'},
   {score:4,label:'Good'},
   {score:5,label:'Great'}
  ];
  const el=document.querySelector('#faces');
  el.className='mood-face-strip';
  el.innerHTML=faces.map(f=>`<button class="mood-btn" type="button" data-mood="${f.score}" data-score="${f.score}" aria-label="${f.label}" aria-pressed="${f.score===3?'true':'false'}"><img src="/assets/moods/mood-${f.score}%20(2).png" alt="" /></button>`).join('');
  el.querySelector('[data-mood="3"]').classList.add('selected');
  el.onclick=e=>{
   const button=e.target.closest('.mood-btn');
   if(!button)return;
   score=Number(button.dataset.mood);
   resetSaveState();
   el.querySelectorAll('.mood-btn').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',b===button?'true':'false')});
  };
  note.addEventListener('input',resetSaveState);
  saveButton.onclick=async()=>{
   if(saveButton.textContent==='Saved') return;
   saveButton.disabled=true;
   saveButton.textContent='Saving...';
   try{
    await api('/mood',{method:'POST',body:{score,note:note.value}});
    const uploadedAt=new Date();
    saveButton.textContent='Saved';
    saveButton.disabled=false;
    saveStatus.textContent=`Saved at ${uploadedAt.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}`;
    updateDailyProgress();
    loadMoodChart();
   }catch(err){
    saveButton.textContent='Save entry';
    saveButton.disabled=false;
    saveStatus.textContent=err.message||'Could not save this check-in.';
   }
  };
  async function loadMoodChart(){
   const rows=await api('/mood/summary');
   if(!window.Chart) return;
   const ordered=[...rows].reverse().slice(-30);
    const canvas=document.querySelector('#mood-chart');
    Chart.getChart(canvas)?.destroy();
    new Chart(canvas,{type:'line',data:{labels:ordered.map(r=>new Date(r.created_at).toLocaleDateString()),datasets:[{label:'Mood',data:ordered.map(r=>r.score),borderColor:'#2b817e',backgroundColor:'#dcebea',tension:.35}]},options:{scales:{y:{min:1,max:5,ticks:{stepSize:1}}}}});
   document.querySelector('#mood-pattern').textContent='';
  }
  loadMoodChart();
 },
 todo(){
  document.querySelector('#page').insertAdjacentHTML('beforeend',`
    <section class="todo-add-card">
      <div class="todo-field todo-title-field">
        <span class="todo-field-icon" aria-hidden="true">◩</span>
        <input id="todo-title" aria-label="New to-do" placeholder="Add a to-do" required>
      </div>
      <div class="todo-field todo-date-field">
        <input id="todo-date" type="datetime-local" aria-label="To-do deadline date and time" required>
      </div>
      <button id="todo-add" class="todo-add-button" type="button"><span aria-hidden="true">＋</span> Add</button>
    </section>
    <section class="todo-list-card" aria-label="To-do items">
      <ul id="todos" class="todo-list"></ul>
    </section>
  `);
  async function load(){
   const rows=await api('/todos');
   document.querySelector('#todos').innerHTML=rows.map(r=>{
    const due=r.deadline?new Date(r.deadline):null;
    const deadline=due?due.toLocaleString([], {day:'2-digit',month:'2-digit',year:'numeric',hour:'numeric',minute:'2-digit'}):'';
     if(r.completed)return '';
     return `<li class="todo-row"><label><input type="checkbox" data-id="${r.id}"><span class="todo-check" aria-hidden="true"></span><span class="todo-name">${esc(r.title)}</span></label>${deadline?`<time class="todo-date" data-iso="${esc(r.deadline)}">${esc(deadline)}</time>`:''}</li>`;
    }).join('')||'<li class="todo-empty">Nothing here yet.</li>';
  }
  document.querySelector('#todo-add').onclick=async()=>{
   const title=document.querySelector('#todo-title').value.trim();
   const due=document.querySelector('#todo-date').value;
   if(!title||!due){alert('Please enter both a task and a due date and time.');return;}
   await api('/todos',{method:'POST',body:{title,deadline:new Date(due).toISOString()}});
   document.querySelector('#todo-title').value='';
   document.querySelector('#todo-date').value='';
   load();
  };
  document.querySelector('#todos').addEventListener('change',async e=>{
   if(!e.target.matches('input[type="checkbox"]'))return;
   const row=e.target.closest('.todo-row');
   const title=row.querySelector('.todo-name').textContent;
   const deadline=row.querySelector('.todo-date')?.dataset.iso||null;
   await api('/todos',{method:'PUT',body:{id:Number(e.target.dataset.id),title,deadline,completed:e.target.checked}});
    if(e.target.checked){
     row.style.transition='opacity .18s ease, transform .18s ease';
     row.style.opacity='0';
     row.style.transform='translateX(12px)';
     setTimeout(()=>row.remove(),180);
    }else{
     row.classList.remove('completed');
    }
  });
  async function notifyOverdueTodos(){
   try{
    const due=await api('/todos/due');
    if(!due.length)return;
    if('Notification' in window && Notification.permission==='granted'){
     due.forEach(task=>new Notification('Maxi to-do overdue',{body:`${task.title} is due.`,tag:`todo-${task.id}`}));
    }
   }catch{}
  }
  if('Notification' in window && Notification.permission==='default'){
   Notification.requestPermission().catch(()=>{});
  }
  notifyOverdueTodos();
  setInterval(notifyOverdueTodos,30000);
  load();
 },
 chat(){
  const stage=document.querySelector('#chat-stage');
  stage.insertAdjacentHTML('beforeend','<form class="chat-composer" id="chat-form"><input id="chat-input" aria-label="Message Maxi" placeholder="Type a message..."><button class="composer-tool" type="button" aria-label="Attach file">⌕</button><button class="composer-tool" type="button" aria-label="Microphone">♩</button><button id="chat-send" type="submit">Send</button></form>');
  const c={setAction(){}};let session;
  (async()=>{session=(await api('/chat/session',{method:'POST'})).sessionId})();
  document.querySelector('#chat-form').addEventListener('submit',async e=>{
   e.preventDefault();const input=document.querySelector('#chat-input');const msg=input.value.trim();if(!msg)return;
   document.querySelector('#messages').insertAdjacentHTML('beforeend',`<p class="you">${esc(msg)}</p>`);input.value='';c.setAction('think');
   const out=await api('/chat',{method:'POST',body:{sessionId:session,message:msg}});
   c.setAction('happy');document.querySelector('#messages').insertAdjacentHTML('beforeend',`<p class="bot">${esc(out.reply)}</p>`);if(out.crisis)document.querySelector('#crisis').classList.remove('hidden');
  });
 },
 breathe(){
  mountBreathingGuide(document.querySelector('#page'));
 },
 ground(){
  const steps=[
   {title:'5 things you see',prompt:'What do you notice around you right now? (e.g., green leaves, notebook, pen...)',hint:'Take a gentle breath and notice five things in your immediate surroundings.',suggestions:'[["Window light","▯"],["A plant","♧"],["Mug or cup","☕"]]'},
   {title:'4 things you feel',prompt:'What physical sensations can you notice?',hint:'Notice textures, temperature and contact points.',suggestions:'[["Soft fabric","≋"],["Cool air","❋"],["Feet on floor","•"]]'},
   {title:'3 things you hear',prompt:'What sounds can you hear?',hint:'Listen without judging the sounds.',suggestions:'[["Nearby voice","◯"],["Traffic","≈"],["Room hum","♪"]]'},
   {title:'2 things you smell',prompt:'What scents can you notice?',hint:'Take a comfortable breath and notice nearby scents.',suggestions:'[["Fresh air","♧"],["A familiar scent","❀"]]'},
   {title:'1 thing you taste',prompt:'What can you taste right now?',hint:'Notice the current taste in your mouth.',suggestions:'[["Tea or water","◉"],["Mint","♧"]]'}
  ];
  let i=0;
  document.querySelector('#page').insertAdjacentHTML('beforeend',`
   <section class="grounding-layout">
    <div class="ground-progress-row"><p id="ground-progress" class="ground-progress">Step 1 of 5 · 5-4-3-2-1 technique</p><div id="ground-dots" class="ground-dots" aria-hidden="true"></div></div>
    <div class="ground-card">
     <h2 id="ground-step"></h2>
     <p id="ground-hint" class="ground-hint"></p>
     <div id="ground-suggestions" class="ground-suggestions"></div>
     <div class="ground-answer-row"><input id="ground-answer" aria-label="Grounding response" placeholder="What do you notice around you right now?"><span aria-hidden="true">❀</span></div>
     <div class="ground-actions"><button id="ground-next" class="ground-next" type="button">Next <span aria-hidden="true">→</span></button><button id="ground-skip" class="ground-secondary" type="button">Skip</button><button id="ground-reset" class="ground-secondary" type="button">Reset exercise</button></div>
    </div>
   </section>
  `);
  const draw=()=>{
   const step=steps[i];
   document.querySelector('#ground-progress').textContent=i<steps.length?`Step ${i+1} of 5 · 5-4-3-2-1 technique`:'Complete';
   document.querySelector('#ground-step').textContent=step?.title||'You are here.';
   document.querySelector('#ground-hint').textContent=step?.hint||'Take one gentle breath.';
   document.querySelector('#ground-answer').placeholder=step?.prompt||'Take a moment.';
   document.querySelector('#ground-next').innerHTML=i<steps.length-1?'Next <span aria-hidden="true">→</span>':'Finish <span aria-hidden="true">→</span>';
   document.querySelector('#ground-dots').innerHTML=steps.map((_,n)=>`<i class="${n<=i?'active':''}"></i>`).join('');
   const suggestions=step?.suggestions?JSON.parse(step.suggestions):[];
   document.querySelector('#ground-suggestions').innerHTML=suggestions.length?'<strong>Suggestions:</strong>'+suggestions.map(s=>`<button type="button" data-suggestion="${esc(s[0])}"><span>${esc(s[1])}</span>${esc(s[0])}</button>`).join(''):'';
   document.querySelectorAll('[data-suggestion]').forEach(button=>button.addEventListener('click',()=>{const input=document.querySelector('#ground-answer');input.value=input.value?input.value+', '+button.dataset.suggestion:button.dataset.suggestion;input.focus();}));
  };
  draw();
  document.querySelector('#ground-next').onclick=()=>{
   i++;
   if(i>=steps.length){document.querySelector('#ground-progress').textContent='Complete';document.querySelector('#ground-step').textContent='You are here.';document.querySelector('#ground-hint').textContent='Take one gentle breath.';document.querySelector('#ground-answer').value='';document.querySelector('#ground-next').textContent='Done';return;}
   document.querySelector('#ground-answer').value='';
   draw();
  };
  document.querySelector('#ground-skip').onclick=()=>document.querySelector('#ground-next').click();
  document.querySelector('#ground-reset').onclick=()=>{i=0;document.querySelector('#ground-answer').value='';draw();};
 },
 journal(){
  document.querySelector('#page').insertAdjacentHTML('beforeend',`
   <section class="journal-editor-card">
    <div class="journal-editor-heading"><h2>New entry</h2><p>· End-to-end encrypted</p></div>
    <div class="journal-prompts"><strong>Need a prompt?</strong><button type="button" data-prompt="What's on my mind">✦ What's on my mind</button><button type="button" data-prompt="A small win today">♧ A small win today</button><button type="button" data-prompt="One thing I'm carrying">··· One thing I'm carrying</button></div>
    <input id="journal-title" class="journal-title" placeholder="Title / theme of your thoughts...">
    <textarea id="journal-body" class="journal-body" placeholder="Write what is on your mind... Take your time, this space is completely yours."></textarea>
    <div class="journal-editor-footer">
     <div class="journal-mood-row"><span>How do you feel?</span><button type="button" aria-label="Happy">😄</button><button type="button" aria-label="Okay">😐</button><button type="button" aria-label="Sad">😔</button><button type="button" aria-label="Calm">🌿</button><small id="journal-word-count">0 words · Auto-saved</small></div>
     <button id="journal-save" class="journal-save" type="button">▣ Save privately</button>
    </div>
   </section>
   <section class="past-entries"><h2>Past entries</h2><div id="journal-past-list"></div></section>
  `);
  const body=document.querySelector('#journal-body');
  const title=document.querySelector('#journal-title');
  const save=document.querySelector('#journal-save');
  const past=document.querySelector('#journal-past-list');
  document.querySelectorAll('[data-prompt]').forEach(button=>button.addEventListener('click',()=>{
   if(!title.value) title.value=button.dataset.prompt;
   body.focus();
  }));
  body.addEventListener('input',()=>{
   const words=body.value.trim()?body.value.trim().split(/\s+/).length:0;
   document.querySelector('#journal-word-count').textContent=`${words} words · Auto-saved`;
  });
  async function loadPast(){
   try{
    const entries=await api('/journal');
     past.innerHTML=entries.length?entries.map(entry=>`
      <div class="past-entry-row">
       <button type="button" class="past-entry" data-id="${entry.id}"><strong>${esc(entry.title||'Untitled entry')}</strong><small>${new Date(entry.created_at).toLocaleDateString([], {weekday:'short',day:'numeric',month:'short'})}</small></button>
       <button type="button" class="past-delete" data-delete-id="${entry.id}" aria-label="Delete ${esc(entry.title||'Untitled entry')}">Delete</button>
      </div>`).join(''):'<p class="empty-past">No past entries yet.</p>';
    past.querySelectorAll('.past-entry').forEach(button=>button.addEventListener('click',async()=>{
     const entry=await api(`/journal/${button.dataset.id}`);
     title.value=entry.title||'';
     body.value=entry.content||'';
      document.querySelector('.journal-editor-card').dataset.openId=button.dataset.id;
      let deleteOpen=document.querySelector('#journal-delete-open');
      if(!deleteOpen){
       deleteOpen=document.createElement('button');
       deleteOpen.id='journal-delete-open';
       deleteOpen.type='button';
       deleteOpen.className='journal-delete-open';
       deleteOpen.textContent='Delete entry';
       document.querySelector('.journal-editor-footer').append(deleteOpen);
      }
      deleteOpen.hidden=false;
      deleteOpen.onclick=()=>deleteJournalEntry(button.dataset.id);
     body.dispatchEvent(new Event('input'));
     document.querySelector('.journal-editor-card').scrollIntoView({behavior:'smooth'});
    }));
     past.querySelectorAll('.past-delete').forEach(button=>button.addEventListener('click',()=>deleteJournalEntry(button.dataset.deleteId)));
   }catch{past.innerHTML='<p class="empty-past">Saved entries could not be loaded.</p>';}
  }
  async function deleteJournalEntry(id){
    if(!confirm('Delete this journal entry?'))return;
    await api('/journal',{method:'DELETE',body:{id}});
    title.value='';
    body.value='';
    body.dispatchEvent(new Event('input'));
    document.querySelector('.journal-editor-card').dataset.openId='';
    const openDelete=document.querySelector('#journal-delete-open');
    if(openDelete)openDelete.hidden=true;
    await loadPast();
  }
  save.onclick=async()=>{
   const entryTitle=title.value.trim();
   const content=body.value;
   if(!content.trim())return;
   await api('/journal',{method:'POST',body:{title:entryTitle,content}});
   title.value='';
   body.value='';
   save.textContent='Saved';
   await loadPast();
   setTimeout(()=>save.innerHTML='▣ Save privately',1200);
  };
  loadPast();
 },
 settings(){
  const page=document.querySelector('#page');
  const name=me?.displayName||'Maxi member';
  const email=me?.email||'';
  const initial=signedInInitials();
  page.classList.add('settings-page');
  page.insertAdjacentHTML('beforeend',`<section class="settings-grid settings-grid-simple"><article class="settings-panel"><h2>Account &amp; Profile</h2><div class="settings-person"><span class="settings-avatar">${esc(initial)}</span><div><strong>${esc(name)}</strong><small>${esc(email)}</small></div></div><p class="settings-meta">Signed in via secure email</p><button id="settings-signout" class="settings-outline-button" type="button">Sign out</button></article><article class="settings-panel settings-danger"><h2>Danger Zone</h2><p>Permanently erase all your journal entries, routines, chat history, and account data. This action is irreversible.</p><button id="settings-delete" class="settings-danger-button" type="button">Delete everything</button></article></section>`);
  page.querySelector('#settings-signout').onclick=async()=>{await api('/auth/logout',{method:'POST'});location.hash='#/signin';boot()};
  page.querySelector('#settings-delete').onclick=async()=>{if(confirm('Permanently delete your account and data? This cannot be undone.')){await api('/account',{method:'DELETE'});location.hash='#/signin';boot()}};
 }, routines(){
  document.querySelector('#page').insertAdjacentHTML('beforeend',`
    <section class="routine-create-card">
      <div class="routine-name-field"><span aria-hidden="true">✣</span><input id="routine-name" required maxlength="60" placeholder="Routine title" aria-label="Routine title"></div>
      <div class="routine-options">
        <label>Frequency<select id="routine-cadence"><option>Daily</option><option>Weekdays</option><option>Weekends</option><option>Specific days</option></select></label>
        <label>Time window<select id="routine-window"><option>Morning</option><option>Afternoon</option><option>Evening</option><option>Before bed</option></select></label>
        <label>Reminder <input id="routine-reminder" type="time"></label>
      </div>
      <fieldset id="routine-days" class="routine-days" hidden>
        <legend>Choose specific days</legend>
        ${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=>`<label><input type="checkbox" name="routine-day" value="${day}"><span>${day}</span></label>`).join('')}
      </fieldset>
      <button id="routine-add" class="routine-create-button" type="button">＋ Create routine</button>
    </section>
    <section id="routine-list" class="routine-list" aria-live="polite"></section>
  `);
  const nameInput=document.querySelector('#routine-name');
  const button=document.querySelector('#routine-add');
  const list=document.querySelector('#routine-list');
  const cadence=document.querySelector('#routine-cadence');
  const days=document.querySelector('#routine-days');
  cadence.addEventListener('change',()=>{
   days.hidden=cadence.value!=='Specific days';
  });
  async function load(){
   const rows=await api('/routines');
   list.innerHTML=rows.length?rows.map(r=>{
    const ticks=JSON.parse(r.ticks||'{}');
      const completedDates=Object.keys(ticks).filter(key=>/^\\d{4}-\\d{2}-\\d{2}$/.test(key)).sort();
     const today=new Date().toISOString().slice(0,10);
     const doneToday=completedDates.includes(today);
      if(doneToday)return '';
     let streak=0; const cursor=new Date();
      while(completedDates.includes(cursor.toISOString().slice(0,10))){streak++;cursor.setDate(cursor.getDate()-1);}
     return `<article class="routine-card" data-routine-id="${r.id}"><div class="routine-card-icon">◌</div><div class="routine-card-copy"><h2>${esc(r.name||'Routine')}</h2><p>${esc(r.cadence||'Daily')} routine • ${completedDates.length} completions • ${streak} day streak</p><small>${esc(r.time_of_day||'Morning')}${r.reminder_time?` • ${esc(r.reminder_time)}`:''}</small></div><label class="routine-toggle"><input type="checkbox" ${doneToday?'checked':''} aria-label="Complete ${esc(r.name)} today"><span></span></label></article>`;
    }).join(''):'';
    list.querySelectorAll('.routine-toggle input').forEach(input=>input.addEventListener('change',async e=>{
     const card=e.target.closest('.routine-card');
     await api(`/routines/${card.dataset.routineId}/tick`,{method:'POST',body:{indexes:e.target.checked?[0]:[]}});
      if(e.target.checked){
       card.style.transition='opacity .18s ease, transform .18s ease';
       card.style.opacity='0';
       card.style.transform='translateX(12px)';
       setTimeout(()=>card.remove(),180);
      }
    }));
  }
  button.addEventListener('click',async()=>{
   const name=nameInput.value.trim();
   if(!name){nameInput.focus();return;}
   const selectedDays=[...days.querySelectorAll('input:checked')].map(input=>input.value);
   if(cadence.value==='Specific days'&&!selectedDays.length){days.scrollIntoView({block:'nearest'});return;}
   if(button.dataset.submitting==='true')return;
   button.dataset.submitting='true';
   button.disabled=true;
   try{
    await api('/routines',{method:'POST',body:{name,cadence:cadence.value,specificDays:selectedDays,timeOfDay:document.querySelector('#routine-window').value,reminderTime:document.querySelector('#routine-reminder').value,items:['Complete routine']}});
    nameInput.value='';
    await load();
   }catch(err){list.insertAdjacentHTML('afterbegin',`<p role="alert">${esc(err.message||'Could not create routine')}</p>`);}
   finally{delete button.dataset.submitting;button.disabled=false;}
  });
  load();
 }
};
document.querySelector('#crisis-safe').onclick=()=>document.querySelector('#crisis').classList.add('hidden');
window.addEventListener('hashchange',boot);boot();
