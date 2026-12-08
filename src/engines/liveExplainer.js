import { translatePhrase } from './translators.js';

const LIVE_TPL = {
  hi: {
    Loop: (d) => `लूप हर चरण में दोहराया जाता है: ${d}`,
    Branch: (d) => `शर्त की जाँच होती है (${d}); सही होने पर अंदर का कोड चलेगा।`,
    Function: (d) => `फ़ंक्शन ${d} परिभाषित होता है; कॉल करने पर ही चलेगा।`,
    Assign: (d) => `${d} वेरिएबल में मान सहेजा जाता है।`,
    Return: (d) => `फ़ंक्शन समाप्त होकर ${d} वापस भेजता है।`,
    Output: (d) => `${d} को आउटपुट में प्रिंट करता है।`,
    SELECT: () => 'आउटपुट में दिखाने के लिए कॉलम चुनता है।',
    FROM: () => 'स्रोत तालिका से शुरुआती पंक्तियाँ पढ़ता है।',
    JOIN: () => 'ON शर्त के आधार पर दो तालिकाओं की पंक्तियाँ जोड़ता है।',
    WHERE: () => 'GROUP BY से पहले केवल शर्त पूरी करने वाली पंक्तियाँ रखता है।',
    'GROUP BY': () => 'समान कॉलम मान वाली पंक्तियों का समूह बनाता है।',
    HAVING: () => 'समूह बनाने के बाद केवल मान्य समूह रखता है।',
    WINDOW: () => 'बिना पंक्तियाँ कम किए PARTITION BY के अंदर रैंक/औसत निकालता है।',
    'ORDER BY': () => 'परिणाम की पंक्तियों को क्रमबद्ध करता है।',
    LIMIT: () => 'केवल पहली निर्धारित पंक्तियाँ लौटाता है।',
    'React Hook': () => 'रिएक्टिव स्टेट बनाता है; अपडेट करने पर UI स्वतः फिर से रेंडर होगा।',
    'Event Binding': () => 'यूज़र क्लिक/इनपुट पर आपका JS हैंडलर चलाने के लिए इवेंट लिसनर जोड़ता है।',
    'DOM Mutation': () => 'ब्राउज़र के लाइव DOM को सीधे बदलकर स्क्रीन अपडेट करता है।',
  },
  te: {
    Loop: (d) => `లూప్ ప్రతి దశలో పునరావృతమవుతుంది: ${d}`,
    Branch: (d) => `షరతు (${d}) సరిచూడబడుతుంది; నిజమైతే లోపలి కోడ్ నడుస్తుంది.`,
    Function: (d) => `ఫంక్షన్ ${d} నిర్వచించబడింది; పిలిచినప్పుడు మాత్రమే నడుస్తుంది.`,
    Assign: (d) => `${d} వేరియబుల్‌లో విలువను నిల్వ చేస్తుంది.`,
    Return: (d) => `ఫంక్షన్ ముగిసి ${d} ను తిరిగి పంపుతుంది.`,
    Output: (d) => `${d} విలువను అవుట్‌పుట్‌లో చూపిస్తుంది.`,
    SELECT: () => 'అవుట్‌పుట్‌లో చూపాల్సిన కాలమ్‌లను ఎంచుకుంటుంది.',
    FROM: () => 'మూల పట్టిక నుండి ప్రారంభ వరుసలను చదువుతుంది.',
    JOIN: () => 'ON షరతు ఆధారంగా రెండు పట్టికల వరుసలను కలుపుతుంది.',
    WHERE: () => 'GROUP BY కు ముందు షరతుకు సరిపోయే వరుసలను మాత్రమే ఉంచుతుంది.',
    'GROUP BY': () => 'ఒకే విలువ ఉన్న వరుసలను గ్రూపులుగా చేరుస్తుంది.',
    HAVING: () => 'గ్రూపుల తర్వాత షరతుకు సరిపోయే గ్రూపులను మాత్రమే ఉంచుతుంది.',
    WINDOW: () => 'వరుసలను తగ్గించకుండా PARTITION BY లోపల ర్యాంక్/సగటు లెక్కిస్తుంది.',
    'ORDER BY': () => 'ఫలిత వరుసలను క్రమంలో అమర్చుతుంది.',
    LIMIT: () => 'మొదటి నిర్ణీత వరుసలను మాత్రమే తిరిగి ఇస్తుంది.',
    'React Hook': () => 'రియాక్టివ్ స్టేట్‌ను సృష్టిస్తుంది; మార్చినప్పుడు UI తిరిగి రెండర్ అవుతుంది.',
    'Event Binding': () => 'వినియోగదారు క్లిక్ చేసినప్పుడు మీ JS ఫంక్షన్ నడవడానికి ఈవెంట్ లిజనర్‌ను జతచేస్తుంది.',
    'DOM Mutation': () => 'లైవ్ DOM నోడ్‌ను మార్చి స్క్రీన్‌ను వెంటనే అప్‌డేట్ చేస్తుంది.',
  },
  ta: {
    Loop: (d) => `சுழற்சி ஒவ்வொரு படியிலும் இயங்குகிறது: ${d}`,
    Branch: (d) => `நிபந்தனை (${d}) சோதிக்கப்படுகிறது; உண்மையானால் உள்ளே உள்ள வரி இயங்கும்.`,
    Function: (d) => `செயல்பாடு ${d} வரையறுக்கப்பட்டது; அழைக்கும்போது மட்டுமே இயங்கும்.`,
    Assign: (d) => `${d} மாறியில் மதிப்பைச் சேமிக்கிறது.`,
    Return: (d) => `செயல்பாடு முடிந்து ${d}-ஐ திருப்பி அனுப்புகிறது.`,
    Output: (d) => `${d}-ஐ வெளியீட்டில் அச்சிடுகிறது.`,
    SELECT: () => 'வெளியீட்டில் காட்ட வேண்டிய நெடுவரிசைகளைத் தேர்ந்தெடுக்கிறது.',
    FROM: () => 'மூல அட்டவணையிலிருந்து வரிசைகளைப் படிக்கிறது.',
    JOIN: () => 'ON நிபந்தனைப்படி இரு அட்டவணை வரிசைகளை இணைக்கிறது.',
    WHERE: () => 'GROUP BY-க்கு முன் நிபந்தனைக்கு உட்பட்ட வரிசைகளை மட்டும் வைத்திருக்கிறது.',
    'GROUP BY': () => 'ஒரே மதிப்புள்ள வரிசைகளைக் குழுக்களாக்குகிறது.',
    HAVING: () => 'குழுவாக்கலுக்குப் பின் தகுதியான குழுக்களை மட்டும் வைத்திருக்கிறது.',
    WINDOW: () => 'வரிசைகளைச் சுருக்காமல் PARTITION BY-க்குள் தரவரிசை/சராசரி கணக்கிடுகிறது.',
    'ORDER BY': () => 'முடிவு வரிசைகளை வரிசைப்படுத்துகிறது.',
    LIMIT: () => 'முதல் N வரிசைகளை மட்டும் திருப்பித் தருகிறது.',
    'React Hook': () => 'React state உருவாக்குகிறது; மாற்றும்போது UI மீண்டும் ரெண்டர் ஆகும்.',
    'Event Binding': () => 'பயனர் கிளிக் செய்யும்போது JS செயல்பாட்டை இயக்கும் event listener இணைக்கிறது.',
    'DOM Mutation': () => 'நேரடி DOM-ஐ மாற்றி திரையைப் புதுப்பிக்கிறது.',
  },
  kn: {
    Loop: (d) => `ಲೂಪ್ ಪ್ರತಿ ಹಂತದಲ್ಲಿ ಪುನರಾವರ್ತನೆಯಾಗುತ್ತದೆ: ${d}`,
    Branch: (d) => `ಷರತ್ತು (${d}) ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ; ಸರಿ ಇದ್ದರೆ ಒಳಗಿನ ಕೋಡ್ ಓಡುತ್ತದೆ.`,
    Function: (d) => `ಫಂಕ್ಷನ್ ${d} ವ್ಯಾಖ್ಯಾನಿಸಲಾಗಿದೆ; ಕರೆದಾಗ ಮಾತ್ರ ಓಡುತ್ತದೆ.`,
    Assign: (d) => `${d} ವೇರಿಯಬಲ್‌ನಲ್ಲಿ ಮೌಲ್ಯವನ್ನು ಸಂಗ್ರಹಿಸುತ್ತದೆ.`,
    Return: (d) => `ಫಂಕ್ಷನ್ ಮುಗಿಸಿ ${d} ಅನ್ನು ಹಿಂತಿರುಗಿಸುತ್ತದೆ.`,
    Output: (d) => `${d} ಅನ್ನು ಔಟ್‌ಪುಟ್‌ನಲ್ಲಿ ಮುದ್ರಿಸುತ್ತದೆ.`,
    SELECT: () => 'ಔಟ್‌ಪುಟ್‌ನಲ್ಲಿ ತೋರಿಸಲು ಕಾಲಮ್‌ಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡುತ್ತದೆ.',
    FROM: () => 'ಮೂಲ ಟೇಬಲ್‌ನಿಂದ ಆರಂಭಿಕ ಸಾಲುಗಳನ್ನು ಓದುತ್ತದೆ.',
    JOIN: () => 'ON ಷರತ್ತಿನ ಮೇಲೆ ಎರಡು ಟೇಬಲ್‌ಗಳ ಸಾಲುಗಳನ್ನು ಸೇರಿಸುತ್ತದೆ.',
    WHERE: () => 'GROUP BY ಗಿಂತ ಮೊದಲು ಷರತ್ತಿಗೆ ಹೊಂದುವ ಸಾಲುಗಳನ್ನು ಮಾತ್ರ ಉಳಿಸುತ್ತದೆ.',
    'GROUP BY': () => 'ಒಂದೇ ಮೌಲ್ಯದ ಸಾಲುಗಳನ್ನು ಗುಂಪು ಮಾಡುತ್ತದೆ.',
    HAVING: () => 'ಗುಂಪು ಮಾಡಿದ ನಂತರ ಸರಿಯಾದ ಗುಂಪುಗಳನ್ನು ಮಾತ್ರ ಉಳಿಸುತ್ತದೆ.',
    WINDOW: () => 'ಸಾಲುಗಳನ್ನು ಕುಗ್ಗಿಸದೆ PARTITION BY ಒಳಗೆ ರ‍್ಯಾಂಕ್/ಸರಾಸರಿ ಲೆಕ್ಕಹಾಕುತ್ತದೆ.',
    'ORDER BY': () => 'ಫಲಿತಾಂಶ ಸಾಲುಗಳನ್ನು ವಿಂಗಡಿಸುತ್ತದೆ.',
    LIMIT: () => 'ಮೊದಲ ನಿರ್ದಿಷ್ಟ ಸಾಲುಗಳನ್ನು ಮಾತ್ರ ಹಿಂತಿರುಗಿಸುತ್ತದೆ.',
    'React Hook': () => 'ರಿಯಾಕ್ಟಿವ್ ಸ್ಟೇಟ್ ರಚಿಸುತ್ತದೆ; ಬದಲಾಯಿಸಿದಾಗ UI ಮರು-ರೆಂಡರ್ ಆಗುತ್ತದೆ.',
    'Event Binding': () => 'ಬಳಕೆದಾರ ಕ್ಲಿಕ್ ಮಾಡಿದಾಗ JS ಹ್ಯಾಂಡ್ಲರ್ ಚಲಾಯಿಸಲು ಈವೆಂಟ್ ಲಿಸನರ್ ಸೇರಿಸುತ್ತದೆ.',
    'DOM Mutation': () => 'ಲೈವ್ DOM ಅನ್ನು ಬದಲಾಯಿಸಿ ಪರದೆಯನ್ನು ನವೀಕರಿಸುತ್ತದೆ.',
  },
  ml: {
    Loop: (d) => `ലൂപ്പ് ഓരോ ഘട്ടത്തിലും ആവർത്തിക്കുന്നു: ${d}`,
    Branch: (d) => `വ്യവസ്ഥ (${d}) പരിശോധിക്കുന്നു; ശരിയാണെങ്കിൽ ഉള്ളിലെ കോഡ് പ്രവർത്തിക്കും.`,
    Function: (d) => `ഫംഗ്ഷൻ ${d} നിർവചിക്കുന്നു; വിളിക്കുമ്പോൾ മാത്രം പ്രവർത്തിക്കും.`,
    Assign: (d) => `${d} വേരിയബിളിൽ മൂല്യം സൂക്ഷിക്കുന്നു.`,
    Return: (d) => `ഫംഗ്ഷൻ പൂർത്തിയാക്കി ${d} തിരികെ നൽകുന്നു.`,
    Output: (d) => `${d} ഔട്ട്പുട്ടിലേക്ക് പ്രിന്റ് ചെയ്യുന്നു.`,
    SELECT: () => 'ഔട്ട്പുട്ടിൽ കാണിക്കേണ്ട കോളങ്ങൾ തിരഞ്ഞെടുക്കുന്നു.',
    FROM: () => 'സോഴ്സ് ടേബിളിൽ നിന്ന് വരികൾ വായിക്കുന്നു.',
    JOIN: () => 'ON വ്യവസ്ഥ പ്രകാരം രണ്ട് ടേബിളുകളിലെ വരികൾ യോജിപ്പിക്കുന്നു.',
    WHERE: () => 'GROUP BY-ക്ക് മുമ്പ് വ്യവസ്ഥ പാലിക്കുന്ന വരികൾ മാത്രം നിലനിർത്തുന്നു.',
    'GROUP BY': () => 'സമാന മൂല്യമുള്ള വരികളെ ഗ്രൂപ്പുകളാക്കുന്നു.',
    HAVING: () => 'ഗ്രൂപ്പിംഗിന് ശേഷം വ്യവസ്ഥ പാലിക്കുന്ന ഗ്രൂപ്പുകൾ മാത്രം നിലനിർത്തുന്നു.',
    WINDOW: () => 'വരികൾ കുറയ്ക്കാതെ PARTITION BY-യിൽ റാങ്ക്/ശരാശരി കണക്കാക്കുന്നു.',
    'ORDER BY': () => 'ഫലത്തിലെ വരികൾ ക്രമീകരിക്കുന്നു.',
    LIMIT: () => 'ആദ്യത്തെ നിശ്ചിത വരികൾ മാത്രം നൽകുന്നു.',
    'React Hook': () => 'റിയാക്ടീവ് സ്റ്റേറ്റ് നിർമ്മിക്കുന്നു; മാറ്റുമ്പോൾ UI വീണ്ടും റെൻഡർ ചെയ്യും.',
    'Event Binding': () => 'ക്ലിക്ക് ചെയ്യുമ്പോൾ JS ഹാൻഡ്ലർ പ്രവർത്തിക്കാൻ ഇവന്റ് ലിസണർ ചേർക്കുന്നു.',
    'DOM Mutation': () => 'ലൈവ് DOM മാറ്റി സ്ക്രീൻ അപ്ഡേറ്റ് ചെയ്യുന്നു.',
  },
};

