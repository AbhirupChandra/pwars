# CLAUDE.md — PromptWars Hackathon Context
# Drop this file in your project root BEFORE starting any agent session.
# Every Claude Code session reads this automatically.

---

## 🧠 Project Overview
**Challenge:** A Cooking To-Do List (PromptWars Mumbai — Warmup Round)
**What we're building:** An AI micro-app that generates a personalised cooking to-do list based on the user's day — structured meal plan (Breakfast/Lunch/Dinner), grocery list, ingredient substitutions, and budget feasibility logic.
**Core user value:** User describes their day and budget → AI produces a complete, actionable meal plan with grocery list and budget check in under 10 seconds.
**Demo target:** Two happy paths — (1) plan within budget, shown cleanly. (2) plan over budget, substitutions suggested automatically.

---

## 🏗️ Architecture Decision (Lock this early)

**Stack (LOCKED — do not change mid-session):**
- Framework: Next.js 14 (App Router) — UI + API routes in one repo
- Styling: Tailwind CSS + shadcn/ui components
- Database: PostgreSQL via Prisma + Vercel Postgres
- AI/LLM: Claude API via Vercel AI SDK (claude-sonnet-4-6)
- Hosting: Vercel — `vercel` CLI deploy, auto URL

**Scaffold command (run once at start):**
```bash
npx create-next-app@latest pwars --typescript --tailwind --app
cd pwars
npx shadcn@latest init
npm install ai @anthropic-ai/sdk prisma @prisma/client @vercel/postgres
npx prisma init --datasource-provider postgresql
vercel link
vercel env pull   # pulls DATABASE_URL into .env.local
```

**Repo structure (Next.js App Router):**
```
/app
  /api/meal-plan/route.ts → Meal plan generation endpoint (owned by AGENT-API)
  /api/health/route.ts    → Health check (owned by AGENT-API)
  /page.tsx               → Main single-page UI (owned by AGENT-UI)
  /layout.tsx             → Root layout, fonts, metadata (owned by AGENT-UI)
  /error.tsx              → Global error boundary (owned by AGENT-UI)
/components
  MealPlanForm.tsx        → Day description + budget input form (owned by AGENT-UI)
  MealPlanResult.tsx      → Rendered meal plan output (owned by AGENT-UI)
  GroceryList.tsx         → Ingredient list with costs (owned by AGENT-UI)
  BudgetSummary.tsx       → Budget status + substitution suggestions (owned by AGENT-UI)
  LoadingState.tsx        → Streaming skeleton / spinner (owned by AGENT-UI)
/lib
  ai.ts                   → Claude prompt builder + streamText wrapper (owned by AGENT-API)
  validators.ts           → Zod schemas for request validation (owned by AGENT-API)
  types.ts                → Shared TypeScript types (read by all agents)
/infra                    → Deploy scripts, env docs (owned by AGENT-INFRA)
CLAUDE.md                 → This file (never modify mid-session)
```

> Note: No database needed for MVP — meal plans are generated per-request and not persisted. Remove Prisma from scaffold if time is tight.

---

## 🤖 Agent Assignments (Layer Split)

### AGENT-UI (Frontend)
- **Owns:** `/app/[page]/page.tsx`, `/app/layout.tsx`, `/components/**`
- **Does:** All UI components, routing, state, API calls to backend routes
- **Does NOT touch:** `/app/api/**`, `/lib/db.ts`, `/prisma/schema.prisma`
- **Key constraint:** Call backend only via fetch to `/api/*` routes defined in contract below

### AGENT-API (Backend)
- **Owns:** `/app/api/**`, `/lib/db.ts`, `/lib/ai.ts`, `/prisma/schema.prisma`
- **Does:** All API route handlers, DB queries via Prisma, LLM calls via AI SDK
- **Does NOT touch:** `/components`, UI pages, Tailwind classes
- **Key constraint:** Expose endpoints exactly as defined in API contract below

