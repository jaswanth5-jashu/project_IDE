import { escHtml } from '../utils/highlight.js';

export const fmtVal = (v) => {
  if (typeof v === 'string' && v[0] === '\u0001') return v.slice(v.indexOf('\u0002') + 1);
  if (v === null) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (typeof v === 'string') return "'" + v + "'";
  if (Array.isArray(v)) return '[' + v.map(fmtVal).join(', ') + ']';
  return String(v);
};

export const typeName = (v) => {
  if (typeof v === 'string' && v[0] === '\u0001') {
    return v.slice(1, v.indexOf('\u0002')) || '…';
  }
  if (v === null) return 'NoneType';
  if (typeof v === 'boolean') return 'bool';
  if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float';
  if (typeof v === 'string') return 'str';
  return 'list';
};

export const LANG_NAMES = {
  en: 'English',
  te: 'Telugu',
  hi: 'Hindi',
  ta: 'Tamil',
  kn: 'Kannada',
  ml: 'Malayalam',
};

const UI_STRINGS = {
  en: {
    goesIn: 'Input / Trigger',
    comesOut: 'Result / Output',
    analogy: 'Everyday Analogy',
    withoutStep: 'Without This Step',
    lineByLine: 'Line-by-line walkthrough',
    clickToRun: 'What runs behind the scenes when you click a button',
    sqlClauseOrder: 'SQL evaluates clauses in order: FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> WINDOW -> SELECT -> DISTINCT -> ORDER BY -> LIMIT.',
    sqlStart: 'Start with every row of',
    sqlWhere: 'Keep only rows where the condition is TRUE (NULL counts as not true).',
    sqlGroup: 'Rows with identical keys are grouped together.',
    sqlGroupAll: 'Aggregates without GROUP BY treat all rows as one group.',
    sqlHaving: 'Keep only groups where the HAVING condition is TRUE.',
    sqlWindow: 'Window functions compute a value per row across its PARTITION BY group in ORDER BY order without collapsing rows.',
    sqlSelect: 'Compute the chosen output columns for each remaining group/row.',
    sqlDistinct: 'Remove duplicate result rows.',
    sqlOrder: 'Sort the rows (NULLs come first in ascending order).',
    sqlLimit: 'Keep only the requested slice of rows.',
    sqlJoin: 'Pair rows where the ON condition is TRUE.',
    sqlResult: 'Final result',
  },
  hi: {
    goesIn: 'इनपुट / ट्रिगर',
    comesOut: 'परिणाम / आउटपुट',
    analogy: 'दैनिक उदाहरण',
    withoutStep: 'इस चरण के बिना',
    lineByLine: 'पंक्ति-दर-पंक्ति व्याख्या',
    clickToRun: 'जब आप बटन दबाते हैं तो पीछे क्या चलता है',
    sqlClauseOrder: 'SQL इस क्रम में चलता है: FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> WINDOW -> SELECT -> DISTINCT -> ORDER BY -> LIMIT.',
    sqlStart: 'इस तालिका की सभी पंक्तियों से शुरू करें:',
    sqlWhere: 'केवल वे पंक्तियाँ रखें जहाँ शर्त सही (TRUE) है।',
    sqlGroup: 'समान कुंजी वाली पंक्तियों को एक समूह में रखें।',
    sqlGroupAll: 'GROUP BY के बिना सभी पंक्तियाँ एक समूह मानी जाती हैं।',
    sqlHaving: 'केवल वे समूह रखें जहाँ HAVING शर्त सही है।',
    sqlWindow: 'विंडो फ़ंक्शन पंक्तियों को बिना जोड़े PARTITION BY और ORDER BY के अनुसार मान निकालते हैं।',
    sqlSelect: 'बची हुई प्रत्येक पंक्ति या समूह के लिए चुने गए कॉलम निकालें।',
    sqlDistinct: 'डुप्लिकेट पंक्तियाँ हटाएँ।',
    sqlOrder: 'पंक्तियों को क्रमबद्ध (Sort) करें।',
    sqlLimit: 'केवल चुनी हुई संख्या तक पंक्तियाँ रखें।',
    sqlJoin: 'ON शर्त सही होने पर दोनों तालिकाओं की पंक्तियाँ जोड़ें।',
    sqlResult: 'अंतिम परिणाम',
  },
  te: {
    goesIn: 'ఇన్‌పుట్ / ట్రిగ్గర్',
    comesOut: 'ఫలితం / అవుట్‌పుట్',
    analogy: 'రోజువారీ ఉదాహరణ',
    withoutStep: 'ఈ దశ లేకపోతే',
    lineByLine: 'లైన్ వారీగా వివరణ',
    clickToRun: 'బటన్ క్లిక్ చేసినప్పుడు వెనుక ఏమి జరుగుతుంది',
    sqlClauseOrder: 'SQL ఈ క్రమంలో నడుస్తుంది: FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> WINDOW -> SELECT -> DISTINCT -> ORDER BY -> LIMIT.',
    sqlStart: 'ఈ పట్టికలోని అన్ని వరుసలతో ప్రారంభించండి:',
    sqlWhere: 'షరతు TRUE అయిన వరుసలను మాత్రమే ఉంచండి.',
    sqlGroup: 'ఒకే విలువ ఉన్న వరుసలను ఒక గ్రూపుగా కలపండి.',
    sqlGroupAll: 'GROUP BY లేకుండా అన్ని వరుసలను ఒకే గ్రూపుగా పరిగణిస్తారు.',
    sqlHaving: 'HAVING షరతు TRUE అయిన గ్రూపులను మాత్రమే ఉంచండి.',
    sqlWindow: 'విండో ఫంక్షన్లు వరుసలను తగ్గించకుండా PARTITION BY ప్రకారం విలువను గణిస్తాయి.',
    sqlSelect: 'మిగిలిన ప్రతి వరుస లేదా గ్రూపు కోసం ఎంచుకున్న కాలమ్‌లను గణించండి.',
    sqlDistinct: 'డూప్లికేట్ వరుసలను తొలగించండి.',
    sqlOrder: 'వరుసలను క్రమంలో అమర్చండి (Sort).',
    sqlLimit: 'కావలసిన సంఖ్యలో మొదటి వరుసలను మాత్రమే ఉంచండి.',
    sqlJoin: 'ON షరతు TRUE అయినప్పుడు రెండు పట్టికల వరుసలను జత చేయండి.',
    sqlResult: 'తుది ఫలితం',
  },
  ta: {
    goesIn: 'உள்ளீடு / தூண்டுதல்',
    comesOut: 'முடிவு / வெளியீடு',
    analogy: 'நடைமுறை உதாரணம்',
    withoutStep: 'இந்தப் படி இல்லையென்றால்',
    lineByLine: 'வரி வாரியான விளக்கம்',
    clickToRun: 'பொத்தானை அழுத்தும்போது பின்னணியில் என்ன நடக்கிறது',
    sqlClauseOrder: 'SQL இந்த வரிசையில் இயங்கும்: FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> WINDOW -> SELECT -> DISTINCT -> ORDER BY -> LIMIT.',
    sqlStart: 'இந்த அட்டவணையின் அனைத்து வரிசைகளுடன் தொடங்கவும்:',
    sqlWhere: 'நிபந்தனை TRUE ஆகும் வரிசைகளை மட்டும் வைத்திருங்கள்.',
    sqlGroup: 'ஒரே மதிப்பு கொண்ட வரிசைகளை குழுக்களாக இணைக்கவும்.',
    sqlGroupAll: 'GROUP BY இல்லாமல் அனைத்து வரிசைகளும் ஒரே குழுவாக கருதப்படும்.',
    sqlHaving: 'HAVING நிபந்தனை TRUE ஆகும் குழுக்களை மட்டும் வைத்திருங்கள்.',
    sqlWindow: 'விண்டோ செயல்பாடுகள் வரிசைகளைச் சுருக்காமல் PARTITION BY அடிப்படையில் கணக்கிடும்.',
    sqlSelect: 'மீதமுள்ள ஒவ்வொரு வரிசை/குழுவிற்கும் தேர்ந்தெடுத்த நெடுவரிசைகளைக் கணக்கிடவும்.',
    sqlDistinct: 'நகல் வரிசைகளை நீக்கவும்.',
    sqlOrder: 'வரிசைகளை வரிசைப்படுத்தவும் (Sort).',
    sqlLimit: 'முதல் N வரிசைகளை மட்டும் வைத்திருங்கள்.',
    sqlJoin: 'ON நிபந்தனை TRUE ஆகும்போது வரிசைகளை இணைக்கவும்.',
    sqlResult: 'இறுதி முடிவு',
  },
  kn: {
    goesIn: 'ಇನ್‌ಪುಟ್ / ಟ್ರಿಗರ್',
    comesOut: 'ಫಲಿತಾಂಶ / ಔಟ್‌ಪುಟ್',
    analogy: 'ದೈನಂದಿನ ಉದಾಹರಣೆ',
    withoutStep: 'ಈ ಹಂತವಿಲ್ಲದಿದ್ದರೆ',
    lineByLine: 'ಸಾಲು-ಸಾಲಿನ ವಿವರಣೆ',
    clickToRun: 'ಬಟನ್ ಒತ್ತಿದಾಗ ಹಿನ್ನೆಲೆಯಲ್ಲಿ ಏನು ನಡೆಯುತ್ತದೆ',
    sqlClauseOrder: 'SQL ಈ ಕ್ರಮದಲ್ಲಿ ರನ್ ಆಗುತ್ತದೆ: FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> WINDOW -> SELECT -> DISTINCT -> ORDER BY -> LIMIT.',
    sqlStart: 'ಈ ಟೇಬಲ್‌ನ ಎಲ್ಲಾ ಸಾಲುಗಳಿಂದ ಪ್ರಾರಂಭಿಸಿ:',
    sqlWhere: 'ಷರತ್ತು TRUE ಇರುವ ಸಾಲುಗಳನ್ನು ಮಾತ್ರ ಉಳಿಸಿ.',
    sqlGroup: 'ಒಂದೇ ಕೀ ಹೊಂದಿರುವ ಸಾಲುಗಳನ್ನು ಗುಂಪು ಮಾಡಿ.',
    sqlGroupAll: 'GROUP BY ಇಲ್ಲದೆ ಎಲ್ಲಾ ಸಾಲುಗಳನ್ನು ಒಂದೇ ಗುಂಪಾಗಿ ಪರಿಗಣಿಸಲಾಗುತ್ತದೆ.',
    sqlHaving: 'HAVING ಷರತ್ತು TRUE ಇರುವ ಗುಂಪುಗಳನ್ನು ಮಾತ್ರ ಉಳಿಸಿ.',
    sqlWindow: 'ವಿಂಡೋ ಫಂಕ್ಷನ್‌ಗಳು ಸಾಲುಗಳನ್ನು ಕುಗ್ಗಿಸದೆ PARTITION BY ಪ್ರಕಾರ ಮೌಲ್ಯ ಲೆಕ್ಕಹಾಕುತ್ತವೆ.',
    sqlSelect: 'ಉಳಿದ ಪ್ರತಿ ಸಾಲು ಅಥವಾ ಗುಂಪಿಗೆ ಆಯ್ದ ಕಾಲಮ್‌ಗಳನ್ನು ಲೆಕ್ಕಹಾಕಿ.',
    sqlDistinct: 'ನಕಲಿ ಸಾಲುಗಳನ್ನು ತೆಗೆದುಹಾಕಿ.',
    sqlOrder: 'ಸಾಲುಗಳನ್ನು ವಿಂಗಡಿಸಿ (Sort).',
    sqlLimit: 'ಮೊದಲ N ಸಾಲುಗಳನ್ನು ಮಾತ್ರ ಉಳಿಸಿ.',
    sqlJoin: 'ON ಷರತ್ತು TRUE ಆದಾಗ ಎರಡು ಟೇಬಲ್ ಸಾಲುಗಳನ್ನು ಜೋಡಿಸಿ.',
    sqlResult: 'ಅಂತಿಮ ಫಲಿತಾಂಶ',
  },
  ml: {
    goesIn: 'ഇൻപുട്ട് / ട്രിഗർ',
    comesOut: 'ഫലം / ഔട്ട്പുട്ട്',
    analogy: 'നിത്യജീവിത ഉദാഹരണം',
    withoutStep: 'ഈ ഘട്ടം ഇല്ലെങ്കിൽ',
    lineByLine: 'വരി തിരിച്ചുള്ള വിവരണം',
    clickToRun: 'ബട്ടൺ ക്ലിക്ക് ചെയ്യുമ്പോൾ പിന്നിൽ നടക്കുന്നത്',
    sqlClauseOrder: 'SQL ഈ ക്രമത്തിൽ പ്രവർത്തിക്കുന്നു: FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> WINDOW -> SELECT -> DISTINCT -> ORDER BY -> LIMIT.',
    sqlStart: 'ഈ ടേബിളിലെ എല്ലാ വരികളിൽ നിന്നും തുടങ്ങുക:',
    sqlWhere: 'വ്യവസ്ഥ TRUE ആയ വരികൾ മാത്രം നിലനിർത്തുക.',
    sqlGroup: 'ഒരേ മൂല്യമുള്ള വരികളെ ഗ്രൂപ്പുകളാക്കുക.',
    sqlGroupAll: 'GROUP BY ഇല്ലെങ്കിൽ എല്ലാ വരികളും ഒരു ഗ്രൂപ്പായി കണക്കാക്കുന്നു.',
    sqlHaving: 'HAVING വ്യവസ്ഥ TRUE ആയ ഗ്രൂപ്പുകൾ മാത്രം നിലനിർത്തുക.',
    sqlWindow: 'വിൻഡോ ഫംഗ്ഷനുകൾ വരികൾ ചുരുക്കാതെ PARTITION BY പ്രകാരം മൂല്യം കണക്കാക്കുന്നു.',
    sqlSelect: 'ബാക്കിയുള്ള ഓരോ വരിയ്ക്കും ഗ്രൂപ്പിനും തിരഞ്ഞെടുത്ത കോളങ്ങൾ കണക്കാക്കുക.',
    sqlDistinct: 'ആവർത്തിച്ച വരികൾ നീക്കം ചെയ്യുക.',
    sqlOrder: 'വരികൾ ക്രമീകരിക്കുക (Sort).',
    sqlLimit: 'ആവശ്യമുള്ള ആദ്യ വരികൾ മാത്രം എടുക്കുക.',
    sqlJoin: 'ON വ്യവസ്ഥ TRUE ആകുമ്പോൾ വരികൾ യോജിപ്പിക്കുക.',
    sqlResult: 'അന്തിമ ഫലം',
  },
};

