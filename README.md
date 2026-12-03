# CareerOS — AI Career Operating System

CareerOS is an editorial-grade career intelligence operating system for students and early-career engineers that replaces scattered spreadsheets, static roadmaps, and generic chat prompts with one live telemetry workspace. By unifying Career DNA, Skill Intelligence, phased execution roadmaps, opportunity matching, and a voice-enabled AI advisor over a single reactive metrics engine, every completed milestone or calibrated skill updates your readiness and role fit in real time.

## The Problem It Solves

Students preparing for frontier software and AI engineering roles struggle with three disconnected loops: they don't know which skill gaps actually block their target role, their study plans aren't tied to measurable readiness, and generic chatbots give advice disconnected from their actual progress. CareerOS turns career preparation into an observable, feedback-driven engineering system.

## Features by Page

- **Landing (`/`)**: Swiss editorial overview introducing CareerOS telemetry, live readiness preview, and benchmarked career tracks.
- **Authentication (`/auth`)**: Firebase Email/Password & Google sign-in (`firebase/auth`) plus instant Demo Workspace entry.
- **Onboarding (`/onboarding`)**: 3-step student calibration wizard (academic stage & weekly hour budget, target track selection, baseline skill sliders).
- **Overview Dashboard (`/dashboard`)**: Warm cream/dark workspace combining an editorial Swiss telemetry grid (weekly build hours, readiness gauge, skill distribution, growth comparison, match sparkline, 30-day cadence matrix), best-fit role alert, active roadmap toggles, sample opportunity recommendations, and contextual AI advisor.
- **Career DNA (`/career-dna`)**: Live 5-axis radar overlay derived from your skills and work-mode split (`Deep Build` vs `Applied Research`), plus editable career direction statement.
- **Career Explorer (`/explorer`)**: Side-by-side comparison of live **Skill Fit** and **Role Readiness** across four engineering tracks (`AI Systems Engineer`, `Product Engineer`, `ML Platform Engineer`, `Design Technologist`) with one-click target switching.
- **Skill Intelligence (`/skills`)**: Anchored Recharts benchmark comparison across all 8 canonical skills, domain filter tabs, and hairline tactical scrubbers that recalculate Readiness, Career DNA, Explorer, and Advisor state live.
- **My Roadmap (`/roadmap`)**: 3-phase execution plan with live status cycling (`pending` → `in_progress` → `completed`) and custom milestone creation.
- **Opportunities (`/opportunities`)**: Sample demo role listings ranked by live skill overlap, with Save/Apply tracking and a detailed skill-breakdown drawer.
- **AI Career Advisor (`/advisor`) + Floating Assistant (`Ask AI` / `⌘K`)**: Context-aware doubt resolver, Communication Coach, and Weekly Execution planner supporting both live `@google/genai` Interactions API (`gemini-3.5-flash-lite` default) and a zero-config state-driven offline fallback, plus Web Speech voice input/commands and spoken replies.
- **Settings (`/settings`)**: Light/Dark workspace theme switcher, student profile editor, Gemini model selector + live key verification (`Save & Test`), voice reply toggle, and Supabase/Demo data controls.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router
- **Charts & Icons**: Recharts, Lucide React
- **AI & Voice**: `@google/genai` (Interactions API), Vite `/api/gemini` dev proxy, Web Speech API (`SpeechRecognition` & `speechSynthesis`)
- **Auth & Persistence**: Firebase Authentication (`firebase/auth`), Supabase (`@supabase/supabase-js` with PostgreSQL + RLS schema in `supabase/schema.sql`), and local browser persistence for Demo mode

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (optional for offline demo mode)
cp .env.example .env
# Add GEMINI_API_KEY=... inside .env to enable the server-side /api/gemini proxy

# 3. Start development server
npm run dev

# Run tests, linter, and production build
npm test
npm run lint
npm run build
```

Open `http://127.0.0.1:5173/`.

## How Offline Demo Mode Works

When no `GEMINI_API_KEY` (or browser key in Settings) and no Supabase credentials are set:
- CareerOS runs cleanly on a labeled `Demo Dataset` persisted in `localStorage`.
- The AI Advisor switches automatically to a deterministic, state-driven rule responder that reads your live target role, Skill Fit, Role Readiness, active milestones, skill gaps, and weekly capacity to answer greetings, gap breakdowns, readiness explanations, role-fit comparisons, and tab-specific coaching prompts without requiring external API keys.

## How to Demo in 60 Seconds

1. **0:00–0:15 (Overview `/dashboard`)**: Show the Swiss telemetry bento grid, point out the live **"Your best-fit role isn't your current target"** callout (`Design Technologist` vs `AI Systems Engineer`), and toggle Dark Mode in the top bar.
2. **0:15–0:30 (Skill Intelligence `/skills`)**: Drag the `Eval Harnesses` or `Latency & Caching` slider up and point out Role Readiness and Skill Fit updating immediately across the header.
3. **0:30–0:45 (Career Explorer & Roadmap `/explorer`, `/roadmap`)**: Click `Compare roles` to view live benchmarks across tracks, then toggle a milestone on `/roadmap` to watch readiness tick upward.
4. **0:45–1:00 (Voice & AI Advisor `/advisor` or `Ask AI`)**: Open `Ask AI` (or click `Voice`), ask *"What are my biggest gaps?"* or *"Switch to Communication Coach"*—demonstrating instant grounded guidance (and live Gemini 3.5 Flash-Lite responses when connected in Settings).

## Known Limitations

- **Voice Recognition Browser Support**: Web Speech `SpeechRecognition` requires Chromium-based browsers (Chrome/Edge) or Safari with microphone permission granted.
- **Sample Listings**: Opportunity cards use curated sample listings for demo purposes rather than a live job board scraper.
- **Static Deployment Key Handling**: For production static hosting without the Vite dev server middleware, connect an Edge Function via `VITE_AI_ADVISOR_ENDPOINT` rather than exposing an API key in client storage.