function makeResult(line, tag, summary, detailArg = '', explainLang = 'en') {
  const locFn = LIVE_TPL[explainLang] && LIVE_TPL[explainLang][tag];
  return {
    line,
    tag,
    summary: locFn ? locFn(detailArg || summary) : explainLang === 'en' ? summary : translatePhrase(summary, explainLang),
  };
}

export function explainCodeLive(code, cursorLine = 1, lab = 'trace', subLang = 'python', explainLang = 'en') {
  const lines = String(code || '').split('\n');
  const idx = Math.max(0, Math.min(lines.length - 1, (cursorLine || 1) - 1));
  const raw = lines[idx] || '';
  const t = raw.trim();

  if (!String(code || '').trim()) {
    return makeResult(
      idx + 1,
      'Ready',
      'Start typing code above — live explanations update line-by-line as you write.',
      '',
      explainLang
    );
  }

  if (!t) {
    let j = idx - 1;
    while (j >= 0 && !lines[j].trim()) j--;
    if (j >= 0) {
      if (raw.length > 0) {
        return makeResult(
          idx + 1,
          'Indented Line',
          `Line ${idx + 1} (${raw.length} spaces indent after Line ${j + 1}) — type your next inside-block statement to animate live.`,
          '',
          explainLang
        );
      }
      return makeResult(
        idx + 1,
        'Next Line',
        `Line ${idx + 1} ready (follows Line ${j + 1}) — start typing to trace & animate this line live.`,
        '',
        explainLang
      );
    }
    return makeResult(idx + 1, 'Blank', 'Blank line separates logical blocks for readability.', '', explainLang);
  }

  // SQL Live Explanation
  if (lab === 'sql' || subLang === 'sql') {
    const low = t.toLowerCase();
    if (/^(--|\/\*)/.test(t)) return makeResult(idx + 1, 'Comment', 'SQL comment — ignored by the query engine.', '', explainLang);
    if (/^with\b/.test(low)) return makeResult(idx + 1, 'CTE', 'Defines a temporary named result table (CTE) you can query below.', '', explainLang);
    if (/^select\b/.test(low)) return makeResult(idx + 1, 'SELECT', 'Chooses the columns, aggregates, or window expressions to return.', '', explainLang);
    if (/\bover\s*\(/i.test(low)) return makeResult(idx + 1, 'WINDOW', 'Window calculation across each PARTITION BY group in ORDER BY sequence without collapsing rows.', '', explainLang);
    if (/^from\b/.test(low)) return makeResult(idx + 1, 'FROM', 'Reads initial rows from the source table or subquery.', '', explainLang);
    if (/\bjoin\b/.test(low)) return makeResult(idx + 1, 'JOIN', 'Combines rows from two tables wherever the ON match condition evaluates to TRUE.', '', explainLang);
    if (/^where\b/.test(low)) return makeResult(idx + 1, 'WHERE', 'Filters individual rows before grouping or computing aggregates.', '', explainLang);
    if (/^group\s+by\b/.test(low)) return makeResult(idx + 1, 'GROUP BY', 'Buckets rows sharing the same column values into summary groups.', '', explainLang);
    if (/^having\b/.test(low)) return makeResult(idx + 1, 'HAVING', 'Filters entire groups after GROUP BY and aggregates run.', '', explainLang);
    if (/^order\s+by\b/.test(low)) return makeResult(idx + 1, 'ORDER BY', 'Sorts output rows ascending (ASC) or descending (DESC).', '', explainLang);
    if (/^limit\b/.test(low)) return makeResult(idx + 1, 'LIMIT', 'Caps how many rows are returned (with optional OFFSET).', '', explainLang);
    if (/^union\b/.test(low)) return makeResult(idx + 1, 'UNION', 'Stacks rows from two SELECT queries vertically.', '', explainLang);
    if (/^insert\b/.test(low)) return makeResult(idx + 1, 'INSERT', 'Adds one or more new rows into a table.', '', explainLang);
    if (/^update\b/.test(low)) return makeResult(idx + 1, 'UPDATE', 'Modifies existing rows matching the WHERE condition.', '', explainLang);
    if (/^delete\b/.test(low)) return makeResult(idx + 1, 'DELETE', 'Removes rows matching WHERE (or all rows if no WHERE is given).', '', explainLang);
    if (/^create\s+table\b/.test(low)) return makeResult(idx + 1, 'CREATE TABLE', 'Creates a new table schema with the declared column types.', '', explainLang);
    if (/\bcase\b|\bwhen\b/.test(low)) return makeResult(idx + 1, 'CASE', 'Conditional expression returning different values per WHEN condition.', '', explainLang);
    return makeResult(idx + 1, 'Clause Expr', `Evaluates SQL expression "${t.slice(0, 70)}" inside the current clause.`, t, explainLang);
  }

  // Frontend Live Explanation
  if (lab === 'frontend') {
    if (subLang === 'html') {
      const tagM = t.match(/^<\/?([A-Za-z][\w-]*)/);
      if (t.startsWith('<!--')) return makeResult(idx + 1, 'HTML Comment', 'Comment ignored when building DOM nodes.', '', explainLang);
      if (t.startsWith('</')) return makeResult(idx + 1, 'Close Tag', `Closes the <${tagM ? tagM[1] : ''}> container element in the DOM tree.`, '', explainLang);
      if (tagM) {
        const idM = t.match(/\bid\s*=\s*["']([^"']+)["']/);
        const clsM = t.match(/\bclass\s*=\s*["']([^"']+)["']/);
        return makeResult(
          idx + 1,
          `<${tagM[1]}>`,
          `Creates a <${tagM[1]}> DOM node${idM ? ` with id #${idM[1]} (targetable in JS/CSS)` : ''}${clsM ? ` styled by .${clsM[1]}` : ''}.`,
          '',
          explainLang
        );
      }
      return makeResult(idx + 1, 'HTML Text', 'Creates a DOM TextNode rendered inside its parent tag.', '', explainLang);
    }
    if (subLang === 'css') {
      if (t.startsWith('/*')) return makeResult(idx + 1, 'CSS Comment', 'Comment ignored by the CSS parser.', '', explainLang);
      if (t.includes('{')) return makeResult(idx + 1, 'CSS Selector', `Targets DOM elements matching "${t.replace(/\{.*$/, '').trim()}" to apply style rules.`, '', explainLang);
      if (t === '}') return makeResult(idx + 1, 'Rule End', 'Closes the CSS declaration block.', '', explainLang);
      const prop = t.match(/^([\w-]+)\s*:\s*([^;]+)/);
      if (prop) {
        const layoutProps = ['display', 'flex', 'grid', 'gap', 'padding', 'margin', 'width', 'height', 'position'];
        const isLayout = layoutProps.some((p) => prop[1].includes(p));
        return makeResult(
          idx + 1,
          isLayout ? 'Layout CSS' : 'Paint CSS',
          `Sets "${prop[1]}" to ${prop[2].trim()} — triggers ${isLayout ? 'Layout geometry calculation + Repaint' : 'Visual Paint'} on matched elements.`,
          '',
          explainLang
        );
      }
    }
    if (/\buseState\s*\(/.test(t)) return makeResult(idx + 1, 'React Hook', 'Creates reactive component state; calling its setter re-renders the component and updates the DOM.', '', explainLang);
    if (/\buseEffect\s*\(/.test(t)) return makeResult(idx + 1, 'React Effect', 'Schedules a side effect to run after React commits changes to the DOM.', '', explainLang);
    if (/addEventListener\s*\(\s*['"](\w+)['"]/.test(t)) {
      const ev = t.match(/addEventListener\s*\(\s*['"](\w+)['"]/)[1];
      return makeResult(idx + 1, 'Event Binding', `Registers a "${ev}" listener in the browser event loop so user clicks/input run your JS handler.`, '', explainLang);
    }
    if (/\bon(Click|Change|Input|Submit)\s*=/.test(t)) {
      const ev = t.match(/\bon(Click|Change|Input|Submit)/)[1];
      return makeResult(idx + 1, `on${ev}`, `Wires user ${ev.toLowerCase()} interaction directly to your React handler -> state update -> DOM diff.`, '', explainLang);
    }
    if (/\.(textContent|innerHTML|innerText|appendChild|className)\b/.test(t)) {
      return makeResult(idx + 1, 'DOM Mutation', 'Mutates the live browser DOM node directly, triggering layout/repaint in the preview.', '', explainLang);
    }
    if (/getElementById|querySelector/.test(t)) {
      return makeResult(idx + 1, 'DOM Lookup', 'Searches the DOM tree for a matching HTML element reference.', '', explainLang);
    }
  }

  // AI / Python / JS / DSA Live Explanation
  if (/^(#|\/\/)/.test(t)) return makeResult(idx + 1, 'Comment', 'Human-readable note; skipped at runtime.', '', explainLang);
  if (/^@(?:functools\.)?(?:lru_cache|cache)/.test(t)) return makeResult(idx + 1, 'Memoize', 'Caches function return values per argument tuple so repeated calls are O(1).', '', explainLang);
  if (/^(?:from|import)\s/.test(t)) return makeResult(idx + 1, 'Import', `Loads module/symbols from "${t.slice(0, 50)}" into scope.`, '', explainLang);
  if (/StateGraph\s*\(/.test(t)) return makeResult(idx + 1, 'LangGraph', 'Initializes a stateful workflow graph where nodes read and return state updates.', '', explainLang);
  if (/add_node\s*\(/.test(t)) return makeResult(idx + 1, 'Graph Node', 'Registers a worker function node inside the LangGraph state machine.', '', explainLang);
  if (/add_conditional_edges\s*\(/.test(t)) return makeResult(idx + 1, 'Router Edge', 'Branches execution dynamically based on the routing function output.', '', explainLang);
  if (/ChatPromptTemplate|PromptTemplate/.test(t)) return makeResult(idx + 1, 'Prompt', 'Builds a parameterized prompt template filled with runtime variables.', '', explainLang);
  if (/FAISS|Chroma|as_retriever/.test(t)) return makeResult(idx + 1, 'Vector Store', 'Indexes or retrieves semantically similar text chunks by vector distance.', '', explainLang);
  if (/[^|]\s\|\s[^|]/.test(t)) return makeResult(idx + 1, 'LCEL Pipe', 'Pipes output from the left runnable straight into the next component.', '', explainLang);
  if (/^(?:def|function)\s+(\w+)\s*\(([^)]*)\)/.test(t)) {
    const m = t.match(/^(?:def|function)\s+(\w+)\s*\(([^)]*)\)/);
    return makeResult(idx + 1, 'Function', `Defines ${m[1]}(${m[2].trim()}); code inside runs only when ${m[1]}() is called.`, `${m[1]}(${m[2].trim()})`, explainLang);
  }
  if (/^class\s+(\w+)/.test(t)) {
    const m = t.match(/^class\s+(\w+)/);
    return makeResult(idx + 1, 'Class', `Declares blueprint class ${m[1]} bundling data attributes and methods.`, m[1], explainLang);
  }
  if (/^(?:for|while)\b/.test(t)) {
    const detail = t.replace(/[:{]\s*$/, '');
    return makeResult(
      idx + 1,
      'Loop',
      /^while/.test(t)
        ? `Repeats indented block while condition "${t.replace(/^while\s+/, '').replace(/[:{]\s*$/, '')}" remains true.`
        : `Iterates step-by-step across sequence: "${detail}".`,
      detail,
      explainLang
    );
  }
  if (/^(?:\}\s*)?(?:if|elif|else\s+if)\b/.test(t)) {
    const cond = t.replace(/^[\}\s]*(?:elif|else\s+if|if)\s*/, '').replace(/[:{]\s*$/, '');
    return makeResult(idx + 1, 'Branch', `Tests condition "${cond}" — executes body only when true.`, cond, explainLang);
  }
  if (/^else\b/.test(t)) return makeResult(idx + 1, 'Else', 'Fallback branch that runs when earlier conditions were false.', '', explainLang);
  if (/^return\b/.test(t)) {
    const rv = t.replace(/^return\s*/, '').replace(/;$/, '') || 'None';
    return makeResult(idx + 1, 'Return', `Exits the function and sends "${rv}" back to the caller.`, rv, explainLang);
  }
  if (/^(?:print|console\.log)\s*\(/.test(t)) return makeResult(idx + 1, 'Output', `Writes the evaluated arguments of ${t.slice(0, 45)} to stdout.`, t.slice(0, 45), explainLang);
  if (/,\s*[^=]+=\s*[^=]/.test(t)) return makeResult(idx + 1, 'Unpack / Swap', 'Evaluates all right-hand values first, then assigns each left-hand target simultaneously.', '', explainLang);
  if (/(\+=|-=|\*=|\/\/=|\/=|%=)/.test(t)) return makeResult(idx + 1, 'Update', `Updates variable in-place using ${t.match(/(\+=|-=|\*=|\/\/=|\/=|%=)/)[1]} operator.`, '', explainLang);
  if (/=(?!=)/.test(t)) {
    const lhs = t.split(/=(?!=)/)[0].replace(/^(?:let|const|var)\s+/, '').trim();
    return makeResult(idx + 1, 'Assign', `Computes right-hand expression and binds result to "${lhs}".`, lhs, explainLang);
  }
  if (/\.(append|push|add|heappush|heappop|popleft|pop|sort)\s*\(/.test(t)) {
    const fn = t.match(/\.(\w+)\s*\(/)[1];
    return makeResult(idx + 1, `Method .${fn}()`, `Mutates or queries the collection using .${fn}().`, '', explainLang);
  }

  return makeResult(idx + 1, 'Statement', `Evaluates "${t.slice(0, 72)}".`, t.slice(0, 72), explainLang);
}