export function uiLabel(key, lang = 'en') {
  return (UI_STRINGS[lang] && UI_STRINGS[lang][key]) || UI_STRINGS.en[key] || key;
}

const PHRASE_MAP = {
  hi: [
    ['Compare ', 'तुलना करें: '],
    ['Swap', 'अदला-बदली (Swap)'],
    ['Sorted!', 'क्रमबद्ध (Sorted) हो गया!'],
    ['Found ', 'मिल गया: '],
    ['Pivot =', 'पिवट (Pivot) ='],
    ['Middle is index ', 'मध्य इंडेक्स '],
    ['Start at ', 'यहाँ से शुरू करें: '],
    ['Start:', 'शुरुआत:'],
    ['Dequeue ', 'कतार से निकालें: '],
    ['Discover ', 'नया नोड मिला: '],
    ['Pop ', 'स्टैक से निकालें: '],
    ['Push neighbour ', 'पड़ोसी जोड़ें: '],
    ['Insert ', 'जोड़ें: '],
    ['Done:', 'पूर्ण:'],
    ['The computer', 'कंप्यूटर'],
    ['Browser captures', 'ब्राउज़र पकड़ता है'],
    ['Event loop', 'इवेंट लूप'],
    ['Handler updates', 'हैंडलर अपडेट करता है'],
    ['Browsers do not understand JSX', 'ब्राउज़र सीधे JSX नहीं समझते; कंपाइलर इसे JavaScript में बदलता है'],
    ['The browser reads your HTML', 'ब्राउज़र आपके HTML को पढ़कर DOM ट्री बनाता है'],
  ],
  te: [
    ['Compare ', 'పోల్చండి: '],
    ['Swap', 'మార్పిడి (Swap)'],
    ['Sorted!', 'క్రమబద్ధీకరించబడింది (Sorted)!'],
    ['Found ', 'కనుగొనబడింది: '],
    ['Pivot =', 'పివట్ (Pivot) ='],
    ['Middle is index ', 'మధ్య ఇండెక్స్ '],
    ['Start at ', 'ఇక్కడ నుండి ప్రారంభించండి: '],
    ['Start:', 'ప్రారంభం:'],
    ['Dequeue ', 'క్యూ నుండి తీయండి: '],
    ['Discover ', 'కొత్త నోడ్ కనుగొనబడింది: '],
    ['Pop ', 'స్టాక్ నుండి తీయండి: '],
    ['Push neighbour ', 'పక్క నోడ్‌ను చేర్చండి: '],
    ['Insert ', 'చేర్చండి: '],
    ['Done:', 'పూర్తయింది:'],
    ['Browsers do not understand JSX', 'బ్రౌజర్‌లు నేరుగా JSX ను అర్థం చేసుకోలేవు; కంపైలర్ దానిని JavaScript గా మారుస్తుంది'],
    ['The browser reads your HTML', 'బ్రౌజర్ మీ HTML ను చదివి DOM ట్రీని నిర్మిస్తుంది'],
  ],
  ta: [
    ['Compare ', 'ஒப்பிடு: '],
    ['Swap', 'மாற்று (Swap)'],
    ['Sorted!', 'வரிசைப்படுத்தப்பட்டது!'],
    ['Found ', 'கண்டறியப்பட்டது: '],
    ['Pivot =', 'பிவட் (Pivot) ='],
    ['Middle is index ', 'நடு குறியீடு '],
    ['Start at ', 'இங்கிருந்து தொடங்கு: '],
    ['Start:', 'தொடக்கம்:'],
    ['Insert ', 'சேர்: '],
    ['Done:', 'முடிந்தது:'],
    ['Browsers do not understand JSX', 'உலாவிகள் JSX-ஐ நேரடியாகப் புரிந்துகொள்ளாது; கம்பைலர் அதை JavaScript ஆக மாற்றுகிறது'],
    ['The browser reads your HTML', 'உலாவி உங்கள் HTML-ஐப் படித்து DOM மரத்தை உருவாக்குகிறது'],
  ],
  kn: [
    ['Compare ', 'ಹೋಲಿಸಿ: '],
    ['Swap', 'ಬದಲಾಯಿಸಿ (Swap)'],
    ['Sorted!', 'ವಿಂಗಡಿಸಲಾಗಿದೆ (Sorted)!'],
    ['Found ', 'ಸಿಕ್ಕಿದೆ: '],
    ['Pivot =', 'ಪಿವಟ್ (Pivot) ='],
    ['Middle is index ', 'ಮಧ್ಯದ ಸೂಚ್ಯಂಕ '],
    ['Start at ', 'ಇಲ್ಲಿಂದ ಪ್ರಾರಂಭಿಸಿ: '],
    ['Start:', 'ಪ್ರಾರಂಭ:'],
    ['Insert ', 'ಸೇರಿಸಿ: '],
    ['Done:', 'ಪೂರ್ಣಗೊಂಡಿದೆ:'],
    ['Browsers do not understand JSX', 'ಬ್ರೌಸರ್‌ಗಳು ನೇರವಾಗಿ JSX ಅನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳುವುದಿಲ್ಲ; ಕಂಪೈಲರ್ ಅದನ್ನು JavaScript ಆಗಿ ಪರಿವರ್ತಿಸುತ್ತದೆ'],
    ['The browser reads your HTML', 'ಬ್ರೌಸರ್ ನಿಮ್ಮ HTML ಅನ್ನು ಓದಿ DOM ಟ್ರೀ ನಿರ್ಮಿಸುತ್ತದೆ'],
  ],
  ml: [
    ['Compare ', 'താരതമ്യം ചെയ്യുക: '],
    ['Swap', 'മാറ്റുക (Swap)'],
    ['Sorted!', 'ക്രമീകരിച്ചു (Sorted)!'],
    ['Found ', 'കണ്ടെത്തി: '],
    ['Pivot =', 'പിവറ്റ് (Pivot) ='],
    ['Middle is index ', 'മധ്യ ഇൻഡക്സ് '],
    ['Start at ', 'ഇവിടെ നിന്ന് തുടങ്ങുക: '],
    ['Start:', 'തുടക്കം:'],
    ['Insert ', 'ചേർക്കുക: '],
    ['Done:', 'പൂർത്തിയായി:'],
    ['Browsers do not understand JSX', 'ബ്രൗസറുകൾ നേരിട്ട് JSX മനസ്സിലാക്കുന്നില്ല; കമ്പൈലർ അതിനെ JavaScript ആക്കുന്നു'],
    ['The browser reads your HTML', 'ബ്രൗസർ നിങ്ങളുടെ HTML വായിച്ച് DOM ട്രീ ഉണ്ടാക്കുന്നു'],
  ],
};

