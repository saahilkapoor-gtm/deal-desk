# Deal Desk: AI sales call coach

**[Try the live demo](https://saahilkapoor-gtm.github.io/demos/deal-desk/)** (no login, made-up data, saved only in your browser)

The live demo is a separate browser version of the idea: set it up for your company, add prospects, and get battle cards, call prompts and summaries from templates and keyword rules. Where something is labelled AI (a suggestion for what to say during a call, and a second write-up and follow-up email after it), a small open model run on Cloudflare writes it, with the keyword rules as the fallback. The app in this repo is described below.

![Screenshot of the live demo](https://saahilkapoor-gtm.github.io/images/deal-desk.png)

A web app that helps B2B reps before, during and after a call: coaching cards, AI-generated battle cards and post-call summaries, powered by Claude.

## Features

- Prospect profiles
- Product context that feeds the AI
- AI-generated battle cards
- Call workspace with coaching cards
- Post-call summaries
- Dashboard

## Run it locally

You need a [Clerk](https://clerk.com) app (sign-in) and an [Anthropic](https://console.anthropic.com) API key, plus Node.js 22.9+, [pnpm](https://pnpm.io/installation) and PostgreSQL (Docker Compose file included). Unix shell (macOS, Linux, or WSL).

```bash
git clone https://github.com/saahilkapoor-gtm/deal-desk.git
cd deal-desk
pnpm install
docker compose up -d
cp .env.example .env    # fill in your keys
pnpm db:push
pnpm dev
```

Open http://localhost:5173. The API runs on port 8080.

> Status: the project installs and builds from a fresh clone. It was originally built on Replit using Replit's managed AI and sign-in services, and the AI features have not been tested outside Replit yet.

## Tech

TypeScript, React, Vite, Tailwind CSS, Express 5, PostgreSQL with Drizzle ORM, Clerk, Anthropic, pnpm workspaces.

## License

[MIT](LICENSE)
