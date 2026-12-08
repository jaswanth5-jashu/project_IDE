// Client- & Node-compatible document text extractor for RAG (.txt, .md, .csv, .json, .pdf, .docx, .doc, .xlsx, .xls)

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(parseInt(d, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

async function inflateBytes(bytes, format = 'deflate-raw') {
  if (typeof DecompressionStream !== 'undefined') {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format));
    const buf = await new Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  }
  const mod = ['node', 'zlib'].join(':');
  const zlib = await import(/* @vite-ignore */ mod);
  if (format === 'deflate-raw') return new Uint8Array(zlib.inflateRawSync(bytes));
  return new Uint8Array(zlib.inflateSync(bytes));
}

function readU16(b, o) {
  return b[o] | (b[o + 1] << 8);
}

function readU32(b, o) {
  return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
}

// Parse ZIP central directory (handles flags bit-3 data descriptors cleanly)
async function extractZipTextEntries(bytes) {
  const entries = {};
  let eocdOff = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) {
      eocdOff = i;
      break;
    }
  }
  if (eocdOff < 0) return entries;

  const cdSize = readU32(bytes, eocdOff + 12);
  const cdOff = readU32(bytes, eocdOff + 16);
  const cdEnd = Math.min(bytes.length, cdOff + cdSize);
  const td = new TextDecoder('utf-8');
  let p = cdOff;

  while (p + 46 <= cdEnd) {
    if (readU32(bytes, p) !== 0x02014b50) break;
    const method = readU16(bytes, p + 10);
    const compSize = readU32(bytes, p + 20);
    const nameLen = readU16(bytes, p + 28);
    const extraLen = readU16(bytes, p + 30);
    const commentLen = readU16(bytes, p + 32);
    const lfhOff = readU32(bytes, p + 42);
    const name = td.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;

    if (!/\.(xml|rels|txt|csv)$/i.test(name)) continue;
    if (lfhOff + 30 > bytes.length || readU32(bytes, lfhOff) !== 0x04034b50) continue;

    const lfNameLen = readU16(bytes, lfhOff + 26);
    const lfExtraLen = readU16(bytes, lfhOff + 28);
    const dataStart = lfhOff + 30 + lfNameLen + lfExtraLen;
    const compSlice = bytes.subarray(dataStart, Math.min(bytes.length, dataStart + compSize));

    try {
      if (method === 0) {
        entries[name] = td.decode(compSlice);
      } else if (method === 8) {
        const plain = await inflateBytes(compSlice, 'deflate-raw');
        entries[name] = td.decode(plain);
      }
    } catch {
      // skip malformed zip entry
    }
  }
  return entries;
}

async function parseDocx(bytes) {
  const files = await extractZipTextEntries(bytes);
  const xml = files['word/document.xml'];
  if (!xml) return extractReadableStrings(bytes);
  const paras = [];
  for (const pChunk of xml.split(/<\/w:p>/i)) {
    const runs = [...pChunk.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/gi)].map((m) => decodeXmlEntities(m[1]));
    const line = runs.join('').trim();
    if (line) paras.push(line);
  }
  return paras.join('\n') || '(Empty Word document)';
}

function parseSharedStrings(xml) {
  if (!xml) return [];
  const out = [];
  for (const si of xml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/gi)) {
    const runs = [...si[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/gi)].map((m) => decodeXmlEntities(m[1]));
    out.push(runs.join(''));
  }
  return out;
}

function colRefToIdx(ref) {
  const letters = (String(ref || '').match(/^[A-Z]+/i) || ['A'])[0].toUpperCase();
  let n = 0;
  for (let i = 0; i < letters.length; i++) {
    n = n * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, n - 1);
}

async function parseXlsx(bytes) {
  const files = await extractZipTextEntries(bytes);
  const shared = parseSharedStrings(files['xl/sharedStrings.xml']);
  const sheetKeys = Object.keys(files)
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  if (!sheetKeys.length) {
    // Check SpreadsheetML XML fallback (.xls exported XML)
    const td = new TextDecoder('utf-8');
    const rawStr = td.decode(bytes);
    if (/<Row\b/i.test(rawStr)) {
      const rows = [...rawStr.matchAll(/<Row\b[^>]*>([\s\S]*?)<\/Row>/gi)].map((r) =>
        [...r[1].matchAll(/<Data\b[^>]*>([\s\S]*?)<\/Data>/gi)].map((d) => decodeXmlEntities(d[1])).join(' | ')
      );
      return rows.filter(Boolean).join('\n');
    }
    return extractReadableStrings(bytes);
  }

  const lines = [];
  sheetKeys.forEach((sk, si) => {
    const xml = files[sk];
    if (sheetKeys.length > 1) lines.push(`[Sheet ${si + 1}]`);
    for (const rowM of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/gi)) {
      const cells = [];
      for (const cM of rowM[1].matchAll(/<c\b([^>]*)(?:\/>|>([\s\S]*?)<\/c>)/gi)) {
        const attrs = cM[1] || '';
        const body = cM[2] || '';
        const refM = attrs.match(/\br\s*=\s*["']([^"']+)["']/i);
        const typeM = attrs.match(/\bt\s*=\s*["']([^"']+)["']/i);
        const colIdx = refM ? colRefToIdx(refM[1]) : cells.length;
        const cType = typeM ? typeM[1] : '';

        let val = '';
        if (cType === 'inlineStr') {
          val = [...body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/gi)].map((m) => decodeXmlEntities(m[1])).join('');
        } else {
          const vM = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/i);
          if (vM) {
            const rawV = decodeXmlEntities(vM[1]);
            val = cType === 's' ? (shared[parseInt(rawV, 10)] ?? rawV) : rawV;
          }
        }
        while (cells.length < colIdx) cells.push('');
        cells[colIdx] = String(val).trim();
      }
      if (cells.some(Boolean)) lines.push(cells.join(' | '));
    }
  });
  return lines.join('\n') || '(Empty Excel workbook)';
}

