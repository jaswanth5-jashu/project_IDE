export const TRACE_SAMPLES = {
  'Replace value in place': `x = 10\ny = 5\nx = x + y\nx = x * 2\nprint(x)`,
  'Loop & sum': `total = 0\nfor i in range(1, 5):\n    total = total + i\n    if total > 5:\n        print('big', total)\nprint(total)`,
  'Functions & recursion': `def fact(n):\n    if n <= 1:\n        return 1\n    return n * fact(n - 1)\n\nr = fact(4)\nprint(r)`,
  'Lists (mutation)': `nums = [3, 1, 2]\nnums[0] = nums[0] + 10\nnums.append(7)\nn = len(nums)\nprint(nums)`,
  'Bubble sort (DSA)': `a = [5, 2, 9, 1]\nn = len(a)\nfor i in range(n):\n    for j in range(n - 1 - i):\n        if a[j] > a[j + 1]:\n            a[j], a[j + 1] = a[j + 1], a[j]\nprint(a)`,
  'Binary search (DSA)': `a = [1, 3, 5, 7, 9]\nlo = 0\nhi = 4\nfound = -1\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    if a[mid] == 7:\n        found = mid\n        break\n    elif a[mid] < 7:\n        lo = mid + 1\n    else:\n        hi = mid - 1\nprint(found)`,
  'Memoized Fibonacci (DP)': `from functools import lru_cache\n\n@lru_cache(None)\ndef fib(n):\n    if n <= 1:\n        return n\n    return fib(n - 1) + fib(n - 2)\n\nprint(fib(6))`,
  'Dijkstra shortest path (Heap)': `import heapq\ng = {'A': [('B', 4), ('C', 2)], 'B': [('D', 5), ('E', 1)], 'C': [('E', 3)], 'D': [], 'E': []}\nd = {'A': 0}\npq = [(0, 'A')]\nwhile pq:\n    du, u = heapq.heappop(pq)\n    if du > d.get(u, 999):\n        continue\n    for v, w in g[u]:\n        if du + w < d.get(v, 999):\n            d[v] = du + w\n            heapq.heappush(pq, (d[v], v))\nprint(d)`,
  '2D DP: LCS matrix': `x = "ABCBD"\ny = "BDCAB"\nd = [[0 for _ in range(len(y) + 1)] for _ in range(len(x) + 1)]\nfor i in range(1, len(x) + 1):\n    for j in range(1, len(y) + 1):\n        if x[i - 1] == y[j - 1]:\n            d[i][j] = d[i - 1][j - 1] + 1\n        else:\n            d[i][j] = max(d[i - 1][j], d[i][j - 1])\nprint(d[-1][-1])`,
};

export const JS_SAMPLES = {
  'Bubble sort (JS)': `let a = [5, 2, 9, 1];
for (let i = 0; i < a.length; i++) {
  for (let j = 0; j < a.length - 1 - i; j++) {
    if (a[j] > a[j + 1]) {
      let t = a[j];
      a[j] = a[j + 1];
      a[j + 1] = t;
    }
  }
}
console.log(a);`,
  'Binary search (JS)': `const arr = [2, 5, 8, 12, 16, 23];
const target = 12;
let lo = 0, hi = arr.length - 1, ans = -1;
while (lo <= hi) {
  let mid = Math.floor((lo + hi) / 2);
  if (arr[mid] === target) {
    ans = mid;
    break;
  } else if (arr[mid] < target) {
    lo = mid + 1;
  } else {
    hi = mid - 1;
  }
}
console.log(ans);`,
  'Kadane max subarray (JS)': `const nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4];
let cur = nums[0];
let best = nums[0];
for (let i = 1; i < nums.length; i++) {
  cur = Math.max(nums[i], cur + nums[i]);
  best = Math.max(best, cur);
}
console.log(best);`,
};

const isoDaysAgo = (days) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
};

