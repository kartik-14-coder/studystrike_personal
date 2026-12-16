# StudySprint — Smart Study Planner

**IAIB 2026 Screening Project · Built for Laptop & Mobile · 100% Client-Side (No Login Required)**

StudySprint turns daily study logs (`Date × Subject × Minutes × Confidence 1–5`) into immediate, actionable academic intelligence. Students can log sessions in seconds, spot neglected or low-confidence subjects before exams, track their rolling 7-day target, run live focus sprints with ambient Web Audio, monitor exam readiness, and consult a private local AI Study Coach.

---

## Screenshots

### Desktop Overview & Smart Alerts (Light & Dark Studio)
![Desktop Overview](docs/screenshots/desktop-overview.png)
![Desktop Charts & Quick Log](docs/screenshots/desktop-charts.png)
![Desktop Dark Mode](docs/screenshots/desktop-dark.png)

### Focus Studio, Exam Radar & AI Study Coach
![Focus Studio](docs/screenshots/desktop-focus.png)
![Exams & Streaks](docs/screenshots/desktop-exams.png)
![AI Study Coach](docs/screenshots/desktop-coach.png)

### Mobile Experience (375px Phone Viewport)
| Mobile Overview | Mobile Saved History | Mobile Focus Timer |
| :---: | :---: | :---: |
| ![Mobile Overview](docs/screenshots/mobile-overview.png) | ![Mobile History](docs/screenshots/mobile-history.png) | ![Mobile Focus](docs/screenshots/mobile-focus.png) |

---

## Mandatory Features (`F1` – `F6`)

| Feature | Implementation in StudySprint |
| :--- | :--- |
| **F1 — Add an entry** | Inline **Quick Log Session** card + universal **Log Session** modal (`+` FAB on mobile). Validates required fields and rejects blank subjects, `<= 0` or `> 1440` minutes, impossible calendar dates (e.g., Feb 30), future dates, and out-of-range confidence values. |
| **F2 — Saved history** | All sessions sorted newest-first (`date DESC`, `createdAt DESC`) and persisted automatically in `localStorage` (`studysprint_iaib2026_v1`). Survives page refreshes and browser restarts with zero account or server. Includes CSV export and Restore Sample / Clear Data controls. |
| **F3 — Edit & delete** | One-click **Edit** modal (with full validation) and **Delete** (with 5.5s Undo toast). Dashboard totals, progress ring/bar, charts, weakest subject, and smart alerts update instantaneously. |
| **F4 — Filter & search** | Instant text search (subject/topic/date/confidence), subject dropdown + clickable chart bars, date range (`From`–`To`) with quick pills (`All Time`, `This Week 7d`, `Today`, `Last 30d`), and confidence tier filters (`Weak 1–2`, `Mid 3`, `Strong 4–5`). |
| **F5 — Goal & dashboard** | Editable **Weekly Study Hours Goal** (default `10h/wk`), animated SVG radial gauge + linear progress bar, **Last 7 Days** rolling total (today + 6 prior days), **Weakest Subject** card (by lowest recorded confidence), **Study Time per Subject** interactive bar chart, **7-Day Daily Momentum** chart with daily pace line, and **Confidence vs. Time Mastery Map**. |
| **F6 — Smart alerts** | Date-aware & goal-reactive alerts including automatic 3+ day neglect detection (`"You haven't studied Science for 3 days. Time to revise it!"`), live weekly deficit pacing (`"You're 7 hours short of this week's target."`), exam readiness alerts, and one-click action triggers that vanish/update immediately when logs change. |

---

## Optional Bonus Features Included