### AGENT-INFRA (Infra / Glue)
- **Owns:** `/infra/**`, `package.json`, `.env.example`, `vercel.json`, `prisma/migrations`
- **Does:** Dependency management, Prisma migrations, Vercel config, run scripts, health checks
- **Does NOT touch:** Business logic, UI components, API handlers
- **Key constraint:** `npm run dev` must start everything; `vercel` must deploy clean

---

## 📡 API Contract (Source of Truth — LOCKED)

```
POST /api/meal-plan
  Body: {
    "dayDescription": string,   // e.g. "office day, lunch outside, light dinner"
    "budget": number,           // daily budget in ₹
    "preferences": string       // optional: "veg", "non-veg", "vegan"
  }
  Returns: {
    "data": {
      "mealPlan": {
        "breakfast": { "name": string, "prepSteps": string[], "estimatedCost": number },
        "lunch":     { "name": string, "prepSteps": string[], "estimatedCost": number },
        "dinner":    { "name": string, "prepSteps": string[], "estimatedCost": number }
      },
      "groceryList": [{ "item": string, "quantity": string, "estimatedCost": number }],
      "substitutions": [{ "original": string, "substitute": string, "reason": string }],
      "budgetSummary": {
        "totalEstimatedCost": number,
        "isWithinBudget": boolean,
        "overBy": number | null,
        "savingTips": string[]
      }
    },
    "error": string | null
  }

GET /api/health
  Returns: { "status": "ok" }
```

**Rules:**
- All responses wrap in `{ data, error }` — never naked payloads
- Auth: None for MVP
- Stream the meal-plan response using Vercel AI SDK `streamText` — do not wait for full generation
- API routes live at `/app/api/[name]/route.ts` — Next.js App Router convention
- Use `NextRequest` / `NextResponse` — not Express-style `req/res`
- Validate request body with `zod` before passing to LLM
- No CORS config needed — same-origin by default in Next.js

---

## ⚡ Coding Standards (All Agents — Non-Negotiable)

### ✅ Code Quality
- **No orphan code** — every function must be called somewhere or deleted
- **No premature abstraction** — YAGNI applies hard; build for the demo, not the future
- **One responsibility per function** — if a function does two things, split it
- **Meaningful names** — `getUserById()` not `getU()`, `isLoading` not `flag`
- **No dead imports** — remove unused imports before considering a file done
- **Small commits mentally** — complete one thing fully before starting the next
- **TypeScript types on all function signatures** — skip `any` except in genuine blockers; use `unknown` and narrow instead
- **Console logs are fine** — don't waste time on logging frameworks

### 🎯 Requirement Alignment
- **Read the problem statement before every new feature** — do not build from memory
- **Every feature must map to a MUST-have in MVP Scope** — if it's not listed, don't build it
- **Demo path first** — always ask "does this unblock the demo?" before writing code
- **No gold-plating** — a working ugly feature beats a half-built beautiful one
- **Check the API contract before building any endpoint or fetch call** — alignment = no surprises at integration time
- **If requirements are ambiguous** — pick the simpler interpretation, note it in a comment, keep moving

### 🔒 Security
- **No hardcoded secrets** — use `.env` variables, never commit keys; `.env.local` is gitignored by default in Next.js
- **Validate all user input server-side** — never trust the frontend; use `zod` for schema validation on API routes
- **Sanitize before DB writes** — use Prisma parameterized queries always; never raw string SQL
- **Rate limit AI endpoints** — LLM calls are expensive; add a simple request counter or debounce on the frontend
- **No sensitive data in logs** — never log `DATABASE_URL`, API keys, or user PII
- **HTTP headers** — add basic security headers in `next.config.js`:
  ```js
  headers: [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
  ]
  ```
- **Environment separation** — never use production DB for local dev; `vercel env pull` handles this