export const SQL_SETUP = `CREATE TABLE departments (department_id INTEGER PRIMARY KEY, department_name TEXT, budget INTEGER);
INSERT INTO departments VALUES (1,'Engineering',500000),(2,'Sales',200000),(3,'HR',90000),(4,'Legal',120000);
CREATE TABLE employees (employee_id INTEGER PRIMARY KEY, employee_name TEXT, department_id INTEGER, salary INTEGER, city TEXT, manager_id INTEGER, status TEXT);
INSERT INTO employees VALUES (1,'Asha',1,95000,'Hyderabad',NULL,'Active'),(2,'Ravi',1,82000,'Guntur',1,'Active'),(3,'Meena',2,61000,'Vijayawada',1,'Active'),(4,'Kiran',2,58000,'Hyderabad',3,'Active'),(5,'Divya',3,52000,'Guntur',1,'On Leave'),(6,'Sai',1,105000,'Vijayawada',1,'Active'),(7,'Latha',NULL,47000,'Hyderabad',5,'Active'),(8,'Arjun',2,61000,'Guntur',3,'Active');
CREATE TABLE projects (project_id INTEGER PRIMARY KEY, title TEXT, department_id INTEGER, employee_id INTEGER, cost REAL, status TEXT, completed_date TEXT);
INSERT INTO projects VALUES (1,'Website',1,6,12000.5,'Completed','${isoDaysAgo(35)}'),(2,'API Gateway',1,6,18500,'Completed','${isoDaysAgo(90)}'),(3,'CRM',2,3,8000,'Completed','${isoDaysAgo(45)}'),(4,'Sales Portal',2,3,6500,'Completed','${isoDaysAgo(110)}'),(5,'Hiring Drive',3,5,3000.75,'Completed','${isoDaysAgo(240)}'),(6,'Mobile App',1,1,25000,'In Progress',NULL),(7,'Audit',NULL,7,1500,'Completed','${isoDaysAgo(20)}');`;

