# AI-Decision-Flow

Phase 1 scaffold: Next.js (App Router) + TypeScript, Inngest, OpenAI, and components.

Setup
1. Install dependencies:

```bash
npm install
```

2. Install runtime tools (Inngest dev server):

```bash
npx inngest-cli@latest dev
```

Environment variables
- `OPENAI_API_KEY` — your OpenAI key
- `INNGEST_EVENT_KEY` or `INNGEST_SIGNING_KEY` — for Inngest (dev can use Inngest Dev Server)

Run (dev)

```bash
npm run dev
# in a separate terminal:
npm run inngest:dev
```

Project structure
- `app/` — UI + API routes
- `components/workflow/` — React Flow canvas/nodes
- `inngest/` — functions + client
- `lib/` — types, graph helpers, OpenAI

Notes
- Shadcn UI setup requires running `npx shadcn-ui@latest init` and Tailwind setup; add later as needed.

Inngest Dev Server

Run the Inngest development server (connects to your local functions). Preferred: use the included npm script:

```bash
npm run inngest:dev
```

Or run directly with `npx`:

```bash
npx inngest-cli@latest dev
```

If `npx` is not available on your system (Windows PowerShell), you can install the CLI globally and run:

```bash
npm install -g inngest-cli
inngest dev
```

Troubleshooting
- If `npm run inngest:dev` fails because `npm`/`npx` are not found, ensure Node.js/npm are installed and on your PATH.
- To send a quick test event to your example function:

```bash
npx inngest-cli@latest send example.event --data '{}'
```