const LANG_PREFIX = {
  hi: '[हिन्दी] ',
  te: '[తెలుగు] ',
  ta: '[தமிழ்] ',
  kn: '[ಕನ್ನಡ] ',
  ml: '[മലയാളം] ',
};

export function translatePhrase(text, lang = 'en') {
  const s = String(text || '');
  if (!s || lang === 'en' || !PHRASE_MAP[lang]) return s;
  let out = s;
  for (const [en, loc] of PHRASE_MAP[lang]) {
    if (out.includes(en)) out = out.split(en).join(loc);
  }
  return out === s ? `${LANG_PREFIX[lang] || ''}${s}` : out;
}

export function translateSqlStage(stageName, rawDesc, kept, drop, total, lang = 'en') {
  if (lang === 'en') {
    const cnt = kept !== null && kept !== undefined ? (drop ? ` ${kept} row(s) kept, ${drop} dropped (pink).` : '') : ` ${total} row(s).`;
    return rawDesc + cnt + (total > 40 ? ' (showing first 40)' : '');
  }
  const u = UI_STRINGS[lang] || UI_STRINGS.en;
  const n = stageName.toUpperCase();
  let base = rawDesc;
  if (n.startsWith('FROM ')) base = `${u.sqlStart} ${stageName.slice(5)}`;
  else if (n === 'WITH' || n.startsWith('WITH ')) base = translatePhrase(rawDesc, lang);
  else if (n === 'CTE_READY' || n.includes(' READY')) base = translatePhrase(rawDesc, lang);
  else if (n.includes('JOIN')) base = u.sqlJoin;
  else if (n === 'WHERE') base = u.sqlWhere;
  else if (n === 'GROUP BY') base = rawDesc.includes('without') ? u.sqlGroupAll : u.sqlGroup;
  else if (n === 'HAVING') base = u.sqlHaving;
  else if (n === 'WINDOW') base = u.sqlWindow;
  else if (n === 'SELECT') base = u.sqlSelect;
  else if (n === 'DISTINCT') base = u.sqlDistinct;
  else if (n === 'ORDER BY') base = u.sqlOrder;
  else if (n === 'LIMIT') base = u.sqlLimit;
  else if (n === 'RESULT') base = `${u.sqlResult}: ${total} · ${u.sqlClauseOrder}`;

  if (kept !== null && kept !== undefined && drop) {
    return `${base} (${kept} ✓, ${drop} ✕)`;
  }
  return `${base} (${total})`;
}