export const SQL_EXAMPLES = [
  ['Filter & sort', `SELECT employee_name, salary\nFROM employees\nWHERE salary > 60000\nORDER BY salary DESC;`],
  ['CTE + Window + Interval (High Task)', `WITH EmployeeStats AS (\n    SELECT\n        e.employee_id,\n        e.employee_name,\n        e.department_id,\n        d.department_name,\n        e.salary,\n        COUNT(DISTINCT p.project_id) AS completed_projects,\n        AVG(e.salary) OVER (\n            PARTITION BY e.department_id\n        ) AS department_avg_salary,\n        DENSE_RANK() OVER (\n            PARTITION BY e.department_id\n            ORDER BY e.salary DESC\n        ) AS salary_rank\n    FROM employees e\n    INNER JOIN departments d\n        ON e.department_id = d.department_id\n    LEFT JOIN projects p\n        ON e.employee_id = p.employee_id\n        AND p.status = 'Completed'\n        AND p.completed_date >= CURRENT_DATE - INTERVAL 6 MONTH\n    WHERE e.status = 'Active'\n    GROUP BY\n        e.employee_id,\n        e.employee_name,\n        e.department_id,\n        d.department_name,\n        e.salary\n)\nSELECT\n    employee_id,\n    employee_name,\n    department_name,\n    salary,\n    completed_projects,\n    ROUND(department_avg_salary, 2) AS department_avg_salary,\n    salary_rank,\n    CASE\n        WHEN salary >= department_avg_salary * 2 THEN 'Top Performer'\n        WHEN salary > department_avg_salary THEN 'High Performer'\n        ELSE 'Average Performer'\n    END AS performance_category\nFROM EmployeeStats\nWHERE salary_rank = 1\n    AND salary > department_avg_salary\n    AND completed_projects >= 2\nORDER BY salary DESC;`],
  ['Group & HAVING', `SELECT department_id, COUNT(*) AS people, AVG(salary) AS avg_salary\nFROM employees\nGROUP BY department_id\nHAVING COUNT(*) > 1\nORDER BY people DESC;`],
  ['Inner JOIN', `SELECT e.employee_name, d.department_name\nFROM employees e\nJOIN departments d ON e.department_id = d.department_id;`],
  ['LEFT JOIN (NULLs)', `SELECT e.employee_name, d.department_name\nFROM employees e\nLEFT JOIN departments d ON e.department_id = d.department_id;`],
  ['Join + aggregate', `SELECT d.department_name, SUM(e.salary) AS total\nFROM departments d\nJOIN employees e ON e.department_id = d.department_id\nGROUP BY d.department_name\nORDER BY total DESC;`],
  ['Subquery', `SELECT employee_name, salary\nFROM employees\nWHERE salary > (SELECT AVG(salary) FROM employees)\nORDER BY salary;`],
  ['Correlated subquery', `SELECT employee_name, salary\nFROM employees e\nWHERE salary > (SELECT AVG(salary) FROM employees x\n                WHERE x.department_id = e.department_id);`],
  ['Window: LAG', `SELECT\n    employee_name,\n    department_id,\n    salary,\n    LAG(salary) OVER (\n        PARTITION BY department_id\n        ORDER BY salary DESC\n    ) AS previous_salary,\n    salary - LAG(salary) OVER (\n        PARTITION BY department_id\n        ORDER BY salary DESC\n    ) AS salary_difference\nFROM Employees;`],
  ['Window: ROW_NUMBER / RANK', `SELECT employee_name, department_id, salary,\n  ROW_NUMBER() OVER (PARTITION BY department_id ORDER BY salary DESC) AS rn,\n  RANK() OVER (ORDER BY salary DESC) AS overall_rank\nFROM employees\nWHERE department_id IS NOT NULL;`],
  ['Window: running total', `SELECT employee_name, salary,\n  SUM(salary) OVER (ORDER BY employee_id) AS running_total\nFROM employees;`],
  ['CTE (WITH)', `WITH dept_totals AS (\n  SELECT department_id, SUM(salary) AS total\n  FROM employees GROUP BY department_id\n)\nSELECT d.department_name, t.total\nFROM dept_totals t\nJOIN departments d ON d.department_id = t.department_id\nORDER BY t.total DESC;`],
  ['UNION', `SELECT city AS place FROM employees\nUNION\nSELECT department_name FROM departments\nORDER BY place;`],
  ['CASE / LIKE / IN', `SELECT employee_name,\n  CASE WHEN salary >= 90000 THEN 'high'\n       WHEN salary >= 60000 THEN 'mid'\n       ELSE 'low' END AS band\nFROM employees\nWHERE city IN ('Guntur','Hyderabad') AND employee_name LIKE '%a%';`],
  ['UPDATE then SELECT', `UPDATE employees SET salary = salary + 1000 WHERE department_id = 2;\nSELECT employee_name, salary FROM employees ORDER BY employee_id;`],
  ['CREATE & INSERT', `CREATE TABLE pets (id INTEGER PRIMARY KEY, name TEXT, age INTEGER);\nINSERT INTO pets VALUES (1,'Bruno',3),(2,'Mitti',5);\nSELECT * FROM pets WHERE age > 3;`],
];

