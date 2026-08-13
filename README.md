# AI Decision Flow

Visual YES/NO decision workflows. Edit a graph in the browser, persist it locally, then run it through Inngest + OpenAI.

## Setup

Stay in this repo (`AI-Decision-Flow`). From the project folder:

```bash
npm install
cp .env.local.example .env.local
```

Fill `.env.local`:

| Variable | Required | Notes |
| --- | --- | --- |
| `OPENAI_API_KEY` | For real AI branches | Without it, a local keyword fallback still walks the example tree |
| `INNGEST_DEV` | Dev | Set to `1` so the SDK uses the Inngest Dev Server |
| `INNGEST_EVENT_KEY` / `INNGEST_SIGNING_KEY` | Cloud only | Leave empty when using the Dev Server |

## How to run

Two terminals:

```bash
npm run dev
```

(`npm run dev` uses webpack. Turbopack currently fails to load Tailwind's native CSS bindings on this Windows setup.)

```bash
npm run inngest:dev
```

- UI: http://localhost:3000
- Inngest Dev Server: http://localhost:8288 (should show `run-workflow` connected to `/api/inngest`)

## Demo steps

1. Open the UI. You should see **Start → Support / Sales**.
2. Confirm Inngest Dev Server lists the `run-workflow` function.
3. Keep the sample input (`I need help with my account`) and click **Start**.
4. Watch the current node highlight, YES/NO colors, animated edges, and the logs panel.
5. Reload the page — the graph is still there (`localStorage`).
6. **Export JSON** / **Import JSON** (or use `sample-run.json`) to move a workflow.

Expected path for the sample: Start (`Is this a support request?`) → **YES** → Support.

## Project structure

- `app/` — UI + API routes (`/api/workflow/run`, `/api/workflow/status`, `/api/inngest`)
- `components/workflow/` — React Flow canvas and Decision nodes
- `components/ui/` — Shadcn-style UI primitives
- `inngest/` — client + functions
- `lib/` — graph helpers, types, OpenAI, run store

## Editor rules

- Pan/zoom the canvas. Add / delete Decision nodes (title + prompt).
- Each node has one **YES** (green) and one **NO** (red) source handle.
- Validation: exactly one start (no incoming edge), max one YES and one NO out-edge per node.
- Execution stops on a leaf, a missing matching edge, or invalid model output.
