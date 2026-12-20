require('dotenv').config();
const { askTherapist, extractReply } = require('../server/services/lyzr');
(async () => {
  const reply = await askTherapist({ userId:'test', sessionId:`${process.env.LYZR_AGENT_ID}-testtest`, message:'hello' });
  let parsed = reply;
  try { parsed = JSON.parse(reply.replace(/^```json\s*/i,'').replace(/```$/,'').trim()).reply || reply; } catch {}
  console.log(extractReply({ response: parsed }) || parsed);
})();