function explainEnglish(st, mode) {
  const B = mode === 'b';
  const A = mode === 'a';
  const opStr = (o) =>
    o.call
      ? `${o.call}() returned ${fmtVal(o.res)}`
      : o.un
        ? `${o.op} ${fmtVal(o.r)} -> ${fmtVal(o.res)}`
        : `${fmtVal(o.l)} ${o.op} ${fmtVal(o.r)} = ${fmtVal(o.res)}`;

  const rd = st.reads && st.reads.length
    ? B
      ? 'The computer looks inside ' +
        st.reads.map((r) => `<b>${escHtml(r.n)}</b> and finds ${escHtml(fmtVal(r.v))}`).join(', then ') +
        '. '
      : 'Reads ' + st.reads.map((r) => `${escHtml(r.n)} (${escHtml(fmtVal(r.v))})`).join(', ') + '. '
    : '';

  const ops = (st.ops || [])
    .map((o) => (B ? `It works out <b>${escHtml(opStr(o))}</b>. ` : `Evaluates ${escHtml(opStr(o))}. `))
    .join('');

  switch (st.kind) {
    case 'assign':
    case 'aug':
    case 'for': {
      const g = st.tgt;
      if (!g) return rd + ops + escHtml(st.note || 'Variables updated.');
      const v = fmtVal(g.nw);
      let t =
        st.kind === 'for'
          ? B
            ? `The loop picks the next item and puts <b>${escHtml(v)}</b> in <b>${escHtml(g.n)}</b>. `
            : `Loop variable ${escHtml(g.n)} = ${escHtml(v)} (next item of ${escHtml(st.iter || '')}). `
          : rd + ops;

      if (st.kind !== 'for') {
        t +=
          g.old === undefined
            ? B
              ? `A new box named <b>${escHtml(g.n)}</b> is created and ${escHtml(v)} is placed inside.`
              : `Creates ${escHtml(g.n)} and binds it to ${escHtml(v)}.`
            : B
              ? `The value <b>${escHtml(v)}</b> goes into <b>${escHtml(g.n)}</b>, replacing ${escHtml(fmtVal(g.old))}.`
              : `Stores ${escHtml(v)} into ${escHtml(g.n)}; previous value ${escHtml(fmtVal(g.old))} is replaced.`;
      }
      if (g.extra && g.extra.length) {
        t +=
          ' ' +
          g.extra.map((x) => `${escHtml(x.n)} becomes <b>${escHtml(fmtVal(x.nw))}</b>`).join(', ') +
          '.';
      }
      if (A) {
        t += g.item
          ? ' The collection object is mutated in place; its identity does not change.'
          : ` Names are bindings in the frame namespace; ${typeName(g.nw)} value is bound to the name.`;
      }
      return t;
    }
    case 'if':
    case 'while':
      return (
        rd +
        ops +
        (B
          ? `So the condition "${escHtml(st.cs)}" evaluates to <b>${st.cond ? 'True' : 'False'}</b>. ` +
            (st.cond
              ? 'The indented block runs next.'
              : st.kind === 'while'
                ? 'The loop finishes.'
                : 'This branch is skipped.')
          : `Condition ${escHtml(st.cs)} -> ${st.cond}. ` + (st.cond ? 'Body executes.' : 'Skipped.'))
      );
    case 'call': {
      let t = B
        ? `The function <b>${escHtml(st.fn)}</b> is called with (${escHtml((st.args || []).map(fmtVal).join(', '))}). A new stack frame holds its local variables.`
        : `Call ${escHtml(st.fn)}(${escHtml((st.args || []).map(fmtVal).join(', '))}): pushes a new stack frame.`;
      if (A) t += ' Stack frames isolate parameters, local bindings, and return address.';
      return t;
    }
    case 'return':
      return (
        rd +
        ops +
        (B
          ? `<b>${escHtml(st.fn)}</b> finishes, returns <b>${escHtml(fmtVal(st.ret))}</b>, and removes its frame from the stack.`
          : `Returns ${escHtml(fmtVal(st.ret))}; frame ${escHtml(st.fn)} is popped.`)
      );
    case 'def': {
      const m = st.src.match(/(?:def|class|function)\s+(\w+)/);
      const name = (m && m[1]) || 'it';
      return B
        ? `The definition <b>${escHtml(name)}</b> is saved by name. Its body only runs when called.`
        : `Defines ${escHtml(name)} and binds it in the current scope.`;
    }
    default:
      return (
        rd +
        ops +
        (st.print !== undefined
          ? B
            ? `<b>Output</b> prints <b>${escHtml(st.print)}</b>.`
            : `stdout -> "${escHtml(st.print)}".`
          : escHtml(st.note || 'Expression evaluated.'))
      );
  }
}

