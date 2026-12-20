function privacyFilter(text) {
  let out = String(text || '');
  out = out.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[EMAIL]');
  out = out.replace(/\b(?:\+?\d[\d -]{8,}\d)\b/g, '[PHONE]');
  out = out.replace(/\b\d{12}\b/g, '[AADHAAR]');
  out = out.replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, '[PAN]');
  out = out.replace(/\b(?:\d[ -]*){13,19}\b/g, '[CARD]');
  out = out.replace(/https?:\/\/\S+/gi, (m) => m.includes('?') || m.includes('&') ? '[URL]' : m);
  out = out.replace(/\b\d{1,5}\s+[A-Za-z][A-Zahto-z ,.-]{4,}(?:road|rd|street|st|nagar|lane|ln)\b/gi, '[ADDRESS]');
  return out;
}
module.exports = { privacyFilter };
