// Thai counts years in the Buddhist era. The copy is written with the English year
// beside it, so the Thai pack converts it in one place (owner, 26 December 2026).
// Left in ค.ศ.: the date inside an English source credit, "(Bangkok Post, 2019)",
// and codes that only look like years, "L-2026" and "v2026.1".
const CREDIT=/[A-Za-z.)], (?:19|20)\d\d\)/.source;
const CODE=/(?:L-|v)(?:19|20)\d\d/.source;
// A year, with the short end of a range when it has one: 1981–82.
const YEAR=/(?<![\d,.])(?:19|20)\d\d(?![\d]|,\d)(?:([–-])(\d\d)(?!\d))?/.source;
const EITHER=new RegExp(`${CREDIT}|${CODE}|${YEAR}|ค\\.ศ\\.`,'g');

export const thaiYears=text=>text.replace(EITHER,(found,dash,tail)=>{
  if(found==='ค.ศ.')return 'พ.ศ.';
  if(!/^\d/.test(found))return found;
  const year=String(Number(found.slice(0,4))+543);
  return tail?year+dash+String((Number(tail)+43)%100).padStart(2,'0'):year;
});
