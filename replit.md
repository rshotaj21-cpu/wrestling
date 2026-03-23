# Workspace

## Overview

Freestyle Wrestling Notes - a personal training tracker app for freestyle wrestlers. Tracks training sessions, sparring, techniques, competitions (with wins/losses/match records), focus/drill sessions, and has a calendar view and a full Stats analytics page.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, TailwindCSS, React Query, framer-motion, react-hook-form, date-fns

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (all routes)
│   └── wrestling-notes/    # React + Vite frontend app (at /)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Features

- **Dashboard**: Stats overview, recent sessions, upcoming competitions
- **Sessions**: Log training sessions with duration, rating, type, wentWell/needsWork notes; inline sparring creation (create + link a sparring session in the same dialog); link existing sparring sessions to a training session
- **Sparring**: Track sparring rounds, round duration, endurance/rounds ratings; linked to training sessions
- **Techniques**: Log techniques by category (takedown, scramble, etc.) with reps in sparring and success rate
- **Calendar**: Monthly/yearly calendar view with sparring rounds total, training hours (from durationMinutes), sparring hours (rounds × roundDurationSeconds), plus session counts for all types
- **Focus**: Drill timer + rep tracker for focused technique training
- **Competitions**: Track events with wins, losses, total matches, weight class, result
- **Wrestling Systems / Game Tree** (at `/game-tree`): Two tabs — "My Systems" (flowchart nodes: Attack → Opp Reacts → Counter → Finish, grouped by primary technique, filterable by category) and "AI Builder" (generates 4-6 technique chains via OpenAI GPT from a text prompt, toggle-select and bulk-save). Chain creation dialog has step-by-step UI: category cards, body position selector, technique/reaction/counter suggestions by category, live chain preview
- **S&C** (at `/strength-conditioning`): Two tabs — "Session Log" (RPE bar, conditioning details, strength tracking, optional link to a program) and "Programs" (multi-week program builder with day-by-day planner per week: toggle Mon–Sun training days, enter focus + exercises per day; set active program; programId FK stored in sessions)
- **Stats**: Analytics and YTD stats
- **1-2-1**: Coach sessions tracker
- **Goals**: Goals & gratitude tracker

## DB Schema Tables

- `sessions` - Training sessions
- `sparring` - Sparring sessions (with `sessionId` FK linking to sessions)
- `techniques` - Individual techniques
- `competitions` - Competitions with wins/losses/totalMatches
- `focus_sessions` - Focus/drill sessions
- `game_tree_entries` - Wrestling technique chains (primaryTechnique, opponentReaction, counter, followUp, notes, category)
- `strength_conditioning_sessions` - S&C sessions
- `sc_programs` - Multi-week S&C programs (name, durationWeeks, weeklyPlan JSON, isActive)
- `one_on_one_sessions` - 1-2-1 coach sessions
- `goals` - Goals and gratitude entries

## API Routes

All routes at `/api/*`:
- `GET/POST /api/sessions`, `GET/PUT/DELETE /api/sessions/:id`
- `GET/POST /api/sparring`, `GET/PUT/DELETE /api/sparring/:id`
- `GET/POST /api/techniques`, `PUT/DELETE /api/techniques/:id`
- `GET/POST /api/competitions`, `GET/PUT/DELETE /api/competitions/:id`
- `GET/POST /api/focus`, `PUT/DELETE /api/focus/:id`
- `GET/POST /api/game-tree`, `GET/PUT/DELETE /api/game-tree/:id`
- `GET/POST /api/strength-conditioning`, `GET/PUT/DELETE /api/strength-conditioning/:id`
- `GET/POST /api/sc-programs`, `GET/PUT/DELETE /api/sc-programs/:id`
- `GET/POST /api/one-on-one`, `GET/PUT/DELETE /api/one-on-one/:id`
- `GET/POST /api/goals`, `PUT/DELETE /api/goals/:id`
- `POST /api/systems/generate` — AI technique chain generator (OpenAI GPT via Replit managed proxy)
- `GET /api/stats`

## OpenAI Integration

Uses Replit AI Integrations proxy (`AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY`).
Model: `gpt-5.2`, `max_completion_tokens` (not `max_tokens`), `response_format: { type: "json_object" }`.
Client in `lib/integrations-openai-ai-server/src/client.ts`.

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/`.

### `artifacts/wrestling-notes` (`@workspace/wrestling-notes`)

React + Vite frontend at `/`. Uses React Query hooks from `@workspace/api-client-react`.

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL.

- `pnpm --filter @workspace/db run push` — push schema changes

### `lib/api-spec` (`@workspace/api-spec`)

OpenAPI spec + codegen.

- `pnpm --filter @workspace/api-spec run codegen` — regenerate clients