export const FE_PRESETS = {
  counter: {
    name: 'Interactive Counter (HTML + JS + React Slot)',
    mode: 'connected',
    html: `<main class="card">\n  <h1>Interactive Counter</h1>\n  <p id="status" class="hint">Click below to update the DOM.</p>\n  <div class="row">\n    <button id="dec">−1</button>\n    <strong id="val">0</strong>\n    <button id="inc">+1</button>\n  </div>\n</main>\n<div id="root"></div>`,
    css: `body {\n  font-family: system-ui, sans-serif;\n  padding: 20px;\n  background: #f5f7fb;\n  color: #161822;\n}\n.card {\n  background: #ffffff;\n  border: 1px solid #d9deea;\n  border-radius: 14px;\n  padding: 18px;\n  max-width: 340px;\n  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.06);\n}\n.row {\n  display: flex;\n  gap: 12px;\n  align-items: center;\n  margin-top: 12px;\n}\nbutton {\n  padding: 8px 14px;\n  border-radius: 8px;\n  border: 1px solid #4a7a00;\n  background: #c6ff3d;\n  font-weight: 700;\n  cursor: pointer;\n}\n.hint { color: #5b6275; font-size: 13px; margin-top: 8px; }`,
    js: `let count = 0;\nconst val = document.getElementById('val');\nconst status = document.getElementById('status');\n\nfunction update(delta) {\n  count += delta;\n  val.textContent = count;\n  status.textContent = 'Updated to ' + count;\n  console.log('counter changed:', count);\n}\n\ndocument.getElementById('inc').addEventListener('click', () => update(1));\ndocument.getElementById('dec').addEventListener('click', () => update(-1));`,
    jsx: `function App() {\n  const [note, setNote] = React.useState('React badge ready alongside HTML/JS');\n  return (\n    <p className="hint">\n      <b>React Slot:</b> {note}\n    </p>\n  );\n}`,
  },
  kanban: {
    name: 'Responsive Task Filter (Connected)',
    mode: 'connected',
    html: `<section class="wrap">\n  <header class="top">\n    <h2>Sprint Tasks</h2>\n    <input id="q" placeholder="Filter tasks..." />\n  </header>\n  <ul id="list"></ul>\n  <div id="root"></div>\n</section>`,
    css: `body { font-family: system-ui, sans-serif; padding: 16px; background: #0f1117; color: #eef1f7; }\n.wrap { max-width: 440px; }\n.top { display: flex; justify-content: space-between; align-items: center; gap: 10px; }\ninput { background: #1b1e29; color: #fff; border: 1px solid #32384c; border-radius: 8px; padding: 6px 10px; }\nul { list-style: none; padding: 0; display: grid; gap: 8px; margin-top: 12px; }\nli { background: #191c26; border: 1px solid #2b3145; border-radius: 10px; padding: 10px 12px; display: flex; justify-content: space-between; }\n.done { border-color: #4a7a00; opacity: 0.7; text-decoration: line-through; }`,
    js: `const tasks = [\n  { title: 'Parse HTML into DOM', done: true },\n  { title: 'Apply CSSOM rules', done: false },\n  { title: 'Bind event handlers', done: false }\n];\nconst list = document.getElementById('list');\nconst q = document.getElementById('q');\n\nfunction render() {\n  const term = q.value.toLowerCase();\n  list.innerHTML = '';\n  tasks.filter(t => t.title.toLowerCase().includes(term)).forEach((t) => {\n    const li = document.createElement('li');\n    li.className = t.done ? 'done' : '';\n    li.textContent = t.title;\n    li.onclick = () => { t.done = !t.done; console.log('toggled', t.title); render(); };\n    list.appendChild(li);\n  });\n}\nq.addEventListener('input', render);\nrender();`,
    jsx: `function App() {\n  return <p style={{ color: '#9aa4bd', fontSize: 12 }}>Rendered inside React + HTML/CSS/JS Studio</p>;\n}`,
  },
  reactCounter: {
    name: 'Connected HTML + CSS + JS + React',
    mode: 'connected',
    html: `<header class="hero-bar">\n  <span class="hero-tag">Connected Studio</span>\n  <strong id="banner-msg">HTML Banner Ready</strong>\n</header>\n<div id="root"></div>`,
    css: `body { font-family: system-ui, sans-serif; padding: 16px; background: #f8fafc; color: #0f172a; margin: 0; }\n.hero-bar { max-width: 440px; display: flex; justify-content: space-between; align-items: center; background: #0f172a; color: #c6ff3d; padding: 10px 14px; border-radius: 10px; margin-bottom: 12px; font-size: 13px; }\n.hero-tag { background: #1e293b; color: #38bdf8; padding: 2px 8px; border-radius: 99px; font-size: 11px; }\n.board { max-width: 440px; background: #fff; border: 1px solid #cbd5e1; border-radius: 14px; padding: 16px; }\n.bar { display: flex; gap: 8px; margin: 10px 0; }\ninput { flex: 1; padding: 7px 10px; border: 1px solid #94a3b8; border-radius: 8px; }\nbutton { padding: 7px 12px; border-radius: 8px; border: 0; background: #0f172a; color: #c6ff3d; font-weight: 700; cursor: pointer; }\n.item { display: flex; justify-content: space-between; padding: 8px 10px; margin-top: 6px; border-radius: 8px; background: #f1f5f9; }`,
    js: `window.AppBridge = {\n  formatStamp(count) {\n    const msg = document.getElementById('banner-msg');\n    if (msg) msg.textContent = count + ' task(s) synced via app.js';\n    return 'Synced #' + count;\n  }\n};\nconsole.log('app.js helper ready -> connected to HTML & React');`,
    jsx: `function App() {\n  const [items, setItems] = React.useState(['Parse HTML', 'Apply CSS', 'Run React']);\n  const [text, setText] = React.useState('');\n\n  const addItem = () => {\n    if (!text.trim()) return;\n    const next = [...items, text.trim()];\n    setItems(next);\n    setText('');\n    if (window.AppBridge) console.log(window.AppBridge.formatStamp(next.length));\n  };\n\n  return (\n    <div className="board">\n      <h2>React Task Board ({items.length})</h2>\n      <div className="bar">\n        <input\n          value={text}\n          onChange={(e) => setText(e.target.value)}\n          placeholder="New stage..."\n        />\n        <button onClick={addItem}>Add</button>\n      </div>\n      {items.map((item, idx) => (\n        <div className="item" key={idx}>\n          <span>{idx + 1}. {item}</span>\n          <button onClick={() => setItems(items.filter((_, i) => i !== idx))}>\n            ×\n          </button>\n        </div>\n      ))}\n    </div>\n  );\n}`,
  },
};

