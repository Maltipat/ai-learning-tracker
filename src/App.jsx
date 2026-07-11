import { useState, useEffect, useMemo, useRef } from "react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from "recharts";
import {
  Brain, Sigma, Code2, LineChart as LineChartIcon, Layers, MessageSquare, Eye,
  Sparkles, Database, Bot, Boxes, Rocket, FolderKanban, FileText, CalendarDays,
  CalendarRange, CalendarCheck, BookOpen, GraduationCap, Award, Search,
  ChevronDown, ChevronRight, Star, Bookmark, Plus, Trash2, Pencil, Flame,
  Trophy, RotateCcw, Youtube, Newspaper, Github, Globe, FileDown, LayoutGrid,
} from "lucide-react";

/* ============================== STORAGE (Claude artifact host, else localStorage) ============================== */
const hasHostStorage =
  typeof window !== "undefined" && window.storage && typeof window.storage.get === "function";

const storage = hasHostStorage
  ? window.storage
  : {
      async get(key) {
        const raw = typeof localStorage !== "undefined" ? localStorage.getItem(`alt:${key}`) : null;
        if (raw === null || raw === undefined) throw new Error("key not found");
        return { key, value: raw, shared: false };
      },
      async set(key, value) {
        if (typeof localStorage !== "undefined") localStorage.setItem(`alt:${key}`, value);
        return { key, value, shared: false };
      },
      async delete(key) {
        if (typeof localStorage !== "undefined") localStorage.removeItem(`alt:${key}`);
        return { key, deleted: true, shared: false };
      },
      async list(prefix = "") {
        if (typeof localStorage === "undefined") return { keys: [], shared: false };
        const keys = Object.keys(localStorage)
          .filter((k) => k.startsWith(`alt:${prefix}`))
          .map((k) => k.replace("alt:", ""));
        return { keys, shared: false };
      },
    };

/* ============================== THEME ============================== */
const C = {
  bg: "#0A0E17", surface: "#121826", surface2: "#171F31", hair: "#26314A",
  text: "#E7ECF6", muted: "#8C97B4", faint: "#5B6584",
  amber: "#F5A623", teal: "#2DD4BF", rose: "#FB7185", violet: "#A78BFA",
  sky: "#38BDF8", lime: "#A3E635",
};
const PALETTE = [C.amber, C.teal, C.rose, C.violet, C.sky, C.lime];
const FONT_DISPLAY = "'Space Grotesk', sans-serif";
const FONT_MONO = "'JetBrains Mono', monospace";