function unescapePdfString(s) {
  return String(s || '')
    .replace(/\\([\\()])/g, '$1')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
}

function extractPdfOperators(content) {
  const chunks = [];
  // Match literal parenthesized PDF text tokens before Tj or inside [...] TJ
  for (const m of content.matchAll(/\((?:\\.|[^\\()])*\)\s*(?:Tj|')/g)) {
    const inner = m[0].slice(1, m[0].lastIndexOf(')'));
    chunks.push(unescapePdfString(inner));
  }
  for (const arrM of content.matchAll(/\[([\s\S]*?)\]\s*TJ/g)) {
    const parts = [...arrM[1].matchAll(/\((?:\\.|[^\\()])*\)/g)].map((p) =>
      unescapePdfString(p[0].slice(1, -1))
    );
    if (parts.length) chunks.push(parts.join(''));
  }
  return chunks.join(' ').replace(/\s+/g, ' ').trim();
}

async function parsePdf(bytes) {
  const raw = new TextDecoder('latin1').decode(bytes);
  const extracted = [];

  // 1. Decompress FlateDecode / compressed PDF streams
  let idx = 0;
  while (idx < raw.length) {
    const stIdx = raw.indexOf('stream', idx);
    if (stIdx < 0) break;
    let dataStart = stIdx + 6;
    if (raw[dataStart] === '\r' && raw[dataStart + 1] === '\n') dataStart += 2;
    else if (raw[dataStart] === '\n' || raw[dataStart] === '\r') dataStart += 1;
    else {
      idx = stIdx + 6;
      continue;
    }
    const endIdx = raw.indexOf('endstream', dataStart);
    if (endIdx < 0) break;
    idx = endIdx + 9;

    const streamBytes = bytes.subarray(dataStart, endIdx);
    let textStream = '';
    try {
      const dec = await inflateBytes(streamBytes, 'deflate');
      textStream = new TextDecoder('latin1').decode(dec);
    } catch {
      try {
        const decRaw = await inflateBytes(streamBytes, 'deflate-raw');
        textStream = new TextDecoder('latin1').decode(decRaw);
      } catch {
        textStream = raw.slice(dataStart, endIdx);
      }
    }
    const txt = extractPdfOperators(textStream);
    if (txt) extracted.push(txt);
  }

  if (!extracted.length) {
    const direct = extractPdfOperators(raw);
    if (direct) extracted.push(direct);
  }

  return extracted.join('\n') || extractReadableStrings(bytes) || '(PDF has compressed images/fonts without plain text objects)';
}

function extractReadableStrings(bytes) {
  const ascii = new TextDecoder('latin1').decode(bytes);
  const matches = ascii.match(/[A-Za-z0-9][A-Za-z0-9 ,.;:!?'"()\-_/]{4,}/g) || [];
  return matches.slice(0, 200).join('\n') || '(Binary file uploaded)';
}

export async function parseUploadedDocument(fileName, arrayBuffer) {
  const bytes = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
  const ext = (String(fileName).split('.').pop() || 'txt').toLowerCase();
  const td = new TextDecoder('utf-8');
  let text = '';
  let kind = ext.toUpperCase();

  if (ext === 'pdf') {
    kind = 'PDF';
    text = await parsePdf(bytes);
  } else if (ext === 'xlsx') {
    kind = 'Excel';
    text = await parseXlsx(bytes);
  } else if (ext === 'xls') {
    kind = 'Excel';
    const raw = td.decode(bytes);
    text = /<Row\b/i.test(raw) ? await parseXlsx(bytes) : extractReadableStrings(bytes);
  } else if (ext === 'docx') {
    kind = 'Word';
    text = await parseDocx(bytes);
  } else if (ext === 'doc') {
    kind = 'Word';
    // Check if actually zipped docx or XML, otherwise extract printable strings
    text = bytes[0] === 0x50 && bytes[1] === 0x4b ? await parseDocx(bytes) : extractReadableStrings(bytes);
  } else if (ext === 'csv' || ext === 'tsv') {
    kind = ext.toUpperCase();
    const raw = td.decode(bytes);
    const sep = ext === 'tsv' ? '\t' : ',';
    text = raw
      .split(/\r?\n/)
      .filter((l) => l.trim())
      .map((l) => l.split(sep).map((c) => c.trim()).join(' | '))
      .join('\n');
  } else if (ext === 'json') {
    kind = 'JSON';
    const raw = td.decode(bytes);
    try {
      text = JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      text = raw;
    }
  } else {
    kind = ext === 'md' ? 'Markdown' : 'Text';
    text = td.decode(bytes);
  }

  const normalized = String(text || '').trim();
  const lineCount = normalized ? normalized.split(/\r?\n/).length : 0;
  return {
    name: fileName,
    ext,
    kind,
    text: normalized,
    chars: normalized.length,
    lines: lineCount,
  };
}

export function buildRagImportSnippet(fileName, existingCode = '') {
  const ext = (String(fileName).split('.').pop() || '').toLowerCase();
  const importLine = 'from tracelab_docs import load_doc';
  let loaderCall = `load_doc("${fileName}")`;
  if (ext === 'pdf') loaderCall = `PyPDFLoader("${fileName}").load()`;
  else if (ext === 'xlsx' || ext === 'xls') loaderCall = `load_excel("${fileName}")`;
  else if (ext === 'docx' || ext === 'doc') loaderCall = `DocxLoader("${fileName}").load()`;
  else if (ext === 'csv') loaderCall = `CSVLoader("${fileName}").load()`;

  const codeStr = String(existingCode || '');
  if (!codeStr.trim()) {
    return `${importLine}\nfrom langchain_text_splitters import RecursiveCharacterTextSplitter\n\ndocs = ${loaderCall}\nsplitter = RecursiveCharacterTextSplitter(chunk_size=300, chunk_overlap=40)\nchunks = splitter.split_documents(docs)\nprint("Chunks loaded:", len(chunks))`;
  }

  let next = codeStr;
  if (!/from\s+tracelab_docs\s+import/.test(next)) {
    next = `${importLine}\n` + next;
  }
  if (/\bdocs\s*=/.test(next)) {
    next = next.replace(/^.*\bdocs\s*=.*$/m, `docs = ${loaderCall}`);
  } else if (/split_documents\s*\(\s*docs\s*\)/.test(next)) {
    next = next.replace(/(splitter\s*=)/, `docs = ${loaderCall}\n$1`);
  } else {
    next = `${next}\ndocs = ${loaderCall}`;
  }
  return next;
}

export function splitAndRetrieveDocs(docsList, codeText) {
  const list = Array.isArray(docsList) ? docsList.filter((d) => d && d.text) : [];
  if (!list.length) return null;

  const src = String(codeText || '');
  // Pick files explicitly referenced by load_doc("...") / Loader("...") / read_excel("...") / open("...")
  const citedNames = [
    ...src.matchAll(/(?:load_doc|PyPDFLoader|DocxLoader|TextLoader|CSVLoader|load_excel|read_excel|open)\s*\(\s*["']([^"']+)["']/gi),
  ].map((m) => m[1].toLowerCase());

  const activeDocs = citedNames.length
    ? list.filter((d) => citedNames.some((cn) => d.name.toLowerCase() === cn || d.name.toLowerCase().includes(cn)))
    : list;
  const chosenDocs = activeDocs.length ? activeDocs : list;

  const chunkSzM = src.match(/chunk_size\s*=\s*(\d+)/);
  const overlapM = src.match(/chunk_overlap\s*=\s*(\d+)/);
  const kM = src.match(/["']k["']\s*:\s*(\d+)/);
  const chunkSize = Math.max(80, Math.min(2000, chunkSzM ? parseInt(chunkSzM[1], 10) : 300));
  const chunkOverlap = Math.max(0, Math.min(Math.floor(chunkSize / 2), overlapM ? parseInt(overlapM[1], 10) : 40));
  const topK = Math.max(1, Math.min(5, kM ? parseInt(kM[1], 10) : 2));

  const chunks = [];
  const step = Math.max(40, chunkSize - chunkOverlap);
  chosenDocs.forEach((doc) => {
    const t = doc.text;
    for (let pos = 0; pos < t.length && chunks.length < 120; pos += step) {
      chunks.push({
        source: doc.name,
        index: chunks.length + 1,
        text: t.slice(pos, pos + chunkSize).trim(),
      });
    }
  });

  const qM = src.match(/\.invoke\s*\(\s*["']([^"']+)["']/) || src.match(/["']question["']\s*:\s*["']([^"']+)["']/);
  const question = qM ? qM[1] : '';
  const qWords = question
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);

  const scored = chunks.map((ch) => {
    const low = ch.text.toLowerCase();
    const score = qWords.reduce((acc, w) => (low.includes(w) ? acc + 1 : acc), 0);
    return { ...ch, score };
  });
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  const topMatches = scored.slice(0, topK);

  return {
    docNames: chosenDocs.map((d) => d.name),
    totalChars: chosenDocs.reduce((a, d) => a + d.chars, 0),
    chunkSize,
    chunkOverlap,
    chunks,
    question,
    topMatches,
  };
}
