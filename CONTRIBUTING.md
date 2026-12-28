# Contributing to UrbanGrowlyst

Thanks for your interest in improving UrbanGrowlyst. This guide covers the
local setup, the checks we expect before a pull request, and how to report
issues.

## Reporting bugs and requesting features

- Search [existing issues](https://github.com/kayyp2005-bit/urbangrowlyst/issues)
  first so we don't duplicate work.
- Open a bug report or feature request using the
  [issue templates](https://github.com/kayyp2005-bit/urbangrowlyst/issues/new/choose).
- Include the commit or version, your runtime (local dev, Docker, Vercel, or
  another Node host), and the steps to reproduce. Scrub tokens and personal
  data from logs and screenshots.
- For security vulnerabilities, **do not open a public issue**. Follow the
  private disclosure process in [`.github/SECURITY.md`](./.github/SECURITY.md).

## Local development

Requires Node.js 22.12+ and npm.

```bash
git clone https://github.com/kayyp2005-bit/urbangrowlyst.git
cd urbangrowlyst
npm install
cp .env.example .env.local   # fill in Supabase + Meta credentials
npm run dev
```

Apply the SQL files in `supabase/migrations/` to your Supabase project in
order. The app starts at <http://localhost:3000>.

The MCP server is a separate package in `mcp-server/`:

```bash
cd mcp-server
npm install
npm run typecheck
npm run build
```

## Pull requests

1. Branch from the latest `main` and keep each PR focused on one logical
   change.
2. Add or update tests for behavior changes. Bug fixes should include a test
   that fails before the fix.
3. Run the checks locally before pushing:

   ```bash
   npm run test
   npm run typecheck
   npm run lint
   ```

   Run `npm run build` as well when you change routing, configuration, or
   other build-sensitive code. If you touched `mcp-server/`, run its
   `npm run typecheck` and `npm run build` too.
4. Fill in the pull request template, especially the **Test plan** section.
   Describe what you ran and what you observed.
5. Keep commit messages concise and imperative on the first line; use the body
   to explain *why* the change is needed.

## Development scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Turbopack dev server on port 3000. |
| `npm run build` | Production build (includes Next.js type checks). |
| `npm run test` | Run the Vitest suite once. |
| `npm run test:watch` | Run Vitest in watch mode. |
| `npm run typecheck` | Fast TypeScript check (`tsc --noEmit`). |
| `npm run lint` | ESLint. |
| `npm run format` | Prettier write. |
| `npm run format:check` | Prettier check mode. |

## Code style

- Keep changes consistent with the surrounding code and naming.
- Prefer focused edits over wide refactors in a bug-fix PR.
- New dependencies should be justified in the PR description.
- When changing API behavior, update the relevant file in [`docs/`](./docs).

## License

UrbanGrowlyst is released under the MIT License ([`LICENSE`](./LICENSE)). By
contributing, you agree that your contributions are licensed under the same
terms. Please keep the [`LICENSE`](./LICENSE) file intact.