export const AI_EXAMPLES = {
  rag: `from langchain_text_splitters import RecursiveCharacterTextSplitter\nfrom langchain_community.vectorstores import FAISS\nfrom langchain_openai import OpenAIEmbeddings, ChatOpenAI\nfrom langchain_core.prompts import ChatPromptTemplate\nfrom langchain_core.output_parsers import StrOutputParser\n\nsplitter = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=50)\nchunks = splitter.split_documents(docs)\nstore = FAISS.from_documents(chunks, OpenAIEmbeddings())\nretriever = store.as_retriever(search_kwargs={"k": 2})\n\nprompt = ChatPromptTemplate.from_template(\n    "Answer using only the context.\\n\\nContext:\\n{context}\\n\\nQuestion: {question}")\nchain = ({"context": retriever, "question": lambda q: q}\n         | prompt | ChatOpenAI() | StrOutputParser())\nprint(chain.invoke("How are similar chunks found quickly?"))`,
  lc: `from langchain_core.prompts import ChatPromptTemplate\nfrom langchain_core.output_parsers import StrOutputParser\nfrom langchain_openai import ChatOpenAI\n\nprompt = ChatPromptTemplate.from_messages([\n    ("system", "You are a helpful teacher."),\n    ("human", "Explain {topic} to a {audience} in one sentence."),\n])\nchain = prompt | ChatOpenAI() | StrOutputParser()\nprint(chain.invoke({"topic": "recursion", "audience": "beginner"}))`,
  lg: `from typing import TypedDict, Annotated\nfrom operator import add\nfrom langgraph.graph import StateGraph, START, END\nfrom langgraph.checkpoint.memory import MemorySaver\n\nclass State(TypedDict):\n    question: str\n    route: str\n    answer: str\n    approved: bool\n    log: Annotated[list, add]\n\ndef router(s):\n    has_math = any(c.isdigit() for c in s["question"])\n    return {"route": "calc" if has_math else "search", "log": ["router"]}\ndef calc(s):   return {"answer": "84", "log": ["calc"]}\ndef search(s): return {"answer": "found text", "log": ["search"]}\ndef review(s): return {"approved": bool(s["answer"]), "log": ["review"]}\n\ng = StateGraph(State)\nfor name, fn in [("router", router), ("calc", calc), ("search", search), ("review", review)]:\n    g.add_node(name, fn)\ng.add_edge(START, "router")\ng.add_conditional_edges("router", lambda s: s["route"], {"calc": "calc", "search": "search"})\ng.add_edge("calc", "review")\ng.add_edge("search", "review")\ng.add_conditional_edges("review", lambda s: END if s["approved"] else "router")\napp = g.compile(checkpointer=MemorySaver())\napp.invoke({"question": "12 * (3 + 4)", "log": []}, {"configurable": {"thread_id": "1"}})`,
  llm: `import numpy as np\n\ndef softmax(x):\n    e = np.exp(x - x.max(-1, keepdims=True))\n    return e / e.sum(-1, keepdims=True)\n\ndef attention(Q, K, V):\n    d = Q.shape[-1]\n    scores = Q @ K.T / np.sqrt(d)                 # how much each token matches each other token\n    mask = np.triu(np.ones_like(scores), 1) * -1e9  # causal: cannot look at future tokens\n    weights = softmax(scores + mask)\n    return weights @ V                            # blend the value vectors by those weights`,
};

