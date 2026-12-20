const test=require('node:test');const assert=require('node:assert');
const {privacyFilter}=require('../server/safety/privacyFilter');
const {crisisGate}=require('../server/safety/crisisGate');
test('privacy filter redacts identifiers',()=>{const out=privacyFilter('mail a@b.com 9876543210 https://x.test/?token=secret');assert.match(out,/\[EMAIL\]/);assert.match(out,/\[PHONE\]/)});
test('crisis gate catches common and Hinglish phrases',()=>{['kill myself','suicide','hurt myself',"don't want to live",'end it all','no reason to live','khud ko','aatmahatya'].forEach(p=>assert.equal(crisisGate(p),true,p))});

