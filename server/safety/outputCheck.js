const diagnosis = /(you have (depression|anxiety)|diagnosed|you are bipolar|bipolar disorder|you have ocd)/i;
const medication = /(medication|drug name|dose|dosage|\bmg\b|stop taking)/i;
function checkOutput(text) {
  return diagnosis.test(text) || medication.test(text);
}
module.exports = { checkOutput };
