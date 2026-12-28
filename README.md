# UrbanGrowlyst

**Self-hosted WhatsApp CRM for growing teams.** Shared inbox, contacts, sales
pipelines, broadcasts, automations, and AI replies on the official WhatsApp
Business API.

[![CI](https://github.com/kayyp2005-bit/urbangrowlyst/actions/workflows/ci.yml/badge.svg)](https://github.com/kayyp2005-bit/urbangrowlyst/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-violet.svg)](./LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ecf8e?logo=supabase)](https://supabase.com)

UrbanGrowlyst gives a team one place to manage WhatsApp conversations,
customers, campaigns, and follow-up. It runs on your own Supabase project and
your own Meta WhatsApp Business app, so your data, domain, and branding stay
under your control.

## What you get

- **Shared inbox** on the official WhatsApp Business API — multiple agents on
  one number, per-conversation assignment, status, notes, and a contact panel.
- **Contacts, tags, and custom fields** with CSV import, deduplication, and
  consent tracking.
- **Sales pipelines** (Kanban) with deals linked to conversations.
- **Broadcasts** using Meta-approved templates, delivery and read tracking,
  per-recipient variables, and safety limits.
- **No-code automations** — triggers for inbound messages, new contacts,
  keywords, or schedules; conditions, waits, tags, and webhooks in a visual
  builder.
- **AI reply assistant** — bring your own OpenAI or Anthropic key (stored
  encrypted). Generate one-click drafts in the inbox, or run an auto-reply bot
  with a per-conversation cap and clean human handoff. Add a **knowledge base**
  for answers grounded in your own content.
- **Real-time dashboard** — response times, daily volume, pipeline value, and
  an activity feed across modules.
- **Team accounts** — invite teammates by link, assign roles
  (owner / admin / agent / viewer), and transfer ownership.
- **Agency console** — manage multiple client workspaces from `/agency`,
  including account status, billing, payments, and password resets.
- **Public REST API** (`/api/v1`) with scoped, revocable API keys
  (`ug_live_…`). See [docs/public-api.md](./docs/public-api.md).
- **MCP server** — drive your CRM from Claude, Cursor, and other AI assistants
  over the [Model Context Protocol](https://modelcontextprotocol.io). See
  [docs/mcp.md](./docs/mcp.md) and [`mcp-server/`](./mcp-server).
- **Production-minded security** — AES-256-GCM token encryption, row-level
  security on every table, HMAC-signed webhooks, CSP, rate limiting, and
  sending guardrails.

## Quick start

Requires **Node.js 22.12+**.

```bash
git clone https://github.com/kayyp2005-bit/urbangrowlyst.git
cd urbangrowlyst
npm install
cp .env.example .env.local   # fill in your Supabase + Meta credentials
npm run dev
```

Open <http://localhost:3000>. You will be redirected to `/login` (or
`/dashboard` if already signed in).

1. Create a Supabase project and apply the SQL files in
   `supabase/migrations/` in order.
2. Fill in `.env.local` using the comments in `.env.example` as a guide.
3. Connect your WhatsApp Business number under **Settings → WhatsApp**.

The UI ships in English, Korean, Brazilian Portuguese, and Spanish. Set
`NEXT_PUBLIC_APP_LOCALE` to `en`, `ko`, `pt`, or `es` in `.env.local`
(catalogues live in `messages/`).

### Docker

Container builds and Docker Compose are covered in
[docs/docker.md](./docs/docker.md).

### Deployment

UrbanGrowlyst runs anywhere Node.js 22 runs — a VPS, Docker, Vercel, Railway,
or another Node host. Make sure `NEXT_PUBLIC_SITE_URL` is set to the public
URL of your deployment so invite links and auth redirects point at the right
domain.

## Documentation

- [Public API reference](./docs/public-api.md) — authentication, scopes,
  endpoints, and signed webhooks.
- [MCP server](./docs/mcp.md) — connect AI assistants to your CRM; source is
  in [`mcp-server/`](./mcp-server).
- [Several WhatsApp Business Accounts on one deployment](./docs/multi-waba.md)
- [WhatsApp connection troubleshooting](./docs/whatsapp-connection-troubleshooting.md) —
  what each save error means and which Meta code to quote to support.
- [Auth emails](./docs/auth-emails.md) — Supabase redirect URLs and custom
  SMTP so confirmation and reset links return to your domain.
- [Docker](./docs/docker.md) — image build, Compose, and runtime notes.
- [AI model fallback and pre-written replies](./docs/ai-fallback.md) — how the
  assistant handles provider failures and canned responses.

## Stack

- **App** — Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4.
- **Data** — Supabase (Postgres, Auth, Storage, RLS).
- **WhatsApp** — Meta Cloud API (official WhatsApp Business API).
- **Tests** — Vitest.

## Development

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Turbopack dev server on port 3000. |
| `npm run test` | Run the Vitest suite. |
| `npm run typecheck` | Run `tsc --noEmit`. |
| `npm run lint` | Run ESLint. |
| `npm run build` | Production build. |
| `npm run format` | Format with Prettier. |
| `npm run format:check` | Check formatting without writing. |

The MCP server is a separate package:

```bash
cd mcp-server
npm install
npm run build
npm run typecheck
```

## Contributing

Bug reports and focused pull requests are welcome. Open an issue or PR using
the templates in [`.github/`](./.github), and read
[`CONTRIBUTING.md`](./CONTRIBUTING.md) first.

Please report security vulnerabilities privately through
[GitHub Security Advisories](https://github.com/kayyp2005-bit/urbangrowlyst/security/advisories/new).
See [`.github/SECURITY.md`](./.github/SECURITY.md).

## License

[MIT](./LICENSE).