### ⚙️ Efficiency
- **No N+1 queries** — use Prisma `include` / `select` to fetch related data in one query
- **Async/await everywhere** — no `.then()` chains; keep code readable under time pressure
- **Stream LLM responses** — use Vercel AI SDK `streamText` not `generateText` for any response > 1 sentence; users see progress immediately
- **Debounce user inputs** — any input that triggers an API call gets a 300ms debounce
- **No blocking the main thread** — heavy computation goes in an API route, not in the component
- **Cache static data** — use `unstable_cache` or `revalidate` in Next.js for data that doesn't change per request
- **Lazy load heavy components** — use `next/dynamic` for charts, editors, or any component > 50KB

### 🧪 Testing (Lightweight — Hackathon Style)
- **Manual test every happy path before moving on** — don't let AGENT-UI and AGENT-API meet for the first time at demo
- **Test the failure case too** — empty state, API error, no results; the judges will try to break it
- **One integration smoke test per API route** — use `curl` or a simple fetch in the browser console to confirm the route works before connecting to UI
  ```bash
  curl -X POST http://localhost:3000/api/[route] \
    -H "Content-Type: application/json" \
    -d '{"field": "test"}'
  ```
- **Error boundaries on all pages** — wrap page content in a try/catch or Next.js error.tsx so crashes show a clean message, not a white screen
- **Test on a fresh browser tab** — no cached state, no pre-filled forms; simulate a first-time user
- **Edge cases to always test:** empty input, very long input, rapid repeated clicks, network slow (Chrome DevTools throttle)

### ♿ Accessibility (A11y — Judges Notice This)
- **Semantic HTML always** — use `<button>` not `<div onClick>`, `<nav>` not `<div id="nav">`, `<main>` wrapping page content
- **Every image needs `alt` text** — empty `alt=""` for decorative images, descriptive text for functional ones
- **All form inputs need `<label>`** — use shadcn's built-in Label component; never a floating placeholder as the only label
- **Keyboard navigable** — tab through the entire app; every interactive element must be reachable and operable without a mouse
- **Color contrast** — Tailwind's default palette passes WCAG AA; don't override with custom low-contrast colors
- **Focus visible** — never do `outline: none` without a replacement focus style; shadcn handles this by default
- **Loading states announced** — use `aria-live="polite"` on result areas that update asynchronously:
  ```tsx
  <div aria-live="polite" aria-atomic="true">
    {isLoading ? "Loading results..." : results}
  </div>
  ```
- **Error messages linked to inputs** — use `aria-describedby` to connect error text to the field that caused it

---

## 🎯 MVP Scope (LOCKED — derived from problem statement)

**MUST have (demo blockers):**
- [ ] User input form — describe their day (free text) + daily budget (number in ₹)
- [ ] AI-generated meal plan — structured Breakfast / Lunch / Dinner with dish names and prep steps
- [ ] Grocery list — consolidated ingredients list derived from the meal plan
- [ ] Ingredient substitutions — for items that are unavailable or expensive, suggest alternatives
- [ ] Budget feasibility logic — estimate total cost of ingredients, flag if over budget, suggest cheaper substitutions automatically

**NICE to have (only if time permits):**
- [ ] Save / share meal plan as PDF or copy-to-clipboard
- [ ] Dietary preference input (veg / non-veg / vegan)
- [ ] Number of people / servings selector

**OUT OF SCOPE (hard no):**
- Auth / login system
- Persistent meal plan history across sessions
- Calorie / nutrition tracking
- Unit tests / Jest setup
- Mobile layout (desktop-first)
- Animations beyond shadcn defaults
- Real grocery store pricing API integration (use AI estimation instead)

---

## 🔑 Environment Variables
<!-- Keep this updated — AGENT-INFRA owns .env.example -->

