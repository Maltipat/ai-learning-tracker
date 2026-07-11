# 🧠 AI Learning Roadmap & Knowledge Tracker https://monumental-puppy-b47f2b.netlify.app/

A personal **AI Learning OS** — a single dashboard to track everything about your AI learning journey, from absolute beginner to advanced: topics, projects, research papers, books, courses, certifications, and daily/weekly/monthly logs.

Built as a self-contained React app. No backend, no account, no setup beyond `npm install` — your data lives in your own browser.

![status](https://img.shields.io/badge/status-active-brightgreen)
![react](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![license](https://img.shields.io/badge/license-MIT-blue)

> Add a screenshot or GIF of the dashboard here once you have one — it's the first thing recruiters/visitors will look at.
> `![Dashboard preview](docs/screenshot-dashboard.png)`

---

## ✨ Features

- **Dashboard** — overall mastery %, an "Orbit of Mastery" diagram (categories gravitate toward the center as you master them), a topic-status pie chart, and an estimated-vs-actual hours chart per section.
- **Roadmap** — 12 curated sections (AI Foundations, Math, Python, ML, Deep Learning, NLP, Computer Vision, Generative AI, RAG, AI Agents, MLOps, Deployment) pre-loaded with **147 topics**. Every topic is expandable and tracks:
  - Status (Not Started / Learning / Completed / Revised)
  - Difficulty, Priority, Importance
  - Estimated vs. actual hours
  - Completion % slider
  - 5-star rating
  - Revision counter (one click to log a revision pass)
  - Bookmarks
  - Tags
  - Links to video / article / PDF / GitHub repo / website
  - Free-text notes
  - Add your own custom topics to any section
- **Global search** across every topic's name, notes, and tags, plus filters by status, difficulty, priority, and bookmarked.
- **Projects tracker** — idea, difficulty, tech stack, GitHub link, demo link, status, notes.
- **Research Papers tracker** — name, author, year, summary, implementation notes, GitHub link.
- **Daily Learning Log** — hours studied, concepts learned, problems faced, resources used, tomorrow's goals. Powers an automatic **learning streak** counter.
- **Weekly & Monthly Reviews** — wins, mistakes, weak areas, and goals at two different zoom levels.
- **Library** — Books, Courses, and Certifications, each with their own status tracking.
- Dark, glassmorphism-inspired UI built with plain CSS-in-JS (no Tailwind build step required).

## 🏗️ Tech stack

| Layer | Choice |
|---|---|
| Framework | React 18 + Vite |
| Charts | [Recharts](https://recharts.org/) |
| Icons | [lucide-react](https://lucide.dev/) |
| Styling | Inline styles + a small injected stylesheet (no CSS framework/build step) |
| Persistence | `localStorage` (see below) |

## 💾 How your data is stored

This app was originally prototyped inside [Claude](https://claude.ai)'s Artifacts environment, which provides a small key-value storage API (`window.storage`). When that host API isn't present — i.e. when you run this app anywhere else, like your own machine or a Vercel deployment — it automatically falls back to the browser's `localStorage`.

That means:
- Your data is saved **only in the browser you're using**, under keys prefixed `alt:`.
- Nothing is sent to a server. There is no backend in this version.
- Clearing your browser data / using a different browser or device will not carry your progress over.

If you want real cross-device sync, the natural next step is to swap the `storage` object at the top of `src/App.jsx` for calls to a backend of your choice (Supabase, Firebase, or a small REST API) — the rest of the app already reads/writes through that single abstraction, so it's a contained change.

## 🚀 Getting started

```bash
git clone https://github.com/<your-username>/ai-learning-roadmap-tracker.git
cd ai-learning-roadmap-tracker
npm install
npm run dev
```

Then open the local URL Vite prints (usually `http://localhost:5173`).

### Build for production

```bash
npm run build
npm run preview   # sanity-check the production build locally
```

## ☁️ Deploying

**Vercel**
1. Push this repo to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repo.
3. Framework preset: **Vite**. Build command `npm run build`, output directory `dist` (Vercel usually auto-detects both).
4. Deploy.

**Netlify** works the same way — build command `npm run build`, publish directory `dist`.

**GitHub Pages** — add a `base` path in `vite.config.js` matching your repo name, then use the `gh-pages` package or a GitHub Actions workflow to publish the `dist` folder.

## 🗺️ Roadmap / ideas for later

- [ ] Kanban and Calendar views for topics/logs
- [ ] Real file uploads for PDFs/images (current version uses link fields instead)
- [ ] Optional backend (Supabase/Firebase) for cross-device sync
- [ ] Export/import progress as JSON
- [ ] Public "share my progress" read-only view

## 🤝 Contributing

This is a personal learning-tracker project, but suggestions and PRs are welcome — open an issue first for anything non-trivial.

## 📄 License

MIT — see [LICENSE](LICENSE).

## 🙋 Author

Built by **Malti**.