export const TRACE_EX_TEMPLATE = (lang) => {
  const p = {
    Python: 'print(x)',
    JavaScript: 'console.log(x);',
    TypeScript: 'console.log(x);',
    Java: 'System.out.println(x);',
    'C++': 'cout << x << endl;',
    'C#': 'Console.WriteLine(x);',
    C: 'printf("%d\\n", x);',
    Go: 'fmt.Println(x)',
    Kotlin: 'println(x)',
    Swift: 'print(x)',
    Rust: 'println!("{}", x);',
    Ruby: 'puts x',
    PHP: 'echo $x;',
  }[lang];
  const d = {
    Python: 'x = 10\ny = 5\nx = x + y\n',
    JavaScript: 'let x = 10;\nlet y = 5;\nx = x + y;\n',
    TypeScript: 'let x: number = 10;\nlet y: number = 5;\nx = x + y;\n',
    Java: 'int x = 10;\nint y = 5;\nx = x + y;\n',
    'C++': 'int x = 10;\nint y = 5;\nx = x + y;\n',
    'C#': 'int x = 10;\nint y = 5;\nx = x + y;\n',
    C: 'int x = 10;\nint y = 5;\nx = x + y;\n',
    Go: 'x := 10\ny := 5\nx = x + y\n',
    Kotlin: 'var x = 10\nvar y = 5\nx = x + y\n',
    Swift: 'var x = 10\nvar y = 5\nx = x + y\n',
    Rust: 'let mut x = 10;\nlet y = 5;\nx = x + y;\n',
    Ruby: 'x = 10\ny = 5\nx = x + y\n',
    PHP: '$x = 10;\n$y = 5;\n$x = $x + $y;\n',
  }[lang];
  return (d || '') + (p || '');
};

export const TRACE_STARTER = (lang = 'Python') => {
  if (lang === 'Python' || lang === 'Ruby') return '# Write any code language or DSA here\n';
  return `// Write any code language (${lang}) or DSA here\n`;
};

export const SQL_STARTER = '-- Write or paste SQL query here\n';

export const FE_STARTER_CODE = {
  html: '<!-- Write index.html code here -->\n',
  css: '/* Write styles.css rules here */\n',
  js: '// Write app.js JavaScript code here\n',
  jsx: '// Write React App.jsx code here\n',
};

export const AI_STARTER = '# Write Python AI, RAG, LangChain, LangGraph codes here\n';
