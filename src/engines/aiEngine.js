import { escHtml } from '../utils/highlight.js';
import { pyTrace } from './pythonTracer.js';
import { translatePhrase } from './translators.js';

const blank = (s) => !s.trim() || /^\s*(#|\/\/)/.test(s);
const ind = (s) => s.match(/^ */)[0].length;
const clip = (s, n) => s.replace(/\s+/g, ' ').trim().slice(0, n);

const RULES = [
  [
    /^(from|import)\s/,
    'Import tools',
    (t) =>
      'Brings in the libraries this program needs: ' +
      (t.match(/import\s+([\s\S]+)/)
        ? clip(t.replace(/\n/g, ' ').replace(/from\s+(\S+)\s+import/g, '$1:'), 160)
        : '') +
      '.',
    'unpacking your toolbox before starting work.',
    'Names used later would be undefined and the program would stop with an error.',
  ],
  [
    /(load_doc|load_excel|PyPDFLoader|DocxLoader|TextLoader|CSVLoader|read_excel)\s*\(/,
    'Load uploaded document',
    'Reads text/rows from your uploaded document (PDF, Excel, Word, CSV, or TXT) into RAG Document objects.',
    'opening your uploaded file so the RAG pipeline can chunk and search it.',
    'The pipeline would have no external file data to embed.',
  ],
  [
    /TextSplitter\s*\(/,
    'Create a text splitter',
    'A splitter decides how big each chunk is and how much neighbouring chunks overlap, so meaning is not lost at the cut.',
    'scissors set to cut index cards of a fixed size.',
    'Documents would stay too large to embed and retrieve precisely.',
  ],
  [
    /\.split_(documents|text)\(/,
    'Split documents into chunks',
    'Applies the splitter to your text and returns many small pieces.',
    'cutting a book into index cards.',
    'There would be no chunks to embed or search.',
  ],
  [
    /(FAISS|Chroma|Pinecone|Qdrant|Weaviate|InMemoryVectorStore|from_documents|from_texts)/,
    'Build the vector store',
    'Embeds every chunk and stores the vectors so the nearest ones can be found quickly.',
    'a library catalogue sorted by meaning, not by title.',
    'Every question would need a fresh scan of all text.',
  ],
  [
    /[^|]\s\|\s[^|]/,
    'Compose a chain with |',
    (t) =>
      'The | operator links stages so each output feeds the next: ' +
      clip(
        t
          .replace(/^[^=]*=\s*/, '')
          .split(/\s\|\s/)
          .map((x) => x.trim().replace(/\s+/g, ' '))
          .join('  →  '),
        170
      ) +
      '.',
    'a conveyor belt: each machine hands its result on.',
    'The stages would not be connected.',
  ],
  [
    /Embeddings?\s*\(/,
    'Create the embedding model',
    'An embedding model turns text into a list of numbers (a vector) so similarity can be measured.',
    'a translator from words into map coordinates.',
    'Text could not be compared by meaning.',
  ],
  [
    /as_retriever\s*\(/,
    'Turn the store into a retriever',
    'A retriever takes a question and returns the best matching chunks (k sets how many).',
    'a librarian who fetches the best few cards.',
    'The chain would have no way to fetch context.',
  ],
  [
    /(ChatPromptTemplate|PromptTemplate|SystemMessage|HumanMessage)/,
    'Define the prompt',
    'A template with {placeholders} filled in on every call, so one prompt serves many inputs.',
    'a fill-in-the-blanks form letter.',
    'You would build prompt strings by hand and risk mistakes.',
  ],
  [
    /(ChatOpenAI|ChatAnthropic|ChatGoogleGenerativeAI|ChatOllama|ChatGroq|AzureChatOpenAI|init_chat_model)\s*\(/,
    'Create the language model',
    'This object generates text from the prompt it receives.',
    'the expert who writes the reply.',
    'Nothing would generate the answer.',
  ],
  [
    /OutputParser\s*\(/,
    'Create an output parser',
    'Converts the model reply into the type your code needs (plain text, JSON, typed object).',
    'an editor who trims the reply to what you need.',
    'Your code would get wrapper objects instead of clean data.',
  ],
  [
    /class\s+\w+\(.*(TypedDict|BaseModel)/,
    'Define the shared state',
    (t) =>
      'The state is the data every node can read and update. Fields: ' +
      ([...t.matchAll(/^\s+(\w+)\s*:\s*([^\n#]+)/gm)].map((m) => m[1] + ' (' + clip(m[2], 24) + ')').join(', ') || 'see code') +
      '.' +
      (/Annotated/.test(t)
        ? ' A field wrapped in Annotated[..., reducer] is merged (for example appended) instead of overwritten.'
        : ''),
    'a shared whiteboard all workers write on.',
    'Nodes would have nowhere to pass data to each other.',
  ],
  [
    /StateGraph\s*\(/,
    'Create the graph',
    'Starts an empty graph whose nodes will share the state schema.',
    'drawing an empty flowchart.',
    'There would be no graph to add nodes to.',
  ],
  [
    /add_node\s*\(/,
    'Add nodes',
    'Each node is a function that receives the state and returns the fields to update.',
    'putting workers at stations.',
    'The graph would have no work to do.',
  ],
  [
    /add_conditional_edges\s*\(/,
    'Add a decision (conditional edge)',
    'A routing function inspects the state and picks which node runs next, enabling branching or loops.',
    'a fork in the road with a signpost.',
    'The flow could never branch or loop.',
  ],
  [
    /add_edge\s*\(|set_entry_point|set_finish_point/,
    'Connect nodes with edges',
    'Edges fix the order: after node A finishes, node B runs. START and END mark entry and exit.',
    'arrows between stations.',
    'Nodes would never be reached.',
  ],
  [
    /\.compile\s*\(/,
    'Compile the graph',
    'Validates the graph and produces a runnable app. Optional checkpointer saves state after each step.',
    'locking the flowchart and turning the machine on.',
    'You could not run the graph.',
  ],
  [
    /\.(invoke|ainvoke|stream|astream|batch)\s*\(/,
    'Run it',
    'Sends the input in; data flows through every stage and returns the final result.',
    'pressing the start button.',
    'Nothing would run: you would only have built the pipeline.',
  ],
  [/^def\s/, null],
  [/^function\s/, null],
  [/^class\s/, 'Define a class', 'A class bundles data and functions into a reusable blueprint.', 'a blueprint for building objects.', 'Code that instantiates this class would fail.'],
  [/^for\s/, 'Loop over items', 'Repeats the block once for every item.', 'doing the same chore for each item on a list.', 'The repeated work would run once or not at all.'],
  [/^while\s/, 'Loop while condition holds', 'Repeats the block until the condition becomes false.', 'keep stirring until the soup is ready.', 'The repetition would not happen.'],
  [/^(if|elif|else)\b/, 'Decide with a condition', 'Runs the block only when its condition is true.', 'a fork in the road.', 'The program could not choose between branches.'],
  [/^(try|except|finally|with)\b/, 'Handle errors or resources safely', 'Wraps risky work so errors are caught or resources are closed automatically.', 'wearing a safety harness.', 'Errors could crash the program or leak resources.'],
  [/^(?:print|console\.log)\s*\(/, 'Show output', 'Prints the value so you can inspect the result.', 'saying the answer out loud.', 'You would not see the output.'],
];

const KW = {
  chunk_size: ['the maximum size of each chunk, in characters', 'a 1200-character text becomes 3 chunks of up to 500'],
  chunk_overlap: ['how many characters neighbouring chunks share, so meaning is not cut in half', 'chunk 2 starts 50 characters before chunk 1 ended'],
  k: ['how many results to return', 'k=2 returns the 2 best-matching chunks'],
  temperature: ['how random the model is (0 = steady, higher = creative)', '0 gives almost the same answer every time'],
  model: ['which model to use', 'model="gpt-4o-mini" selects that model'],
  search_kwargs: ['extra options for the search', '{"k": 2} asks for 2 results'],
  checkpointer: ['where the graph saves its state after each step', 'MemorySaver() keeps it in memory'],
  thread_id: ['the conversation ID so state can be resumed', 'same thread_id continues the same run'],
};

const EXM = [
  [/TextSplitter\s*\(/, 'A 1200-character text becomes 3 chunks of up to 500 characters.'],
  [/split_(documents|text)\(/, '1 document of 1200 characters → 3 smaller chunks.'],
  [/(FAISS|Chroma|Pinecone|InMemoryVectorStore|from_documents|from_texts)/, '3 chunks are stored as 3 vectors; a search returns the nearest ones.'],
  [/Embeddings?\s*\(/, '"cat" → [0.12, -0.50, 0.03, …] (hundreds of numbers).'],
  [/as_retriever/, 'retriever.invoke("What is RAG?") → the 2 closest chunks.'],
  [/(ChatPromptTemplate|PromptTemplate)/, '{topic} is replaced by "recursion" before the model sees the prompt.'],
  [/(ChatOpenAI|ChatAnthropic|ChatGoogleGenerativeAI|ChatOllama|ChatGroq|init_chat_model)/, 'Prompt text in → a reply message out.'],
  [/OutputParser/, 'AIMessage(content="Hi!") → the plain text "Hi!".'],
  [/\.(invoke|ainvoke|stream|batch)\(/, 'chain.invoke("question") → the final answer.'],
  [/StateGraph\(/, 'StateGraph(State) → an empty graph that shares State.'],
  [/add_node/, 'add_node("calc", calc) → a station named "calc" that runs calc(state).'],
  [/add_conditional_edges/, 'The router returns "calc" → the graph jumps to the calc node.'],
  [/add_edge/, 'add_edge("calc", "review") → after calc finishes, review runs.'],
  [/\.compile\(/, 'app = graph.compile() → now app.invoke({...}) works.'],
];

const rng = (a) => {
  if (a.some(isNaN)) return null;
  const [s, e, st] = a.length === 1 ? [0, a[0], 1] : [a[0], a[1], a[2] || 1];
  const l = [];
  for (let i = s; st > 0 ? i < e : i > e; i += st) {
    l.push(i);
    if (l.length > 40) break;
  }
  return l.length > 6 ? [...l.slice(0, 5), '…'] : l;
};

const LN = [
  [/^from\s+(\S+)\s+import\s+(.+)/, (m) => [`Loads ${clip(m[2], 60)} from the module ${m[1]}.`, `Afterwards you can use ${clip(m[2].split(',')[0].trim(), 30)} directly.`]],
  [/^import\s+(\S+)(?:\s+as\s+(\w+))?/, (m) => [`Loads module ${m[1]}${m[2] ? ` aliased as ${m[2]}` : ''}.`, `Call ${m[2] || m[1]}.something(...).`]],
  [/^(?:def|function)\s+(\w+)\s*\(([^)]*)\)/, (m) => [`Defines function ${m[1]} taking ${m[2].trim() || 'no parameters'}.`, `Calling ${m[1]}(...) executes its body.`]],
  [/^return\b\s*(.*)/, (m) => [`Ends the function and sends ${m[1] ? clip(m[1], 50) : 'nothing'} back to caller.`, 'Caller receives result = f(...).']],
  [/^for\s+(\w+)\s+in\s+range\(([^)]*)\)/, (m) => { const l = rng(m[2].split(',').map((x) => +x.trim())); return [`Repeats the block, updating ${m[1]} each step.`, l ? `${m[1]} becomes ${l.join(', ')} in turn.` : `${m[1]} iterates over range(${m[2]}).`]; }],
  [/^for\s+(\w+)\s+in\s+(.+?):?$/, (m) => [`Repeats once per item of ${clip(m[2], 30)}; ${m[1]} holds the current item.`, `For [10, 20], ${m[1]} is 10 first, then 20.`]],
  [/^(if|elif)\s+(.+?):?$/, (m) => [`Checks whether ${clip(m[2], 50)} is true.`, 'If false, skips to the next branch.']],
  [/^else\s*:?/, () => ['Runs when none of the earlier conditions matched.', 'Means "otherwise".']],
  [/^while\s+(.+?):?$/, (m) => [`Repeats while ${clip(m[1], 40)} stays true.`, 'Something inside must change so the loop stops.']],
  [/^(?:print|console\.log)\s*\((.*)\)/, (m) => [`Outputs ${clip(m[1], 40)}.`, 'Displays the result in stdout/console.']],
  [/^([\w.\[\]"']+)\s*(\+|-|\*|\/\/|\/|%)=?\s*(.+)/, (m) => [`Updates ${m[1]} with ${clip(m[3], 30)}.`, `Assigns the computed value into ${m[1]}.`]],
  [/^([\w.]+)\.(append|add|push)\((.*)\)/, (m) => [`Adds ${clip(m[3], 30)} to ${m[1]}.`, '[1, 2].append(3) gives [1, 2, 3].']],
  [/^(?:(?:const|let|var)\s+)?([\w.\[\]"', ]+?)\s*=(?!=)\s*(.+)/, (m) => [`Computes ${clip(m[2], 50)} and stores it in ${m[1].trim()}.`, `${m[1].trim()} holds that value for later lines.`]],
];

function note(t, cont) {
  if (/^(#|\/\/)/.test(t)) return { w: 'A comment for humans. Ignored at runtime.', e: 'Nothing runs here.' };
  if (/^[)\]}]+[,:;]?$/.test(t)) return { w: 'Closes the block or bracket opened above.', e: 'Balances delimiters.' };
  const kws = [...t.matchAll(/(\w+)\s*=\s*("[^"]*"|'[^']*'|[^,)\s]+)/g)].filter((m) => KW[m[1]]);
  const kn = kws.length
    ? {
        w: 'Options: ' + kws.map((m) => `${m[1]}=${clip(m[2], 20)} is ${KW[m[1]][0]}`).join('; ') + '.',
        e: KW[kws[0][1]][1] + '.',
      }
    : null;
  const api = RULES.find((r) => typeof r[2] === 'string' && !/^\^/.test(r[0].source) && r[0].test(t));
  const ex = EXM.find((x) => x[0].test(t));
  let r = null;
  if (api && ex) r = { w: api[2].split(/(?<=\.)\s/)[0], e: ex[1] };
  if (!r && !cont) {
    for (const [re, f] of LN) {
      const m = t.match(re);
      if (m) {
        const [w, e] = f(m);
        r = { w, e };
        break;
      }
    }
  }
  if (!r && /^\|\s*(.+)/.test(t)) {
    r = { w: `Pipes previous result into ${clip(t.slice(1), 30)}.`, e: 'Left stage output feeds right stage input.' };
  }
  if (!r && api) r = { w: api[2].split(/(?<=\.)\s/)[0], e: 'In this line: ' + clip(t, 70) };
  if (!r) r = kn || { w: 'Continues the statement above: ' + clip(t, 60) + '.', e: 'Part of one multi-line expression.' };
  else if (kn && r !== kn) {
    r.w += ' ' + kn.w;
    r.e += ' ' + kn.e;
  }
  return r;
}

function notes(L, st, en) {
  const o = [];
  let d = 0;
  const upd = (s) => {
    for (const c of s.replace(/(["'])(?:\\.|(?!\1).)*\1/g, '')) {
      if ('([{'.includes(c)) d++;
      else if (')]}'.includes(c)) d--;
    }
  };
  for (let j = st; j <= en; j++) {
    const t = L[j].trim();
    const cont = d > 0;
    upd(L[j]);
    if (t) o.push({ n: j + 1, ...note(t, cont) });
  }
  return o;
}

function stepOf(t, st, en) {
  const head = t.trim();
  let r = RULES.find((x) => x[0].test(head));
  if (!r) r = RULES.find((x) => x[1] && !/^\^/.test(x[0].source) && x[0].test(t));
  let title;
  let why;
  let ana;
  let rm;
  const m = head.match(/^(?:def|function)\s+(\w+)\s*\(([^)]*)\)/);
  if (m) {
    const rets = [...t.matchAll(/\breturn\s+(.+)/g)].map((x) => clip(x[1], 50));
    title = `Define function ${m[1]}()`;
    why =
      `Defines ${m[1]}(${clip(m[2], 40)}). It runs only when called. ` +
      (rets.length ? `Returns: ${rets.slice(0, 2).join(' or ')}.` : 'Returns nothing.') +
      (/\bstate\b|\bs\b/.test(m[2]) && /return\s*\{/.test(t)
        ? ' Acts as a graph node receiving state and returning field updates.'
        : '');
    ana = 'a recipe card that is followed only when requested.';
    rm = 'Calls to this function would fail.';
  } else if (r) {
    title = typeof r[1] === 'string' && r[1] ? r[1] : 'Statement';
    why = typeof r[2] === 'function' ? r[2](t) : r[2];
    ana = r[3];
    rm = r[4];
  } else {
    const a = head.match(/^(?:(?:const|let|var)\s+)?([\w.,\[\]"' ]+?)\s*=(?!=)/);
    title = a ? `Create ${a[1].trim()}` : 'Run statement';
    why = a ? `Evaluates the right-hand side and stores the result in ${a[1].trim()}.` : 'Executes this statement.';
    ana = 'putting a value into a labelled box.';
    rm = 'Later lines using this value would break.';
  }
  const as = head.match(/^(?:(?:const|let|var)\s+)?([\w.,\[\]"' ]+?)\s*=(?!=)([\s\S]*)$/);
  const rhs = as ? as[2] : head;
  const arg = (rhs.match(/\(([\s\S]*)\)/) || [])[1];
  return {
    t: title,
    l: [st, en],
    i: escHtml(/^(from|import)\s/.test(head) ? clip(head.replace(/\n/g, ' '), 150) : arg ? clip(arg, 150) : clip(rhs, 150)),
    o: as ? `variable <b>${escHtml(as[1].trim())}</b>` : /^(def|function)\s/.test(head) ? 'callable function' : 'result',
    w: why,
    a: ana,
    x: rm,
  };
}

export function localSteps(code, explainLang = 'en', ragContext = null) {
  const L = String(code || '').replace(/\t/g, '    ').split('\n');
  const out = [];
  let i = 0;
  while (i < L.length) {
    if (blank(L[i])) { i++; continue; }
    const st = i;
    const base = ind(L[i]);
    const hdr = /(:\s*(#.*)?|\{\s*(\/\/.*)?)$/.test(L[i].trim());
    let d = 0;
    const upd = (s) => {
      for (const c of s.replace(/(["'])(?:\\.|(?!\1).)*\1/g, '')) {
        if ('([{'.includes(c)) d++;
        else if (')]}'.includes(c)) d--;
      }
    };
    upd(L[i]);
    i++;
    while (i < L.length) {
      const l = L[i];
      if (d > 0) { upd(l); i++; continue; }
      if (!blank(l) && ind(l) > base) { upd(l); i++; continue; }
      if (blank(l) && hdr) {
        let j = i;
        while (j < L.length && blank(L[j])) j++;
        if (j < L.length && ind(L[j]) > base) { i = j; continue; }
      }
      break;
    }
    let en = i - 1;
    while (en > st && blank(L[en])) en--;
    const t = L.slice(st, en + 1).join('\n');
    const s = stepOf(t, st + 1, en + 1);
    if (ragContext && ragContext.chunks && ragContext.chunks.length) {
      if (/Load uploaded document/i.test(s.t)) {
        s.i = escHtml(ragContext.docNames.join(', '));
        s.o = `${ragContext.totalChars} chars loaded`;
        s.w += ` Loaded from pinned file(s): ${ragContext.docNames.join(', ')} (${ragContext.totalChars} chars).`;
      } else if (/Split documents/i.test(s.t)) {
        s.o = `${ragContext.chunks.length} real chunk(s) (size ${ragContext.chunkSize})`;
        s.w += ` Created ${ragContext.chunks.length} chunks from ${ragContext.docNames.join(', ')}.`;
      } else if (/vector store/i.test(s.t)) {
        s.o = `${ragContext.chunks.length} vectors indexed`;
      } else if (/Invoke|retriever|question/i.test(s.t) && ragContext.topMatches && ragContext.topMatches.length) {
        s.o = escHtml(`Top match: "${clip(ragContext.topMatches[0].text, 90)}…"`);
        s.w += ` Matched top chunk from ${ragContext.topMatches[0].source} (chunk #${ragContext.topMatches[0].index}).`;
      }
    }
    s.d = notes(L, st, en).map((item) => ({
      ...item,
      w: translatePhrase(item.w, explainLang),
      e: item.e ? translatePhrase(item.e, explainLang) : '',
    }));
    s.t = translatePhrase(s.t, explainLang);
    s.w = translatePhrase(s.w, explainLang);
    s.a = translatePhrase(s.a, explainLang);
    s.x = translatePhrase(s.x, explainLang);
    const p = out[out.length - 1];
    if (p && p.t === translatePhrase('Import tools', explainLang) && s.t === p.t) {
      p.l[1] = s.l[1];
      p.i += ' ; ' + s.i;
      p.d = p.d.concat(s.d);
    } else out.push(s);
  }
  return out;
}

export function parseAiCheckResponse(txt, n) {
  const cleaned = String(txt || '')
    .replace(/```(?:json)?\s*/gi, '')
    .replace(/```/g, '')
    .trim();
  const safeParse = (fragment) => {
    try {
      return JSON.parse(fragment);
    } catch {
      return JSON.parse(fragment.replace(/,\s*([}\]])/g, '$1'));
    }
  };
  let verdict = '';
  let output = '';
  const oa = cleaned.indexOf('{');
  const ob = cleaned.lastIndexOf('}');
  const aa = cleaned.indexOf('[');
  if (oa >= 0 && ob > oa && (aa < 0 || oa < aa)) {
    try {
      const obj = safeParse(cleaned.slice(oa, ob + 1));
      if (obj && typeof obj === 'object' && Array.isArray(obj.steps)) {
        verdict = String(obj.verdict || obj.review || '').trim();
        output = String(obj.output || obj.stdout || '').trim();
        const steps = aiSteps(JSON.stringify(obj.steps), n);
        return { steps, verdict, output };
      }
    } catch {
      // fall through to standard aiSteps parser
    }
  }
  const steps = aiSteps(txt, n);
  const lastOut = steps.length ? String(steps[steps.length - 1].o || '').replace(/<[^>]+>/g, '') : '';
  return { steps, verdict, output: lastOut };
}

export function aiSteps(txt, n) {
  const cleaned = String(txt || '')
    .replace(/```(?:json)?\s*/gi, '')
    .replace(/```/g, '')
    .trim();
  const safeParse = (fragment) => {
    try {
      return JSON.parse(fragment);
    } catch {
      const noTrailing = fragment.replace(/,\s*([}\]])/g, '$1');
      return JSON.parse(noTrailing);
    }
  };
  const a = cleaned.indexOf('[');
  const b = cleaned.lastIndexOf(']');
  let arr;
  if (a >= 0 && b > a) {
    try {
      arr = safeParse(cleaned.slice(a, b + 1));
    } catch {
      throw Error('Malformed JSON frame in AI response (could not parse array).');
    }
  } else {
    const oa = cleaned.indexOf('{');
    const ob = cleaned.lastIndexOf('}');
    if (oa >= 0 && ob > oa) {
      try {
        const single = safeParse(cleaned.slice(oa, ob + 1));
        arr = Array.isArray(single.steps) ? single.steps : [single];
      } catch {
        throw Error('Malformed JSON frame in AI response.');
      }
    } else {
      throw Error('Malformed or incomplete JSON frame in AI response.');
    }
  }
  if (!Array.isArray(arr) || !arr.length) throw Error('The AI reply contained no step frames.');
  const maxLines = Math.max(1, n || 1);
  const cl = (v) => Math.max(1, Math.min(maxLines, parseInt(v, 10) || 1));
  return arr
    .filter((s) => s && typeof s === 'object')
    .slice(0, 16)
    .map((s) => {
      const rawL = Array.isArray(s.lines) ? s.lines : Array.isArray(s.l) ? s.l : null;
      const l = rawL ? [cl(rawL[0]), cl(rawL[1] ?? rawL[0])] : [1, 1];
      if (l[1] < l[0]) l.reverse();
      const rawDetails = Array.isArray(s.details) ? s.details : Array.isArray(s.d) ? s.d : [];
      return {
        t: String(s.title || s.t || 'Step').slice(0, 70),
        l,
        i: escHtml(String(s.in ?? s.i ?? '—').slice(0, 300)),
        o: escHtml(String(s.out ?? s.o ?? '—').slice(0, 300)),
        w: String(s.why || s.w || s.explanation || 'Step executed.').slice(0, 500),
        a: String(s.analogy || s.a || '').slice(0, 200),
        x: String(s.removed || s.x || '').slice(0, 300),
        d: rawDetails
          .filter((y) => y && typeof y === 'object')
          .slice(0, 14)
          .map((y) => ({
            n: cl(y.line ?? y.n),
            w: String(y.what ?? y.w ?? '').slice(0, 220),
            e: String(y.example ?? y.e ?? '').slice(0, 220),
          })),
      };
    });
}

export const LVM = {
  gemini: [
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-2.5-pro',
    'gemini-2.0-flash',
    'gemini-2.0-flash-lite',
    'gemini-1.5-pro',
    'gemini-1.5-flash',
    'gemini-1.5-flash-8b',
  ],
  openrouter: [
    'google/gemini-2.5-flash',
    'google/gemini-2.5-pro',
    'openai/gpt-4o-mini',
    'openai/gpt-4.1-mini',
    'anthropic/claude-3.5-sonnet',
    'meta-llama/llama-3.3-70b-instruct:free',
    'deepseek/deepseek-chat-v3-0324:free',
    'qwen/qwen-2.5-72b-instruct',
  ],
};

export const LVM_EMBED = {
  gemini: [
    'gemini-embedding-001',
    'embedding-001',
  ],
  openrouter: [
    'openai/text-embedding-3-small',
    'openai/text-embedding-3-large',
    'google/gemini-embedding-001',
    'cohere/embed-english-v3.0',
    'qwen/qwen3-embedding-8b',
  ],
};

let _ck = null;
let _ct = null;
let _iv = null;

export async function keyKeep(k) {
  keyWipe();
  _ck = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  _iv = crypto.getRandomValues(new Uint8Array(12));
  _ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: _iv }, _ck, new TextEncoder().encode(k));
}

export const keyHas = () => !!_ct;
export const keyWipe = () => { _ck = _ct = _iv = null; };

export function getKeyCipherPreview() {
  if (!_ct || !_iv) return null;
  const hex = (buf, max = 8) =>
    Array.from(new Uint8Array(buf).slice(0, max))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  return {
    alg: 'AES-GCM 256-bit',
    ivHex: hex(_iv, 6),
    ctHex: hex(_ct, 10),
  };
}

export async function verifyApiKey(prov, model) {
  if (!keyHas()) throw { kind: 'nokey', msg: 'Save an API key first.' };
  const reply = await callAI(prov, model, 'Reply with exactly: OK');
  return String(reply || '').trim().slice(0, 40);
}

export async function fetchProviderModels(prov) {
  if (!keyHas()) throw { kind: 'nokey', msg: 'Save an API key first to query live models.' };
  const key = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: _iv }, _ck, _ct));
  if (prov === 'gemini') {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', {
      headers: { 'x-goog-api-key': key },
    });
    const j = await res.json();
    if (!res.ok) throw { kind: 'http', status: res.status, msg: (j.error && j.error.message) || res.statusText };
    const models = Array.isArray(j.models) ? j.models : [];
    const strip = (n) => String(n || '').replace(/^models\//, '');
    const chatModels = models
      .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => strip(m.name));
    const embedModels = models
      .filter((m) => (m.supportedGenerationMethods || []).includes('embedContent'))
      .map((m) => strip(m.name));
    return {
      chatModels: chatModels.length ? chatModels : LVM.gemini,
      embedModels: embedModels.length ? embedModels : LVM_EMBED.gemini,
    };
  }
  const [rChat, rEmb] = await Promise.all([
    fetch('https://openrouter.ai/api/v1/models', { headers: { Authorization: 'Bearer ' + key } }),
    fetch('https://openrouter.ai/api/v1/embeddings/models', { headers: { Authorization: 'Bearer ' + key } }),
  ]);
  const jChat = await rChat.json().catch(() => ({}));
  const jEmb = await rEmb.json().catch(() => ({}));
  const chatModels = Array.isArray(jChat.data) ? jChat.data.slice(0, 60).map((m) => m.id) : LVM.openrouter;
  const embedModels = Array.isArray(jEmb.data) ? jEmb.data.slice(0, 40).map((m) => m.id) : LVM_EMBED.openrouter;
  return { chatModels, embedModels };
}

export async function checkEmbeddingModel(prov, embedModel, sampleText = 'RAG semantic search test chunk') {
  if (!keyHas()) throw { kind: 'nokey', msg: 'Save an API key first.' };
  const key = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: _iv }, _ck, _ct));
  let url;
  let opt;
  if (prov === 'gemini') {
    const cleanModel = String(embedModel || LVM_EMBED.gemini[0]).replace(/^models\//, '');
    url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModel)}:embedContent`;
    opt = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ content: { parts: [{ text: sampleText }] } }),
    };
  } else {
    url = 'https://openrouter.ai/api/v1/embeddings';
    opt = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({ model: embedModel || LVM_EMBED.openrouter[0], input: sampleText, encoding_format: 'float' }),
    };
  }
  const res = await fetch(url, opt);
  const raw = await res.text();
  let j = null;
  try { j = JSON.parse(raw); } catch {}
  if (!res.ok) {
    throw { kind: 'http', status: res.status, msg: (j && j.error && j.error.message) || raw.slice(0, 300) };
  }
  const vec =
    prov === 'gemini'
      ? (j && j.embedding && j.embedding.values) || []
      : (j && j.data && j.data[0] && j.data[0].embedding) || [];
  if (!Array.isArray(vec) || !vec.length) {
    throw { kind: 'empty', msg: 'No embedding vector returned by provider.' };
  }
  return {
    model: embedModel,
    dimensions: vec.length,
    sample: vec.slice(0, 5).map((n) => Number(n.toFixed(5))),
  };
}

export async function callAI(prov, model, prompt) {
  const key = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: _iv }, _ck, _ct));
  const hide = (s) => String(s).split(key).join('[key hidden]');
  let url;
  let opt;
  if (prov === 'gemini') {
    url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    opt = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    };
  } else {
    url = 'https://openrouter.ai/api/v1/chat/completions';
    opt = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }] }),
    };
  }
  let r;
  let tmo;
  const lim = new Promise((_, rej) => {
    tmo = setTimeout(() => rej({ kind: 'timeout', msg: 'No response within 45 seconds.' }), 45000);
  });
  try {
    r = await Promise.race([fetch(url, opt), lim]);
  } catch (e) {
    throw e && e.kind ? e : { kind: 'network', msg: hide((e && e.message) || e) };
  } finally {
    clearTimeout(tmo);
  }
  const raw = await r.text();
  let j = null;
  try { j = JSON.parse(raw); } catch {}
  const em = j && j.error ? j.error.message || JSON.stringify(j.error) : raw;
  if (!r.ok) {
    throw {
      kind: 'http',
      status: r.status,
      msg: hide(em).slice(0, 400),
      retry: r.headers && r.headers.get ? r.headers.get('retry-after') : null,
    };
  }
  const t =
    prov === 'gemini'
      ? ((j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [])
          .map((p) => p.text || '')
          .join('')
      : j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
  if (!t) {
    if (j && j.error) throw { kind: 'http', status: j.error.code || 500, msg: hide(em).slice(0, 400) };
    throw {
      kind: 'empty',
      msg:
        j && j.promptFeedback && j.promptFeedback.blockReason
          ? 'Blocked by provider safety filter: ' + j.promptFeedback.blockReason
          : 'The response contained no text.',
    };
  }
  return t;
}

export function explainErr(e, prov) {
  const o = prov === 'gemini' ? 'OpenRouter' : 'Gemini';
  const st = e.status;
  const m = e.msg || '';
  let t;
  let tips = [];
  if (e.kind === 'network') {
    t = 'Could not reach the provider';
    tips = ['Possible causes: offline, ad-blocker, or CORS network restriction.'];
  } else if (e.kind === 'timeout') {
    t = 'Timed out after 45 seconds';
    tips = ['The server is slow or busy. Retry or pick a lighter model.'];
  } else if (e.kind === 'empty') {
    t = 'The model returned no text';
    tips = [m, 'Try another model or rephrase.'];
  } else if (st === 429) {
    t = 'Rate limit or quota reached';
    tips = ['Wait' + (e.retry ? ` ${e.retry}s` : ' a minute') + ' and retry.', 'Switch model or provider (' + o + ').'];
  } else if (st === 401 || st === 403 || (st === 400 && /api key|credential/i.test(m))) {
    t = 'API key rejected';
    tips = ['Verify that the pasted key matches ' + prov + ' and is active.'];
  } else if (st === 402) {
    t = 'Not enough credits';
    tips = ['Pick a :free model or top up credits.'];
  } else if (st === 404) {
    t = 'Model not found';
    tips = ['Select another model name from the dropdown.'];
  } else if (st === 408 || st >= 500) {
    t = `Server busy (${st})`;
    tips = ['Provider outage; retry in a moment.'];
  } else {
    t = `Request failed (${st || e.kind})`;
    tips = ['See provider response below.'];
  }
  return { t, tips, raw: m, st };
}

export {
  argsPy,
  badge,
  nz,
  pickQuestionSet,
  pr,
  PRACTICE_LANGUAGES,
  PRACTICE_TOPICS,
  RUNL,
  runAiTests,
  runJsTests,
  runPyTests,
  stub,
  TPL,
} from './practiceBank.js';
