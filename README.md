# TaskGuard local regression and CI exercise

This is a personal course practice framework for the supplied TaskGuard app. It was prepared to provide the working UI/API prerequisite for Assignment 11. It does not claim a prior group delivery or team-lead review. The application comes from the official AMIT Topic 8 dataset; the tests, fixtures and CI work are new AI-assisted work under the user's direction.

The supplied application behavior is preserved except for configuration: the two synthetic accounts now require environment variables instead of credential defaults, and the listener binds only to the local loopback interface. No production app or shared course service is tested.

## Run locally

Use Node 24 or later, install with `npm ci`, and install Chromium with `npx playwright install chromium`. Provide BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, MEMBER_EMAIL and MEMBER_PASSWORD in the process environment. `.env.example` lists the names only; this project does not load .env automatically.

`npm test -- --project=api` runs the API suite without installing browsers. `npm test -- --project=ui` runs Chromium. `npm run typecheck` checks TypeScript. The configuration starts the local app on port 3001 and stops it after the run. BASE_URL must stay local, normally http://127.0.0.1:3001. USE_INSTALLED_CHROME=1 is an optional local-only switch for an already installed Chrome.

Tests cover authentication guards, role-specific pages, task creation/completion/deletion and API validation. Each created task has a unique synthetic title and is cleaned up by ID. The fixtures create separate role contexts; the page object holds locators and actions while assertions stay in tests.

## Keep evidence safe

Login uses Node fetch so passwords are not entered into browser forms or recorded as Playwright action parameters. Ephemeral sessions can still appear in captured network headers. The fixture records exact redaction values only under ignored `.private/`.

After testing, run `python scripts/redact-reports.py` before sharing any report or trace. It redacts known test secrets inside trace ZIPs and the HTML report's embedded ZIP, verifies the resulting archives, and writes a count-only summary. Original artifacts stay locally under `.private/artifact-backup/`; never upload that directory. This changes secret strings only, not statuses, assertions, screenshots or timings. CI must not upload an artifact if redaction fails.

## Current state and AI use

Local checks and pipeline results must be read from saved execution records; no CI run, public report, branch rule, planted-failure diagnosis or pass is claimed before it is actually observed. AI drafted this framework and will operate the tools. The assignment's AI check and any wider AI use will be disclosed accurately. No independent human review is claimed.
