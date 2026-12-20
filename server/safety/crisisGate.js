const phrases = [
  'kill myself','suicide','self harm','hurt myself','end my life','end it all',"don't want to live",
  'no reason to live','better off dead','want to disappear','suicidal','kll myself','sucide',
  'khud ko','jaan dena','marna chahta','aatmahatya','khatam karna','self-harm'
];
function crisisGate(text) {
  const s = String(text || '').toLowerCase();
  return phrases.some(p => s.includes(p));
}
module.exports = { crisisGate };