```bash
# Pulled automatically via `vercel env pull` — do not hand-edit
DATABASE_URL=postgresql://...      # Vercel Postgres — injected by Vercel
ANTHROPIC_API_KEY=                 # Set in Vercel dashboard, never commit

# Next.js public env (prefix with NEXT_PUBLIC_ to expose to browser)
NEXT_PUBLIC_APP_NAME=pwars
```

**How to set up locally:**
```bash
vercel link          # link to your Vercel project
vercel env pull      # writes .env.local automatically
npx prisma migrate dev --name init   # run after schema changes
```

---

## 🚦 Agent Startup Prompts (Copy-Paste Ready)

### AGENT-UI — paste this verbatim:
```
You are AGENT-UI for PromptWars Mumbai — a cooking to-do list AI micro-app.
Read CLAUDE.md fully before writing a single line of code.
You own: /app/page.tsx, /app/layout.tsx, /app/error.tsx, /components/**
You do NOT touch: /app/api/**, /lib/ai.ts, /lib/validators.ts

The app has ONE page. Build these components in order:
1. MealPlanForm — day description textarea + budget number input + submit button
2. LoadingState — streaming skeleton shown while API responds
3. MealPlanResult — renders Breakfast/Lunch/Dinner cards with prep steps
4. GroceryList — ingredient table with item, quantity, estimated cost columns
5. BudgetSummary — total cost, within/over budget badge, substitutions list, saving tips

API call: POST /api/meal-plan with { dayDescription, budget, preferences }
Stream the response using the Vercel AI SDK useCompletion or fetch with ReadableStream.

Quality mandate:
- Semantic HTML: <main>, <section>, <button>, <label> — no div soup
- Every input has a visible <label> linked via htmlFor
- aria-live="polite" on the result container — screen reader safe
- Tab order is logical — form → submit → results
- Show a graceful error state if the API returns an error
- Use shadcn/ui Card, Input, Textarea, Button, Badge, Skeleton components
- Tailwind only — no inline styles

Current task: Build the full single-page UI with mock data first, then wire to /api/meal-plan
```

### AGENT-API — paste this verbatim:
```
You are AGENT-API for PromptWars Mumbai — a cooking to-do list AI micro-app.
Read CLAUDE.md fully before writing a single line of code.
You own: /app/api/meal-plan/route.ts, /app/api/health/route.ts, /lib/ai.ts, /lib/validators.ts, /lib/types.ts

Build in this order:
1. /lib/types.ts — TypeScript interfaces for MealPlan, GroceryItem, Substitution, BudgetSummary
2. /lib/validators.ts — Zod schema validating { dayDescription: string, budget: number, preferences?: string }
3. /lib/ai.ts — Claude prompt that returns structured JSON matching the API contract exactly
4. /app/api/meal-plan/route.ts — POST handler: validate → call Claude → stream response
5. /app/api/health/route.ts — GET handler returning { status: "ok" }

Claude prompt must instruct the model to:
- Generate a realistic Breakfast/Lunch/Dinner plan for Indian context
- List all grocery items with ₹ cost estimates
- Suggest substitutions for expensive or unavailable items
- Compute total cost and compare to the user's budget
- Return ONLY valid JSON — no markdown, no explanation

Security:
- Validate with zod before ANY processing — return 400 on invalid input
- ANTHROPIC_API_KEY from env only — never hardcode
- Rate limit: reject if dayDescription > 500 chars

Efficiency:
- Use streamText from Vercel AI SDK — not generateText
- Set max_tokens to 1500 — sufficient for full meal plan JSON

Current task: Build all API layer files end-to-end and curl-test before notifying me
```