1. **Deep Work Focus Studio (`FocusTimerStudio`)** — Countdown Pomodoro/Sprint timer (`1m`, `15m`, `25m`, `45m`, custom) + Stopwatch mode, wall-clock drift-free timing across tabs, Web Audio API ambient soundscapes (Brown Noise / Warm Rain + completion chime), and 1-tap Confidence Check-In that logs completed sprints directly into Saved History.
2. **Exam Countdown & Readiness Radar (`ExamsAndStreaks`)** — Track upcoming tests with `D-X` countdowns paired against current subject confidence vs. target confidence.
3. **Study Streaks, 28-Day Heatmap & Milestones** — Automatic consecutive-day streak tracking, 28-day intensity heatmap, and 6 unlockable milestone badges.
4. **Private Local AI Study Coach (`AiStudyCoach`)** — Zero-API-key cognitive prioritization engine (`Confidence Deficit × Neglect Recency × Exam Urgency`) generating a daily time-blocked study blueprint + interactive Q&A grounded in live metrics.

---

## Tech Stack, Libraries & Tools Used

*(Complete disclosure list for README & IAIB 2026 submission form)*

- **Framework & Language:** React `19`, TypeScript `5.8`, Vite `7`
- **Styling & Icons:** Tailwind CSS `4` (`@tailwindcss/vite`), Lucide React (`lucide-react`)
- **Self-Hosted Typography:** `@fontsource/plus-jakarta-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono` (zero external CDN requests)
- **Browser APIs:** `localStorage`, Web Audio API (`AudioContext` noise synthesis & chimes), Blob/CSV download
- **Testing & QA:** Vitest `3` (unit tests), Playwright (`playwright-core` automated E2E desktop & mobile verification)
- **AI Coding Assistant:** Antigravity (Gemini) used for architecture, UI implementation, unit testing, and responsive QA verification.

---

## Project Structure

```text
studysprint/
├── index.html
├── package.json
├── vite.config.ts
├── docs/screenshots/              # Desktop & mobile verification screenshots
└── src/
    ├── App.tsx                    # Main state container, navigation, and CRUD handlers
    ├── main.tsx                   # App entry & self-hosted fonts
    ├── index.css                  # Light/Dark editorial theme tokens
    ├── types/study.ts             # TypeScript domain models
    ├── utils/
    │   ├── analytics.ts           # 7-day rolling math, weakest subject, streaks, smart alerts
    │   ├── analytics.test.ts      # Vitest unit tests
    │   ├── aiCoach.ts             # Local cognitive study planner & Q&A coach
    │   ├── dateUtils.ts           # Timezone-safe local calendar date arithmetic
    │   ├── sampleData.ts          # Fictional student dataset anchored to current local date
    │   ├── soundEngine.ts         # Pure Web Audio focus noise & chime synthesizer
    │   ├── storage.ts             # localStorage persistence & CSV export
    │   └── validation.ts          # Strict form validation (dates, minutes, subject, confidence)
    └── components/
        ├── AiStudyCoach.tsx
        ├── ChartsSection.tsx
        ├── ExamsAndStreaks.tsx
        ├── FocusTimerStudio.tsx
        ├── SessionForm.tsx
        ├── SessionHistory.tsx
        ├── SessionModal.tsx
        ├── SmartAlertsPanel.tsx
        └── WeeklyGoalBanner.tsx
```

---

## Local Development, Testing & Deployment

```bash
# Install dependencies
npm install

# Run unit tests
npm test

# Start development server
npm run dev

# Build production static bundle (outputs to dist/)
npm run build
```

### Deploying for Free (Zero Login, Live Static URL)
- **Vercel:** Import the GitHub repository -> Framework Preset: `Vite` -> Build Command: `npm run build` -> Output Directory: `dist` -> Deploy.
- **Netlify:** Drag & drop `dist/` or connect repo -> Build command: `npm run build` -> Publish directory: `dist`.
- **GitHub Pages:** Deploy `dist/` (already configured with `base: './'` in `vite.config.ts` so relative assets resolve cleanly on subpath URLs!).

---

## Privacy & Academic Rules Compliance
- Preloaded with fictional sample sessions only (no real student personal details).
- Zero backend servers, zero authentication walls, and zero API keys or secrets stored anywhere in the repository.