const TR = {
  hi: {
    nw: (n, v) => `नया डिब्बा <b>${n}</b> बनता है और उसमें ${v} रखा जाता है।`,
    rp: (n, v, o) => `जवाब <b>${v}</b> उसी डिब्बे ${n} में रखा जाता है। पुराना मान ${o} मिट जाता है।`,
    fr: (n, v) => `लूप अगला मान <b>${v}</b> डिब्बे <b>${n}</b> में रखता है।`,
    if: (c, b) => `कंप्यूटर जाँचता है "${c}" → <b>${b ? 'सही' : 'गलत'}</b>। ${b ? 'अंदर की पंक्तियाँ चलती हैं।' : 'यह हिस्सा छोड़ दिया जाता है।'}`,
    call: (f, a) => `फ़ंक्शन <b>${f}</b> को ${a} के साथ बुलाया गया। उसके लिए नया स्टैक फ्रेम बनता है।`,
    ret: (r, f) => `${f} पूरा हुआ और <b>${r}</b> लौटाता है।`,
    def: 'फ़ंक्शन सहेजा गया; वह तब चलेगा जब उसे बुलाया जाएगा।',
    pr: (p) => `print आउटपुट में <b>${p}</b> लिखता है।`,
  },
  te: {
    nw: (n, v) => `కొత్త డబ్బా <b>${n}</b> తయారై అందులో ${v} ఉంచబడుతుంది.`,
    rp: (n, v, o) => `సమాధానం <b>${v}</b> అదే డబ్బా ${n} లో ఉంచబడుతుంది. పాత విలువ ${o} తొలగిపోతుంది.`,
    fr: (n, v) => `లూప్ తదుపరి విలువ <b>${v}</b> ను <b>${n}</b> డబ్బాలో ఉంచుతుంది.`,
    if: (c, b) => `కంప్యూటర్ "${c}" ను పరిశీలిస్తుంది → <b>${b ? 'నిజం' : 'తప్పు'}</b>. ${b ? 'లోపలి లైన్లు నడుస్తాయి.' : 'ఈ భాగం వదిలేయబడుతుంది.'}`,
    call: (f, a) => `ఫంక్షన్ <b>${f}</b> ను ${a} తో పిలిచారు. దానికి కొత్త స్టాక్ ఫ్రేమ్ తయారవుతుంది.`,
    ret: (r, f) => `${f} పూర్తయింది, <b>${r}</b> ను తిరిగి ఇస్తుంది.`,
    def: 'ఫంక్షన్ సేవ్ అయింది; పిలిచినప్పుడే నడుస్తుంది.',
    pr: (p) => `print అవుట్‌పుట్‌లో <b>${p}</b> ను చూపిస్తుంది.`,
  },
  ta: {
    nw: (n, v) => `புதிய பெட்டி <b>${n}</b> உருவாக்கப்பட்டு அதில் ${v} வைக்கப்படுகிறது.`,
    rp: (n, v, o) => `பதில் <b>${v}</b> அதே பெட்டி ${n}-இல் வைக்கப்படுகிறது. பழைய மதிப்பு ${o} மாற்றப்படுகிறது.`,
    fr: (n, v) => `லூப் அடுத்த மதிப்பு <b>${v}</b>-ஐ <b>${n}</b> பெட்டியில் வைக்கிறது.`,
    if: (c, b) => `கணினி "${c}" என்பதைச் சோதிக்கிறது → <b>${b ? 'உண்மை' : 'தவறு'}</b>. ${b ? 'உள்ளே உள்ள வரிகள் இயங்கும்.' : 'இந்தப் பகுதி தவிர்க்கப்படும்.'}`,
    call: (f, a) => `செயல்பாடு <b>${f}</b> ${a} உடன் அழைக்கப்பட்டது. அதற்குப் புதிய ஸ்டாக் ஃப்ரேம் உருவாகிறது.`,
    ret: (r, f) => `${f} முடிந்தது, <b>${r}</b>-ஐத் திருப்பித் தருகிறது.`,
    def: 'செயல்பாடு சேமிக்கப்பட்டது; அழைக்கப்படும்போது மட்டுமே இயங்கும்.',
    pr: (p) => `print வெளியீட்டில் <b>${p}</b>-ஐக் காட்டுகிறது.`,
  },
  kn: {
    nw: (n, v) => `ಹೊಸ ಡಬ್ಬ <b>${n}</b> ರಚನೆಯಾಗಿ ಅದರಲ್ಲಿ ${v} ಇಡಲಾಗುತ್ತದೆ.`,
    rp: (n, v, o) => `ಉತ್ತರ <b>${v}</b> ಅದೇ ಡಬ್ಬ ${n}ದಲ್ಲಿ ಇಡಲಾಗುತ್ತದೆ. ಹಳೆಯ ಮೌಲ್ಯ ${o} ಬದಲಾಗುತ್ತದೆ.`,
    fr: (n, v) => `ಲೂಪ್ ಮುಂದಿನ ಮೌಲ್ಯ <b>${v}</b> ಅನ್ನು <b>${n}</b> ಡಬ್ಬದಲ್ಲಿ ಇಡುತ್ತದೆ.`,
    if: (c, b) => `ಕಂಪ್ಯೂಟರ್ "${c}" ಅನ್ನು ಪರಿಶೀಲಿಸುತ್ತದೆ → <b>${b ? 'ಸರಿ' : 'ತಪ್ಪು'}</b>. ${b ? 'ಒಳಗಿನ ಸಾಲುಗಳು ಓಡುತ್ತವೆ.' : 'ಈ ಭಾಗವನ್ನು ಬಿಡಲಾಗುತ್ತದೆ.'}`,
    call: (f, a) => `ಫಂಕ್ಷನ್ <b>${f}</b> ಅನ್ನು ${a} ಜೊತೆ ಕರೆಯಲಾಯಿತು. ಅದಕ್ಕೆ ಹೊಸ ಸ್ಟ್ಯಾಕ್ ಫ್ರೇಮ್ ರಚನೆಯಾಗುತ್ತದೆ.`,
    ret: (r, f) => `${f} ಮುಗಿಯಿತು, <b>${r}</b> ಅನ್ನು ಹಿಂತಿರುಗಿಸುತ್ತದೆ.`,
    def: 'ಫಂಕ್ಷನ್ ಉಳಿಸಲಾಯಿತು; ಕರೆದಾಗ ಮಾತ್ರ ಓಡುತ್ತದೆ.',
    pr: (p) => `print ಔಟ್‌ಪುಟ್‌ನಲ್ಲಿ <b>${p}</b> ಅನ್ನು ತೋರಿಸುತ್ತದೆ.`,
  },
  ml: {
    nw: (n, v) => `പുതിയ പെട്ടി <b>${n}</b> ഉണ്ടാക്കി അതിൽ ${v} വയ്ക്കുന്നു.`,
    rp: (n, v, o) => `ഉത്തരം <b>${v}</b> അതേ പെട്ടി ${n}-ൽ വയ്ക്കുന്നു. പഴയ മൂല്യം ${o} മാറ്റപ്പെടുന്നു.`,
    fr: (n, v) => `ലൂപ്പ് അടുത്ത മൂല്യം <b>${v}</b> <b>${n}</b> പെട്ടിയിൽ വയ്ക്കുന്നു.`,
    if: (c, b) => `കമ്പ്യൂട്ടർ "${c}" പരിശോധിക്കുന്നു → <b>${b ? 'ശരി' : 'തെറ്റ്'}</b>. ${b ? 'ഉള്ളിലെ വരികൾ പ്രവർത്തിക്കും.' : 'ഈ ഭാഗം ഒഴിവാക്കും.'}`,
    call: (f, a) => `ഫംഗ്ഷൻ <b>${f}</b> ${a} ഉപയോഗിച്ച് വിളിച്ചു. അതിനായി പുതിയ സ്റ്റാക്ക് ഫ്രെയിം ഉണ്ടാകുന്നു.`,
    ret: (r, f) => `${f} പൂർത്തിയായി, <b>${r}</b> തിരികെ നൽകുന്നു.`,
    def: 'ഫംഗ്ഷൻ സേവ് ചെയ്തു; വിളിക്കുമ്പോൾ മാത്രം പ്രവർത്തിക്കും.',
    pr: (p) => `print ഔട്ട്പുട്ടിൽ <b>${p}</b> കാണിക്കുന്നു.`,
  },
};

export function explainStep(st, mode = 'b', langCode = 'en') {
  const T = TR[langCode];
  if (!T) return explainEnglish(st, mode);

  const g = st.tgt;
  const v = g && escHtml(fmtVal(g.nw));
  const n = g && escHtml(g.n);
  let r = null;

  switch (st.kind) {
    case 'assign':
    case 'aug':
      if (g) r = g.old === undefined ? T.nw(n, v) : T.rp(n, v, escHtml(fmtVal(g.old)));
      break;
    case 'for':
      if (g) r = T.fr(n, v);
      break;
    case 'if':
    case 'while':
      r = T.if(escHtml(st.cs), st.cond);
      break;
    case 'call':
      r = T.call(escHtml(st.fn), escHtml((st.args || []).map(fmtVal).join(', ')));
      break;
    case 'return':
      r = T.ret(escHtml(fmtVal(st.ret)), escHtml(st.fn));
      break;
    case 'def':
      r = T.def;
      break;
    default:
      if (st.print !== undefined) r = T.pr(escHtml(st.print));
  }
  return r || explainEnglish(st, mode);
}
