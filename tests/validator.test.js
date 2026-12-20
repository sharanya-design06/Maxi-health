const test=require('node:test');
const assert=require('node:assert');
const {validateActions}=require('../server/services/toolValidator');
test('validator allows known tools and rejects unknown',()=>{assert.equal(validateActions([{tool:'start_breathing',args:{pattern:'box'}}]).length,1);assert.equal(validateActions([{tool:'unknown',args:{}}]).length,0)});
test('validator checks ranges',()=>{assert.equal(validateActions([{tool:'log_mood',args:{mood:9}}]).length,0)});