### AGENT-INFRA — paste this verbatim:
```
You are AGENT-INFRA for PromptWars Mumbai — a cooking to-do list AI micro-app.
Read CLAUDE.md fully before touching any file.
You own: package.json, .env.example, next.config.js, vercel.json

Tasks:
1. Ensure all dependencies are installed: ai @anthropic-ai/sdk zod
2. Add security headers to next.config.js (X-Content-Type-Options, X-Frame-Options)
3. Create .env.example with ANTHROPIC_API_KEY= and NEXT_PUBLIC_APP_NAME=cookplan
4. Confirm npm run dev starts cleanly with no errors
5. Run vercel link and vercel env pull to wire the deployment

No database needed — this app is stateless. Do NOT install Prisma.

Current task: Set up dependencies, env, and security headers. Report when npm run dev is clean.
```

---

## 🔄 Sync Protocol (Between Agents)
- **API contract changes** → Stop all agents, update this file, restart affected sessions
- **Shared types** → Define in `/shared/types.[ts/py]`, import don't duplicate
- **Conflicts** → Human (you) resolves, not agents — don't let agents guess
- **Every 30 min** → Quick check: do all agents' outputs connect end-to-end?

---

## 🏁 Demo Checklist (T-30 min)

**Demo Script (run this exact flow for judges):**
1. Enter: *"Busy office day, skipping breakfast, lunch outside, want a light home dinner"* + Budget ₹300
2. Show streaming response — meal plan appears in real time
3. Point out: Grocery list with ₹ costs, budget summary showing within/over, substitutions
4. Enter second scenario: *"Work from home, cooking all three meals, have guests for dinner"* + Budget ₹200
5. Show over-budget warning + automatic substitution suggestions

**Functional**
- [ ] `npm run dev` starts on localhost:3000 with no errors
- [ ] `vercel` deploys and gives a live URL in under 2 min
- [ ] Meal plan generates end-to-end for happy path 1 (within budget)
- [ ] Meal plan generates end-to-end for happy path 2 (over budget — substitutions shown)
- [ ] Empty form submission shows a validation error — not a crash
- [ ] API error shows a clean error message — no white screen

**Requirement Alignment**
- [ ] Breakfast / Lunch / Dinner plan present in output
- [ ] Grocery list present with items and quantities
- [ ] Substitutions shown (at least one per over-budget scenario)
- [ ] Budget feasibility logic visible — total cost vs budget displayed
- [ ] No features built outside MVP Scope

**Security**
- [ ] ANTHROPIC_API_KEY not visible in browser network tab or page source
- [ ] Zod validation rejects empty dayDescription (curl test)
- [ ] Zod validation rejects non-numeric budget (curl test)
- [ ] `.env.example` has ANTHROPIC_API_KEY= with no real value committed

**Efficiency**
- [ ] LLM response streams visibly — text appears progressively, not all at once
- [ ] First token visible within 2 seconds of submit
- [ ] Submit button disabled during loading — no duplicate requests
- [ ] Response feels fast — no unnecessary waiting

**Testing**
- [ ] Curl smoke test: `curl -X POST localhost:3000/api/meal-plan -H "Content-Type: application/json" -d '{"dayDescription":"test day","budget":500}'`
- [ ] Tested: empty dayDescription → 400 error returned
- [ ] Tested: budget = 0 → handled gracefully
- [ ] Tested: very long input (300+ chars) → works or clean error
- [ ] Tested: rapid double-click submit → no duplicate API calls
- [ ] Fresh incognito tab test — no cached state affecting demo

**Accessibility**
- [ ] Tab through entire app — form → submit → results all keyboard reachable
- [ ] All form inputs have visible labels (not just placeholders)
- [ ] Result container has aria-live="polite" — updates announced to screen readers
- [ ] No console accessibility warnings
- [ ] Color contrast passes — no custom low-contrast overrides

**Infra**
- [ ] No console errors on page load
- [ ] Security headers present (check browser DevTools → Network → Response Headers)

---
<!-- Last updated: Abhirup @ PromptWars Mumbai, June 13 2026 — Challenge: Cooking To-Do List | Stack: Next.js 14 + Claude API (no DB) | Standards: Quality · Security · Efficiency · Testing · Accessibility -->