function FontLoader() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Inter:wght@400;500;600&display=swap');
      * { box-sizing: border-box; }
      ::-webkit-scrollbar { width: 8px; height: 8px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: ${C.hair}; border-radius: 8px; }
      .alt-root input, .alt-root select, .alt-root textarea { font-family: 'Inter', sans-serif; }
      .alt-root input:focus, .alt-root select:focus, .alt-root textarea:focus {
        outline: none; border-color: ${C.amber} !important;
      }
      .alt-scroll::-webkit-scrollbar { width: 6px; }
      @keyframes altFade { from { opacity: 0; transform: translateY(4px);} to { opacity: 1; transform: translateY(0);} }
      .alt-fade { animation: altFade .25s ease; }
    `}</style>
  );
}

/* ============================== DATA MODEL ============================== */
const DIFF = ["Beginner", "Intermediate", "Advanced"];
const PRI = ["Low", "Medium", "High"];
const IMP = ["Nice to know", "Important", "Core"];
const EST = { Beginner: 2, Intermediate: 4, Advanced: 8 };
const STATUSES = [
  { id: "not-started", label: "Not Started", color: C.faint },
  { id: "learning", label: "Learning", color: C.sky },
  { id: "completed", label: "Completed", color: C.teal },
  { id: "revised", label: "Revised", color: C.amber },
];
const statusColor = (id) => (STATUSES.find((s) => s.id === id) || STATUSES[0]).color;
const statusLabel = (id) => (STATUSES.find((s) => s.id === id) || STATUSES[0]).label;

const CATEGORY_DEFS = [
  { id: "foundations", name: "AI Foundations", code: "FND", icon: Brain, topics: [
    "What is AI", "History of AI", "Types of AI", "Narrow AI", "AGI", "ASI",
    "AI Applications", "AI Ethics", "AI Terminology", "AI Mathematics Overview",
  ]},
  { id: "mathematics", name: "Mathematics for AI", code: "MATH", icon: Sigma, topics: [
    "Vectors", "Matrices", "Determinants", "Eigenvalues", "Eigenvectors",
    "Probability Basics", "Descriptive Statistics", "Inferential Statistics",
    "Bayes Theorem", "Random Variables", "Probability Distributions",
    "Derivatives Fundamentals", "Gradient", "Partial Derivatives", "Optimization",
    "Convex Functions", "Loss Functions", "Chain Rule",
  ]},
  { id: "python", name: "Python for AI", code: "PY", icon: Code2, topics: [
    "Variables & Data Types", "Functions", "Classes", "OOP Principles",
    "Generators", "Decorators", "Async Programming", "NumPy", "Pandas",
    "Matplotlib", "Seaborn", "SciPy",
  ]},
  { id: "ml", name: "Machine Learning", code: "ML", icon: LineChartIcon, topics: [
    "Supervised Learning", "Unsupervised Learning", "Reinforcement Learning",
    "Linear Regression", "Logistic Regression", "Classification", "Clustering",
    "Decision Trees", "Random Forest", "SVM", "Naive Bayes", "KNN", "XGBoost",
    "LightGBM", "Feature Engineering", "Feature Selection",
    "Model Evaluation Metrics", "Cross Validation", "Hyperparameter Tuning",
  ]},
  { id: "dl", name: "Deep Learning", code: "DL", icon: Layers, topics: [
    "Neural Network Basics", "Perceptron", "Backpropagation", "TensorFlow",
    "PyTorch", "CNN", "RNN", "LSTM", "GRU", "GAN", "Transformers",
    "Attention Mechanism", "Vision Transformers",
  ]},
  { id: "nlp", name: "NLP", code: "NLP", icon: MessageSquare, topics: [
    "Text Preprocessing", "Word Embeddings", "Tokenization", "Word2Vec",
    "FastText", "BERT", "RoBERTa", "GPT Architecture", "Prompt Engineering",
    "RAG for NLP", "Vector Databases", "LangChain", "LlamaIndex",
  ]},
  { id: "cv", name: "Computer Vision", code: "CV", icon: Eye, topics: [
    "Image Processing Basics", "OpenCV", "CNN for Vision", "YOLO",
    "Object Detection", "Image Segmentation", "OCR", "Face Recognition",
  ]},
  { id: "genai", name: "Generative AI", code: "GEN", icon: Sparkles, topics: [
    "LLM Fundamentals", "Prompt Engineering", "Fine-Tuning", "LoRA", "QLoRA",
    "AI Agents Basics", "MCP (Model Context Protocol)", "AI Workflows",
    "OpenAI APIs", "Anthropic APIs", "Gemini APIs", "Groq APIs", "Ollama",
    "LM Studio", "Generative Model Evaluation",
  ]},
  { id: "rag", name: "RAG", code: "RAG", icon: Database, topics: [
    "RAG Architecture", "Embeddings for Retrieval", "Chunking Strategies",
    "Retrieval Techniques", "Hybrid Search", "Vector DB Fundamentals",
    "Pinecone", "Weaviate", "Qdrant", "FAISS", "Milvus",
    "PostgreSQL pgvector", "RAG Evaluation",
  ]},
  { id: "agents", name: "AI Agents", code: "AGT", icon: Bot, topics: [
    "CrewAI", "LangGraph", "AutoGen", "OpenAI Agents SDK", "Agent Memory",
    "Agent Planning", "Tool Calling", "MCP for Agents",
  ]},
  { id: "mlops", name: "MLOps", code: "OPS", icon: Boxes, topics: [
    "Docker", "Kubernetes", "MLflow", "DVC", "Airflow", "CI/CD for ML",
    "Model Deployment Basics", "Model Monitoring",
  ]},
  { id: "deployment", name: "AI Deployment", code: "DEP", icon: Rocket, topics: [
    "FastAPI", "Flask", "Spring Boot for AI", "Docker for Deployment",
    "AWS Deployment", "Azure Deployment", "GCP Deployment", "Vercel",
    "Render", "Railway",
  ]},
].map((c, ci) => ({ ...c, color: PALETTE[ci % PALETTE.length] }));

function buildTopics(catId, names) {
  return names.map((name, i) => {
    const bucket = i < names.length * 0.4 ? 0 : i < names.length * 0.75 ? 1 : 2;
    const difficulty = DIFF[bucket];
    return {
      id: `${catId}-${i}`, name, status: "not-started", difficulty,
      priority: PRI[i % 3], importance: IMP[i % 3], estHours: EST[difficulty],
      actHours: 0, completionPct: 0, rating: 0, revisionCount: 0,
      bookmarked: false, tags: "", notes: "",
      links: { video: "", article: "", pdf: "", github: "", website: "" },
    };
  });
}
function seedTopics() {
  const data = {};
  CATEGORY_DEFS.forEach((c) => { data[c.id] = buildTopics(c.id, c.topics); });
  return data;
}

/* ============================== CRUD SCHEMAS ============================== */
const SCHEMAS = {
  projects: { icon: FolderKanban, name: "Projects", titleKey: "idea", badgeKey: "status",
    subtitle: "Idea → shipped. Track every build, from weekend hack to portfolio centerpiece.",
    fields: [
      { key: "idea", label: "Project Idea / Title", type: "text", required: true },
      { key: "difficulty", label: "Difficulty", type: "select", options: DIFF },
      { key: "techStack", label: "Tech Stack", type: "text", placeholder: "e.g. FastAPI, LangChain, pgvector" },
      { key: "github", label: "GitHub Link", type: "url" },
      { key: "demo", label: "Demo Link", type: "url" },
      { key: "status", label: "Status", type: "select", options: ["Idea", "In Progress", "Completed", "Archived"] },
      { key: "notes", label: "Notes", type: "textarea" },
    ]},
  papers: { icon: FileText, name: "Research Papers", titleKey: "name", badgeKey: "year",
    subtitle: "The papers behind the hype — summarized in your own words.",
    fields: [
      { key: "name", label: "Paper Name", type: "text", required: true },
      { key: "author", label: "Author(s)", type: "text" },
      { key: "year", label: "Year", type: "number" },
      { key: "summary", label: "Summary", type: "textarea" },
      { key: "implementation", label: "Implementation Notes", type: "textarea" },
      { key: "github", label: "GitHub Link", type: "url" },
      { key: "notes", label: "Personal Notes", type: "textarea" },
    ]},
  daily: { icon: CalendarDays, name: "Daily Learning Log", titleKey: "date", badgeKey: "hoursStudied",
    subtitle: "One entry a day keeps the streak alive.",
    fields: [
      { key: "date", label: "Date", type: "date", required: true },
      { key: "hoursStudied", label: "Hours Studied", type: "number" },
      { key: "conceptsLearned", label: "Concepts Learned", type: "textarea" },
      { key: "problemsFaced", label: "Problems Faced", type: "textarea" },
      { key: "resourcesUsed", label: "Resources Used", type: "textarea" },
      { key: "tomorrowGoals", label: "Tomorrow's Goals", type: "textarea" },
    ]},
  weekly: { icon: CalendarRange, name: "Weekly Review", titleKey: "weekOf", badgeKey: null,
    subtitle: "Zoom out once a week — what's actually working?",
    fields: [
      { key: "weekOf", label: "Week Of", type: "date", required: true },
      { key: "wins", label: "Wins", type: "textarea" },
      { key: "mistakes", label: "Mistakes", type: "textarea" },
      { key: "weakAreas", label: "Weak Areas", type: "textarea" },
      { key: "nextWeekGoals", label: "Next Week Goals", type: "textarea" },
    ]},
  monthly: { icon: CalendarCheck, name: "Monthly Review", titleKey: "month", badgeKey: "hours",
    subtitle: "The big-picture checkpoint.",
    fields: [
      { key: "month", label: "Month", type: "text", placeholder: "e.g. July 2026", required: true },
      { key: "hours", label: "Total Hours", type: "number" },
      { key: "projects", label: "Projects Shipped", type: "textarea" },
      { key: "books", label: "Books Finished", type: "textarea" },
      { key: "courses", label: "Courses Finished", type: "textarea" },
      { key: "progressNotes", label: "Progress Notes", type: "textarea" },
    ]},
  books: { icon: BookOpen, name: "Books", titleKey: "title", badgeKey: "status",
    subtitle: "AI, ML, DL, LLM & research reading list.",
    fields: [
      { key: "title", label: "Title", type: "text", required: true },
      { key: "author", label: "Author", type: "text" },
      { key: "category", label: "Category", type: "select", options: ["AI", "ML", "DL", "LLM", "Research"] },
      { key: "status", label: "Status", type: "select", options: ["Want to Read", "Reading", "Completed"] },
      { key: "rating", label: "Rating (1-5)", type: "number" },
      { key: "notes", label: "Notes", type: "textarea" },
    ]},
  courses: { icon: GraduationCap, name: "Courses", titleKey: "name", badgeKey: "status",
    subtitle: "Coursera, Udemy, DeepLearning.AI and beyond.",
    fields: [
      { key: "name", label: "Course Name", type: "text", required: true },
      { key: "platform", label: "Platform", type: "select", options: ["Coursera", "Udemy", "DeepLearning.AI", "FastAI", "MIT", "Stanford", "Google", "Microsoft", "Other"] },
      { key: "status", label: "Status", type: "select", options: ["Not Started", "In Progress", "Completed"] },
      { key: "progress", label: "Progress %", type: "number" },
      { key: "certificateLink", label: "Certificate Link", type: "url" },
      { key: "notes", label: "Notes", type: "textarea" },
    ]},
  certifications: { icon: Award, name: "Certifications", titleKey: "name", badgeKey: "status",
    subtitle: "Proof of the work, on paper.",
    fields: [
      { key: "name", label: "Certification Name", type: "text", required: true },
      { key: "provider", label: "Provider", type: "select", options: ["AWS", "Azure", "Google", "IBM", "NVIDIA", "DeepLearning.AI", "Other"] },
      { key: "status", label: "Status", type: "select", options: ["Planned", "In Progress", "Earned"] },
      { key: "dateEarned", label: "Date Earned", type: "date" },
      { key: "credentialLink", label: "Credential Link", type: "url" },
      { key: "notes", label: "Notes", type: "textarea" },
    ]},
};

/* ============================== SMALL UI ATOMS ============================== */
const inputBase = {
  width: "100%", background: C.surface2, border: `1px solid ${C.hair}`, borderRadius: 8,
  color: C.text, padding: "8px 10px", fontSize: 13, marginTop: 4,
};

function Badge({ children, color = C.faint, subtle }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10.5,
      fontWeight: 600, letterSpacing: 0.3, padding: "3px 8px", borderRadius: 999,
      color: subtle ? color : "#0A0E17", background: subtle ? `${color}22` : color,
      border: subtle ? `1px solid ${color}55` : "none", whiteSpace: "nowrap",
    }}>{children}</span>
  );
}

function ProgressBar({ pct, color = C.amber, height = 6 }) {
  return (
    <div style={{ width: "100%", height, background: C.hair, borderRadius: 999, overflow: "hidden" }}>
      <div style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: "100%", background: color, transition: "width .3s ease" }} />
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="alt-fade" style={{
      background: C.surface, border: `1px solid ${C.hair}`, borderRadius: 14, padding: "14px 16px",
      flex: "1 1 140px", minWidth: 140,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <div style={{ width: 26, height: 26, borderRadius: 8, background: `${color}22`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon size={14} color={color} />
        </div>
        <span style={{ fontSize: 11, color: C.muted, letterSpacing: 0.3 }}>{label}</span>
      </div>
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 24, fontWeight: 700, color: C.text }}>{value}</div>
    </div>
  );
}

function Stars({ value, onChange, size = 13 }) {
  return (
    <div style={{ display: "flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} fill={n <= value ? C.amber : "none"} color={n <= value ? C.amber : C.faint}
          style={{ cursor: onChange ? "pointer" : "default" }}
          onClick={() => onChange && onChange(n === value ? 0 : n)} />
      ))}
    </div>
  );
}

/* ============================== ORBIT DIAGRAM (signature) ============================== */
function OrbitDiagram({ categories, catPct, overallPct, onSelect }) {
  const size = 420, cx = size / 2, cy = size / 2, innerR = 52, outerR = 178;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: 420, display: "block", margin: "0 auto" }}>
      {[92, 134, 178].map((r) => (
        <circle key={r} cx={cx} cy={cy} r={r} fill="none" stroke={C.hair} strokeWidth="1" strokeDasharray="2 7" opacity="0.6" />
      ))}
      <circle cx={cx} cy={cy} r={innerR + 10} fill={C.amber} opacity="0.08" />
      <circle cx={cx} cy={cy} r={innerR} fill={C.surface} stroke={C.amber} strokeWidth="1.5" />
      <text x={cx} y={cy - 3} textAnchor="middle" fontSize="21" fontWeight="700" fill={C.text} fontFamily={FONT_DISPLAY}>{overallPct}%</text>
      <text x={cx} y={cy + 15} textAnchor="middle" fontSize="8.5" fill={C.muted} letterSpacing="1.5" fontFamily={FONT_MONO}>MASTERY</text>
      {categories.map((c, i) => {
        const pct = catPct[c.id] || 0;
        const angle = (i / categories.length) * 2 * Math.PI - Math.PI / 2;
        const r = innerR + (1 - pct / 100) * (outerR - innerR);
        const x = cx + r * Math.cos(angle);
        const y = cy + r * Math.sin(angle);
        const nodeR = 7 + Math.min(c.topics.length, 20) / 20 * 7;
        return (
          <g key={c.id} onClick={() => onSelect(c.id)} style={{ cursor: "pointer" }}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke={c.color} strokeWidth="1" opacity="0.2" />
            <circle cx={x} cy={y} r={nodeR} fill={c.color} opacity="0.88">
              <title>{c.name} — {pct}% complete</title>
            </circle>
            <text x={x} y={y + nodeR + 10} textAnchor="middle" fontSize="8" fill={C.muted} fontFamily={FONT_MONO}>{c.code}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ============================== TOPIC ROW / EDITOR ============================== */
function LinkChip({ href, label, Icon }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer" style={{
      display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, color: C.sky,
      background: `${C.sky}15`, border: `1px solid ${C.sky}33`, borderRadius: 999, padding: "3px 8px", textDecoration: "none",
    }}><Icon size={11} />{label}</a>
  );
}

function TopicRow({ topic, categoryColor, onUpdate, onDelete, defaultOpen }) {
  const [open, setOpen] = useState(!!defaultOpen);
  const set = (patch) => onUpdate({ ...topic, ...patch });
  const setLink = (k, v) => onUpdate({ ...topic, links: { ...topic.links, [k]: v } });

  return (
    <div className="alt-fade" style={{ background: C.surface, border: `1px solid ${C.hair}`, borderRadius: 12, marginBottom: 8, overflow: "hidden" }}>
      <div onClick={() => setOpen(!open)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", cursor: "pointer" }}>
        {open ? <ChevronDown size={15} color={C.muted} /> : <ChevronRight size={15} color={C.muted} />}
        <span style={{ width: 8, height: 8, borderRadius: 999, background: statusColor(topic.status), flexShrink: 0 }} />
        <span style={{ flex: 1, fontSize: 13.5, color: C.text, fontWeight: 500 }}>{topic.name}</span>
        <Bookmark size={14} fill={topic.bookmarked ? C.amber : "none"} color={topic.bookmarked ? C.amber : C.faint}
          onClick={(e) => { e.stopPropagation(); set({ bookmarked: !topic.bookmarked }); }} style={{ cursor: "pointer", flexShrink: 0 }} />
        <span style={{ fontSize: 11, color: C.muted, minWidth: 34, textAlign: "right" }}>{topic.completionPct}%</span>
        <div style={{ width: 60 }}><ProgressBar pct={topic.completionPct} color={categoryColor} /></div>
      </div>

      {open && (
        <div style={{ padding: "4px 14px 16px", borderTop: `1px solid ${C.hair}` }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginTop: 10 }}>
            <label>
              <div style={{ fontSize: 10.5, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4 }}>Status</div>
              <select style={inputBase} value={topic.status} onChange={(e) => {
                const status = e.target.value;
                const auto = status === "not-started" ? 0 : status === "completed" || status === "revised" ? 100 : Math.max(topic.completionPct, 40);
                set({ status, completionPct: auto });
              }}>
                {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
            <label>
              <div style={{ fontSize: 10.5, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4 }}>Difficulty</div>
              <select style={inputBase} value={topic.difficulty} onChange={(e) => set({ difficulty: e.target.value })}>
                {DIFF.map((d) => <option key={d}>{d}</option>)}
              </select>
            </label>
            <label>
              <div style={{ fontSize: 10.5, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4 }}>Priority</div>
              <select style={inputBase} value={topic.priority} onChange={(e) => set({ priority: e.target.value })}>
                {PRI.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
            <label>
              <div style={{ fontSize: 10.5, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4 }}>Importance</div>
              <select style={inputBase} value={topic.importance} onChange={(e) => set({ importance: e.target.value })}>
                {IMP.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
            <label>
              <div style={{ fontSize: 10.5, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4 }}>Est. Hours</div>
              <input type="number" min="0" style={inputBase} value={topic.estHours} onChange={(e) => set({ estHours: Number(e.target.value) })} />
            </label>
            <label>
              <div style={{ fontSize: 10.5, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4 }}>Actual Hours</div>
              <input type="number" min="0" style={inputBase} value={topic.actHours} onChange={(e) => set({ actHours: Number(e.target.value) })} />
            </label>
          </div>

          <div style={{ marginTop: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4 }}>
              <span>Completion</span><span>{topic.completionPct}%</span>
            </div>
            <input type="range" min="0" max="100" value={topic.completionPct} onChange={(e) => set({ completionPct: Number(e.target.value) })}
              style={{ width: "100%", accentColor: categoryColor, marginTop: 4 }} />
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12, flexWrap: "wrap", gap: 10 }}>
            <div>
              <div style={{ fontSize: 10.5, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 4 }}>Rating</div>
              <Stars value={topic.rating} onChange={(v) => set({ rating: v })} />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 10.5, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4 }}>Revisions: {topic.revisionCount}</span>
              <button onClick={() => set({ revisionCount: topic.revisionCount + 1, status: "revised", completionPct: 100 })} style={{
                display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: C.amber, background: `${C.amber}18`,
                border: `1px solid ${C.amber}44`, borderRadius: 8, padding: "4px 9px", cursor: "pointer",
              }}><RotateCcw size={11} /> Mark Revised</button>
            </div>
          </div>

          <label style={{ display: "block", marginTop: 12 }}>
            <div style={{ fontSize: 10.5, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4 }}>Tags (comma separated)</div>
            <input style={inputBase} value={topic.tags} placeholder="e.g. interview, revisit, hard"
              onChange={(e) => set({ tags: e.target.value })} />
          </label>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px,1fr))", gap: 10, marginTop: 12 }}>
            {[
              ["video", "Video Link", Youtube], ["article", "Article Link", Newspaper],
              ["pdf", "PDF Link", FileDown], ["github", "GitHub Link", Github], ["website", "Website Link", Globe],
            ].map(([k, label, Icon]) => (
              <label key={k}>
                <div style={{ fontSize: 10.5, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4, display: "flex", alignItems: "center", gap: 4 }}>
                  <Icon size={11} />{label}
                </div>
                <input style={inputBase} value={topic.links[k]} placeholder="https://" onChange={(e) => setLink(k, e.target.value)} />
              </label>
            ))}
          </div>

          <label style={{ display: "block", marginTop: 12 }}>
            <div style={{ fontSize: 10.5, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4 }}>Notes</div>
            <textarea rows={3} style={{ ...inputBase, resize: "vertical" }} value={topic.notes}
              placeholder="Your own explanation, gotchas, interview points..." onChange={(e) => set({ notes: e.target.value })} />
          </label>

          <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
            {(topic.links.video || topic.links.article || topic.links.pdf || topic.links.github || topic.links.website) && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <LinkChip href={topic.links.video} label="Video" Icon={Youtube} />
                <LinkChip href={topic.links.article} label="Article" Icon={Newspaper} />
                <LinkChip href={topic.links.pdf} label="PDF" Icon={FileDown} />
                <LinkChip href={topic.links.github} label="Repo" Icon={Github} />
                <LinkChip href={topic.links.website} label="Site" Icon={Globe} />
              </div>
            )}
          </div>

          <button onClick={onDelete} style={{
            marginTop: 14, display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, color: C.rose,
            background: "transparent", border: `1px solid ${C.rose}44`, borderRadius: 8, padding: "5px 10px", cursor: "pointer",
          }}><Trash2 size={12} /> Remove topic</button>
        </div>
      )}
    </div>
  );
}

/* ============================== ROADMAP VIEW ============================== */
function RoadmapView({ topicsData, setTopicsData, activeCategory, setActiveCategory, search, filters, catPct }) {
  const cat = CATEGORY_DEFS.find((c) => c.id === activeCategory) || CATEGORY_DEFS[0];
  const [newTopic, setNewTopic] = useState("");

  const matchesFilters = (t) => {
    if (filters.status !== "all" && t.status !== filters.status) return false;
    if (filters.difficulty !== "all" && t.difficulty !== filters.difficulty) return false;
    if (filters.priority !== "all" && t.priority !== filters.priority) return false;
    if (filters.bookmarked && !t.bookmarked) return false;
    return true;
  };

  const flatSearch = search.trim().length > 0;
  const searchResults = useMemo(() => {
    if (!flatSearch) return [];
    const q = search.toLowerCase();
    const out = [];
    CATEGORY_DEFS.forEach((c) => {
      (topicsData[c.id] || []).forEach((t) => {
        if (!matchesFilters(t)) return;
        if (t.name.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q) || t.tags.toLowerCase().includes(q)) {
          out.push({ ...t, __cat: c });
        }
      });
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, topicsData, filters]);

  const updateTopic = (catId, updated) => {
    setTopicsData((prev) => ({ ...prev, [catId]: prev[catId].map((t) => (t.id === updated.id ? updated : t)) }));
  };
  const deleteTopic = (catId, id) => {
    setTopicsData((prev) => ({ ...prev, [catId]: prev[catId].filter((t) => t.id !== id) }));
  };
  const addTopic = () => {
    if (!newTopic.trim()) return;
    const idx = (topicsData[cat.id] || []).length;
    const t = buildTopics(cat.id, [newTopic.trim()])[0];
    t.id = `${cat.id}-custom-${Date.now()}`;
    setTopicsData((prev) => ({ ...prev, [cat.id]: [...(prev[cat.id] || []), t] }));
    setNewTopic("");
  };

  if (flatSearch) {
    return (
      <div>
        <div style={{ fontSize: 13, color: C.muted, marginBottom: 12 }}>{searchResults.length} result{searchResults.length !== 1 ? "s" : ""} for "{search}"</div>
        {searchResults.map((t) => (
          <div key={t.id} style={{ marginBottom: 4 }}>
            <div style={{ fontSize: 10.5, color: t.__cat.color, marginBottom: 2, marginLeft: 4 }}>{t.__cat.name}</div>
            <TopicRow topic={t} categoryColor={t.__cat.color} onUpdate={(u) => updateTopic(t.__cat.id, u)} onDelete={() => deleteTopic(t.__cat.id, t.id)} />
          </div>
        ))}
        {searchResults.length === 0 && <EmptyState text="No topics match your search & filters." />}
      </div>
    );
  }

  const topics = (topicsData[cat.id] || []).filter(matchesFilters);

  return (
    <div style={{ display: "flex", gap: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
      <div className="alt-scroll" style={{
        display: "flex", flexDirection: "column", gap: 3, minWidth: 190, maxWidth: 210,
        maxHeight: "70vh", overflowY: "auto", flexShrink: 0,
      }}>
        {CATEGORY_DEFS.map((c) => {
          const Icon = c.icon;
          const active = c.id === activeCategory;
          return (
            <button key={c.id} onClick={() => setActiveCategory(c.id)} style={{
              display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", borderRadius: 9,
              background: active ? C.surface2 : "transparent", border: `1px solid ${active ? C.hair : "transparent"}`,
              cursor: "pointer", textAlign: "left",
            }}>
              <Icon size={14} color={c.color} style={{ flexShrink: 0 }} />
              <span style={{ fontSize: 12.5, color: active ? C.text : C.muted, flex: 1 }}>{c.name}</span>
              <span style={{ fontSize: 10, color: C.faint, fontFamily: FONT_MONO }}>{catPct[c.id] || 0}%</span>
            </button>
          );
        })}
      </div>

      <div style={{ flex: 1, minWidth: 280 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
          <cat.icon size={18} color={cat.color} />
          <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: 19, color: C.text, margin: 0 }}>{cat.name}</h2>
          <span style={{ fontSize: 11, color: C.muted }}>({topics.length} topics)</span>
        </div>
        <div style={{ marginBottom: 14 }}><ProgressBar pct={catPct[cat.id] || 0} color={cat.color} height={5} /></div>

        {topics.map((t) => (
          <TopicRow key={t.id} topic={t} categoryColor={cat.color}
            onUpdate={(u) => updateTopic(cat.id, u)} onDelete={() => deleteTopic(cat.id, t.id)} />
        ))}
        {topics.length === 0 && <EmptyState text="No topics match the current filters in this category." />}

        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <input style={{ ...inputBase, marginTop: 0 }} placeholder="Add a custom topic to this section..."
            value={newTopic} onChange={(e) => setNewTopic(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addTopic()} />
          <button onClick={addTopic} style={{
            display: "flex", alignItems: "center", gap: 5, fontSize: 12.5, color: C.bg, background: cat.color,
            border: "none", borderRadius: 8, padding: "0 14px", cursor: "pointer", fontWeight: 600,
          }}><Plus size={14} /> Add</button>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div style={{ padding: "28px 16px", textAlign: "center", color: C.faint, fontSize: 12.5, border: `1px dashed ${C.hair}`, borderRadius: 12 }}>
      {text}
    </div>
  );
}

/* ============================== GENERIC LIST MANAGER (CRUD) ============================== */
function emptyForm(schema) {
  const f = {};
  schema.fields.forEach((fld) => { f[fld.key] = fld.type === "number" ? "" : ""; });
  return f;
}

function ListManager({ schemaKey, items, onChange }) {
  const schema = SCHEMAS[schemaKey];
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm(schema));
  const Icon = schema.icon;

  const startAdd = () => { setForm(emptyForm(schema)); setEditingId(null); setShowForm(true); };
  const startEdit = (item) => { setForm(item); setEditingId(item.id); setShowForm(true); };
  const cancel = () => { setShowForm(false); setEditingId(null); };
  const remove = (id) => onChange(items.filter((it) => it.id !== id));

  const submit = (e) => {
    e.preventDefault();
    const req = schema.fields.find((f) => f.required);
    if (req && !String(form[req.key] || "").trim()) return;
    if (editingId) {
      onChange(items.map((it) => (it.id === editingId ? { ...it, ...form } : it)));
    } else {
      onChange([{ id: crypto.randomUUID(), ...form }, ...items]);
    }
    setShowForm(false); setEditingId(null); setForm(emptyForm(schema));
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4, flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Icon size={18} color={C.amber} />
          <h2 style={{ fontFamily: FONT_DISPLAY, fontSize: 19, color: C.text, margin: 0 }}>{schema.name}</h2>
          <span style={{ fontSize: 11, color: C.muted }}>({items.length})</span>
        </div>
        {!showForm && (
          <button onClick={startAdd} style={{
            display: "flex", alignItems: "center", gap: 5, fontSize: 12.5, color: C.bg, background: C.amber,
            border: "none", borderRadius: 8, padding: "7px 14px", cursor: "pointer", fontWeight: 600,
          }}><Plus size={14} /> Add</button>
        )}
      </div>
      <p style={{ fontSize: 12, color: C.faint, marginTop: 0, marginBottom: 16 }}>{schema.subtitle}</p>

      {showForm && (
        <form onSubmit={submit} className="alt-fade" style={{ background: C.surface, border: `1px solid ${C.hair}`, borderRadius: 12, padding: 16, marginBottom: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px,1fr))", gap: 12 }}>
            {schema.fields.map((f) => (
              <label key={f.key} style={{ gridColumn: f.type === "textarea" ? "1 / -1" : "auto" }}>
                <div style={{ fontSize: 10.5, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4 }}>{f.label}{f.required && " *"}</div>
                {f.type === "select" ? (
                  <select style={inputBase} value={form[f.key] || ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>
                    <option value="">—</option>
                    {f.options.map((o) => <option key={o}>{o}</option>)}
                  </select>
                ) : f.type === "textarea" ? (
                  <textarea rows={2} style={{ ...inputBase, resize: "vertical" }} value={form[f.key] || ""} placeholder={f.placeholder || ""}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                ) : (
                  <input type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"} style={inputBase}
                    value={form[f.key] || ""} placeholder={f.placeholder || ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                )}
              </label>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <button type="submit" style={{ fontSize: 12.5, color: C.bg, background: C.amber, border: "none", borderRadius: 8, padding: "7px 16px", cursor: "pointer", fontWeight: 600 }}>
              {editingId ? "Save changes" : "Add entry"}
            </button>
            <button type="button" onClick={cancel} style={{ fontSize: 12.5, color: C.muted, background: "transparent", border: `1px solid ${C.hair}`, borderRadius: 8, padding: "7px 16px", cursor: "pointer" }}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {items.length === 0 && !showForm && <EmptyState text={`No entries yet. Click “Add” to create your first one.`} />}

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.map((it) => (
          <div key={it.id} className="alt-fade" style={{ background: C.surface, border: `1px solid ${C.hair}`, borderRadius: 12, padding: "12px 14px" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, color: C.text, fontWeight: 600 }}>{it[schema.titleKey] || "Untitled"}</div>
                {schema.badgeKey && it[schema.badgeKey] && (
                  <div style={{ marginTop: 5 }}><Badge subtle color={C.amber}>{String(it[schema.badgeKey])}</Badge></div>
                )}
              </div>
              <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                <button onClick={() => startEdit(it)} style={{ background: "transparent", border: "none", cursor: "pointer", color: C.muted }}><Pencil size={14} /></button>
                <button onClick={() => remove(it.id)} style={{ background: "transparent", border: "none", cursor: "pointer", color: C.rose }}><Trash2 size={14} /></button>
              </div>
            </div>
            {schema.fields.filter((f) => f.type === "textarea" && it[f.key]).slice(0, 1).map((f) => (
              <div key={f.key} style={{ fontSize: 12, color: C.muted, marginTop: 6, whiteSpace: "pre-wrap" }}>{it[f.key]}</div>
            ))}
            <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
              {schema.fields.filter((f) => f.type === "url" && it[f.key]).map((f) => (
                <a key={f.key} href={it[f.key]} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: C.sky, textDecoration: "none" }}>{f.label} ↗</a>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================== DASHBOARD ============================== */
function computeStreak(dailyEntries) {
  if (!dailyEntries.length) return 0;
  const dates = new Set(dailyEntries.map((e) => e.date).filter(Boolean));
  let streak = 0;
  let cursor = new Date();
  // if no entry today, streak can still count back from yesterday
  const fmt = (d) => d.toISOString().slice(0, 10);
  if (!dates.has(fmt(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (dates.has(fmt(cursor))) { streak++; cursor.setDate(cursor.getDate() - 1); }
  return streak;
}

function DashboardView({ topicsData, catPct, overallPct, projects, daily, setActiveTab, setActiveCategory }) {
  const allTopics = useMemo(() => Object.values(topicsData).flat(), [topicsData]);
  const statusCounts = STATUSES.map((s) => ({
    name: s.label, value: allTopics.filter((t) => t.status === s.id).length, color: s.color,
  }));
  const hoursData = CATEGORY_DEFS.map((c) => ({
    code: c.code,
    Estimated: (topicsData[c.id] || []).reduce((a, t) => a + (Number(t.estHours) || 0), 0),
    Actual: (topicsData[c.id] || []).reduce((a, t) => a + (Number(t.actHours) || 0), 0),
  }));
  const completed = allTopics.filter((t) => t.status === "completed" || t.status === "revised").length;
  const revisions = allTopics.reduce((a, t) => a + (t.revisionCount || 0), 0);
  const projectsCompleted = projects.filter((p) => p.status === "Completed").length;
  const streak = computeStreak(daily);

  return (
    <div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 22 }}>
        <StatCard icon={Trophy} label="Overall Progress" value={`${overallPct}%`} color={C.amber} />
        <StatCard icon={Layers} label="Topics Completed" value={`${completed}/${allTopics.length}`} color={C.teal} />
        <StatCard icon={FolderKanban} label="Projects Done" value={projectsCompleted} color={C.violet} />
        <StatCard icon={RotateCcw} label="Revisions Logged" value={revisions} color={C.sky} />
        <StatCard icon={Flame} label="Current Streak" value={`${streak} day${streak === 1 ? "" : "s"}`} color={C.rose} />
      </div>

      <div style={{ display: "flex", gap: 22, flexWrap: "wrap", alignItems: "stretch" }}>
        <div style={{ flex: "1 1 380px", background: C.surface, border: `1px solid ${C.hair}`, borderRadius: 16, padding: 20 }}>
          <div style={{ fontSize: 12, color: C.muted, marginBottom: 10, letterSpacing: 0.3 }}>ORBIT OF MASTERY — click a category to jump in</div>
          <OrbitDiagram categories={CATEGORY_DEFS} catPct={catPct} overallPct={overallPct}
            onSelect={(id) => { setActiveCategory(id); setActiveTab("roadmap"); }} />
        </div>

        <div style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ background: C.surface, border: `1px solid ${C.hair}`, borderRadius: 16, padding: 20 }}>
            <div style={{ fontSize: 12, color: C.muted, marginBottom: 6, letterSpacing: 0.3 }}>TOPIC STATUS DISTRIBUTION</div>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={statusCounts} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={3}>
                  {statusCounts.map((s, i) => <Cell key={i} fill={s.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: C.surface2, border: `1px solid ${C.hair}`, borderRadius: 8, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", marginTop: 6 }}>
              {statusCounts.map((s) => (
                <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10.5, color: C.muted }}>
                  <span style={{ width: 7, height: 7, borderRadius: 999, background: s.color }} />{s.name} ({s.value})
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div style={{ background: C.surface, border: `1px solid ${C.hair}`, borderRadius: 16, padding: 20, marginTop: 22 }}>
        <div style={{ fontSize: 12, color: C.muted, marginBottom: 10, letterSpacing: 0.3 }}>ESTIMATED VS ACTUAL HOURS BY SECTION</div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={hoursData} margin={{ left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={C.hair} vertical={false} />
            <XAxis dataKey="code" tick={{ fill: C.muted, fontSize: 10 }} axisLine={{ stroke: C.hair }} tickLine={false} />
            <YAxis tick={{ fill: C.muted, fontSize: 10 }} axisLine={{ stroke: C.hair }} tickLine={false} />
            <Tooltip contentStyle={{ background: C.surface2, border: `1px solid ${C.hair}`, borderRadius: 8, fontSize: 12 }} cursor={{ fill: C.hair, opacity: 0.3 }} />
            <Bar dataKey="Estimated" fill={C.faint} radius={[4, 4, 0, 0]} />
            <Bar dataKey="Actual" fill={C.amber} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ============================== NAV ============================== */
const NAV_GROUPS = [
  { label: "Overview", items: [
    { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
    { id: "roadmap", label: "Roadmap", icon: Brain },
  ]},
  { label: "Build", items: [
    { id: "projects", label: "Projects", icon: FolderKanban },
    { id: "papers", label: "Research Papers", icon: FileText },
  ]},
  { label: "Journal", items: [
    { id: "daily", label: "Daily Log", icon: CalendarDays },
    { id: "weekly", label: "Weekly Review", icon: CalendarRange },
    { id: "monthly", label: "Monthly Review", icon: CalendarCheck },
  ]},
  { label: "Library", items: [
    { id: "books", label: "Books", icon: BookOpen },
    { id: "courses", label: "Courses", icon: GraduationCap },
    { id: "certifications", label: "Certifications", icon: Award },
  ]},
];

/* ============================== APP ============================== */
export default function App() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [activeCategory, setActiveCategory] = useState("foundations");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ status: "all", difficulty: "all", priority: "all", bookmarked: false });
  const [saveStatus, setSaveStatus] = useState("idle");

  const [topicsData, setTopicsData] = useState(seedTopics());
  const [projects, setProjects] = useState([]);
  const [papers, setPapers] = useState([]);
  const [daily, setDaily] = useState([]);
  const [weekly, setWeekly] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [books, setBooks] = useState([]);
  const [courses, setCourses] = useState([]);
  const [certifications, setCertifications] = useState([]);

  const firstLoad = useRef(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const keys = ["topics-data", "projects-data", "papers-data", "logs-data", "library-data"];
      const results = {};
      await Promise.all(keys.map(async (k) => {
        try {
          const r = await storage.get(k);
          results[k] = r && r.value ? JSON.parse(r.value) : null;
        } catch (e) { results[k] = null; }
      }));
      if (cancelled) return;
      if (results["topics-data"]) setTopicsData(results["topics-data"]);
      if (results["projects-data"]) setProjects(results["projects-data"]);
      if (results["papers-data"]) setPapers(results["papers-data"]);
      const logs = results["logs-data"] || {};
      setDaily(logs.daily || []); setWeekly(logs.weekly || []); setMonthly(logs.monthly || []);
      const lib = results["library-data"] || {};
      setBooks(lib.books || []); setCourses(lib.courses || []); setCertifications(lib.certifications || []);
      setLoading(false);
      firstLoad.current = false;
    })();
    return () => { cancelled = true; };
  }, []);

  const persist = (key, data) => {
    setSaveStatus("saving");
    storage.set(key, JSON.stringify(data))
      .then(() => { setSaveStatus("saved"); setTimeout(() => setSaveStatus("idle"), 1500); })
      .catch(() => setSaveStatus("error"));
  };

  useEffect(() => { if (!loading) { const t = setTimeout(() => persist("topics-data", topicsData), 500); return () => clearTimeout(t); } }, [topicsData, loading]);
  useEffect(() => { if (!loading) { const t = setTimeout(() => persist("projects-data", projects), 500); return () => clearTimeout(t); } }, [projects, loading]);
  useEffect(() => { if (!loading) { const t = setTimeout(() => persist("papers-data", papers), 500); return () => clearTimeout(t); } }, [papers, loading]);
  useEffect(() => { if (!loading) { const t = setTimeout(() => persist("logs-data", { daily, weekly, monthly }), 500); return () => clearTimeout(t); } }, [daily, weekly, monthly, loading]);
  useEffect(() => { if (!loading) { const t = setTimeout(() => persist("library-data", { books, courses, certifications }), 500); return () => clearTimeout(t); } }, [books, courses, certifications, loading]);

  const catPct = useMemo(() => {
    const out = {};
    CATEGORY_DEFS.forEach((c) => {
      const list = topicsData[c.id] || [];
      out[c.id] = list.length ? Math.round(list.reduce((a, t) => a + (t.completionPct || 0), 0) / list.length) : 0;
    });
    return out;
  }, [topicsData]);

  const overallPct = useMemo(() => {
    const all = Object.values(topicsData).flat();
    if (!all.length) return 0;
    return Math.round(all.reduce((a, t) => a + (t.completionPct || 0), 0) / all.length);
  }, [topicsData]);

  const [confirmReset, setConfirmReset] = useState(false);
  const resetTimer = useRef(null);
  const resetAll = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    clearTimeout(resetTimer.current);
    setConfirmReset(false);
    setTopicsData(seedTopics()); setProjects([]); setPapers([]);
    setDaily([]); setWeekly([]); setMonthly([]);
    setBooks([]); setCourses([]); setCertifications([]);
  };

  if (loading) {
    return (
      <div className="alt-root" style={{ background: C.bg, minHeight: 480, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 16 }}>
        <FontLoader />
        <div style={{ color: C.muted, fontFamily: FONT_MONO, fontSize: 13 }}>Loading your learning OS…</div>
      </div>
    );
  }

  const isRoadmap = activeTab === "roadmap";

  return (
    <div className="alt-root" style={{ background: C.bg, borderRadius: 16, overflow: "hidden", border: `1px solid ${C.hair}`, fontFamily: "'Inter', sans-serif" }}>
      <FontLoader />
      <div style={{ display: "flex", flexDirection: "column" }}>
        {/* Top bar */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", borderBottom: `1px solid ${C.hair}`, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 30, height: 30, borderRadius: 9, background: `${C.amber}22`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Brain size={16} color={C.amber} />
            </div>
            <span style={{ fontFamily: FONT_DISPLAY, fontSize: 15, fontWeight: 700, color: C.text }}>AI Learning OS</span>
          </div>

          <div style={{ flex: 1, minWidth: 160, position: "relative" }}>
            <Search size={14} color={C.faint} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search topics, notes, tags…"
              style={{ ...inputBase, margin: 0, paddingLeft: 30, background: C.surface2 }} />
          </div>

          <span style={{ fontSize: 10.5, color: saveStatus === "error" ? C.rose : C.faint, fontFamily: FONT_MONO, minWidth: 70, textAlign: "right" }}>
            {saveStatus === "saving" ? "saving…" : saveStatus === "saved" ? "saved ✓" : saveStatus === "error" ? "save failed" : ""}
          </span>
        </div>

        <div style={{ display: "flex" }}>
          {/* Sidebar */}
          <div className="alt-scroll" style={{
            width: 190, flexShrink: 0, borderRight: `1px solid ${C.hair}`, padding: "16px 10px",
            display: "flex", flexDirection: "column", gap: 18, maxHeight: "78vh", overflowY: "auto",
          }}>
            {NAV_GROUPS.map((g) => (
              <div key={g.label}>
                <div style={{ fontSize: 10, color: C.faint, textTransform: "uppercase", letterSpacing: 1, padding: "0 8px", marginBottom: 6 }}>{g.label}</div>
                {g.items.map((it) => {
                  const Icon = it.icon;
                  const active = activeTab === it.id;
                  return (
                    <button key={it.id} onClick={() => setActiveTab(it.id)} style={{
                      display: "flex", alignItems: "center", gap: 9, width: "100%", padding: "8px 9px", borderRadius: 9,
                      background: active ? `${C.amber}18` : "transparent", border: "none", cursor: "pointer", textAlign: "left", marginBottom: 2,
                    }}>
                      <Icon size={14} color={active ? C.amber : C.muted} />
                      <span style={{ fontSize: 12.5, color: active ? C.text : C.muted }}>{it.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
            <button onClick={resetAll} style={{
              display: "flex", alignItems: "center", gap: 8, padding: "8px 9px", borderRadius: 9, marginTop: "auto",
              background: confirmReset ? `${C.rose}18` : "transparent", border: `1px solid ${confirmReset ? C.rose : C.hair}`,
              cursor: "pointer", color: confirmReset ? C.rose : C.faint, fontSize: 11.5,
            }}><RotateCcw size={12} /> {confirmReset ? "Click again to confirm" : "Reset all data"}</button>
          </div>

          {/* Main content */}
          <div className="alt-scroll" style={{ flex: 1, padding: 22, maxHeight: "78vh", overflowY: "auto", minWidth: 0 }}>
            {isRoadmap && (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
                {[
                  ["status", ["all", ...STATUSES.map((s) => s.id)], (v) => v === "all" ? "All statuses" : statusLabel(v)],
                  ["difficulty", ["all", ...DIFF], (v) => v === "all" ? "All difficulty" : v],
                  ["priority", ["all", ...PRI], (v) => v === "all" ? "All priority" : v],
                ].map(([key, opts, fmt]) => (
                  <select key={key} value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
                    style={{ ...inputBase, width: "auto", margin: 0, fontSize: 12 }}>
                    {opts.map((o) => <option key={o} value={o}>{fmt(o)}</option>)}
                  </select>
                ))}
                <button onClick={() => setFilters({ ...filters, bookmarked: !filters.bookmarked })} style={{
                  display: "flex", alignItems: "center", gap: 5, fontSize: 12, borderRadius: 8, padding: "0 12px",
                  background: filters.bookmarked ? `${C.amber}22` : C.surface2, color: filters.bookmarked ? C.amber : C.muted,
                  border: `1px solid ${filters.bookmarked ? C.amber : C.hair}`, cursor: "pointer",
                }}><Bookmark size={12} fill={filters.bookmarked ? C.amber : "none"} /> Bookmarked</button>
              </div>
            )}

            {activeTab === "dashboard" && (
              <DashboardView topicsData={topicsData} catPct={catPct} overallPct={overallPct}
                projects={projects} daily={daily} setActiveTab={setActiveTab} setActiveCategory={setActiveCategory} />
            )}
            {activeTab === "roadmap" && (
              <RoadmapView topicsData={topicsData} setTopicsData={setTopicsData}
                activeCategory={activeCategory} setActiveCategory={setActiveCategory}
                search={search} filters={filters} catPct={catPct} />
            )}
            {activeTab === "projects" && <ListManager schemaKey="projects" items={projects} onChange={setProjects} />}
            {activeTab === "papers" && <ListManager schemaKey="papers" items={papers} onChange={setPapers} />}
            {activeTab === "daily" && <ListManager schemaKey="daily" items={daily} onChange={setDaily} />}
            {activeTab === "weekly" && <ListManager schemaKey="weekly" items={weekly} onChange={setWeekly} />}
            {activeTab === "monthly" && <ListManager schemaKey="monthly" items={monthly} onChange={setMonthly} />}
            {activeTab === "books" && <ListManager schemaKey="books" items={books} onChange={setBooks} />}
            {activeTab === "courses" && <ListManager schemaKey="courses" items={courses} onChange={setCourses} />}
            {activeTab === "certifications" && <ListManager schemaKey="certifications" items={certifications} onChange={setCertifications} />}
          </div>
        </div>
      </div>
    </div>
  );
}
