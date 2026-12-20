require('dotenv').config();
const test=require('node:test');
const assert=require('node:assert');
const {encryptField,decryptField}=require('../server/crypto/fieldCrypto');
test('field encryption round trips',()=>{const key=require('crypto').randomBytes(32);const encrypted=encryptField('private',key);assert.equal(decryptField(encrypted,key),'private')});
test('field encryption detects tampering',()=>{const key=require('crypto').randomBytes(32);const encrypted=encryptField('private',key);const tampered=encrypted.slice(0,-4)+'AAAA';assert.throws(()=>decryptField(tampered,key))});

