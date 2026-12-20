let firstResponse = true;
function extractReply(data) {
  let value = data?.response ?? data?.message ?? data?.output ?? data?.data?.response ?? data?.choices?.[0]?.message?.content;
  if (typeof value === 'object' && value) value = value.reply ?? value.text;
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return null;
}

async function askTherapist({ userId, sessionId, message }) {
  const crypto = require('crypto');
  const opaque = 'u_' + crypto.createHash('sha256').update(String(userId)).digest('hex').slice(0,16);
  const body = { user_id: opaque, agent_id: process.env.LYZR_AGENT_ID, session_id: sessionId, message };
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      const response = await fetch(process.env.LYZR_API_URL, { method:'POST', headers:{'Content-Type':'application/json','x-api-key':process.env.LYZR_API_KEY}, body:JSON.stringify(body), signal:controller.signal });
      clearTimeout(timer);
      if (!response.ok && response.status >= 500) throw new Error('Lyzr 5xx');
      if (!response.ok) throw new Error(`Lyzr ${response.status}`);
      const data = await response.json();
      if (firstResponse) { console.log('Lyzr response keys:', Object.keys(data || {})); firstResponse = false; }
      const reply = extractReply(data);
      if (!reply) { if (process.env.NODE_ENV !== 'production') console.log('Lyzr response without recognized reply shape'); return 'I’m here with you. Would a short breathing or grounding exercise help?'; }
      return reply;
    } catch (e) { lastError = e; }
  }
  console.log('Lyzr unavailable:', lastError?.name || 'network error');
  return 'I’m offline right now, but I’m still here. We can try a short breathing exercise or grounding.';
}
module.exports = { askTherapist, extractReply };
