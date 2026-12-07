# Web Development Guide — Abiodun's portfolio site

How every change to this site goes from idea to live. Sam and Nia follow it on every task; Abiodun approves at the two gates marked 🔒.

## 1. Roles

| Who | Owns | Reviews |
|---|---|---|
| **Nia** (senior frontend) | Mockups, design system, UI, interactions, accessibility | Sam's PRs that change anything visible |
| **Sam** (senior developer) | Data pipeline, build, CI, performance, deploy | Nia's PRs that touch data, build or config |
| **Abiodun** | 🔒 Mockup approval, 🔒 merge to `main` | Everything visible |

## 2. The lifecycle of a change

Every change follows these steps in order. Skipping a step is not allowed; small changes just move through them quickly.

1. **Ticket is Ready.** A Notion Task exists with a Task ID (e.g. `CCL-TASK-17`), user story, acceptance criteria, owner and due date.
2. **Brief.** Write 3–5 lines on the Task: the goal, who it's for (recruiters and hiring managers, mostly on phones), the content it shows, and what success looks like.
3. **Mockup** (section 3). Required for any new page, section or visible change.
4. 🔒 **Approval.** Abiodun approves the mockup. Record it in the Decision log ("Mockup approved: <Task ID>"). **No approval = no build.** If he asks for changes, revise the mockup, not code.
5. **Build** on a branch, from the approved mockup only (sections 5–6).
6. **Self-check** against the Definition of Done (section 9) before opening the PR.
7. **Pull request** using the template; peer review by the other developer; CI must be green.
8. 🔒 **Merge.** Abiodun merges to `main`.
9. **Release check** (section 10) on the live site.
10. **Close.** Task to Done, Agent note written, anything learned added to this guide.

Changes with **nothing visible** (CI, data pipeline, schema, dependencies) skip steps 3–4.

## 3. Mockups

**Fidelity.** High fidelity: real layout, real design tokens, real content. A mockup must look like the finished page, so approval means something.

**What to produce for every mockup:**
- Widths: **390 px** (mobile) and **1440 px** (desktop); add 768 px for layouts that change at tablet size.
- Both themes: **dark** and **light**.
- States that matter: hover, keyboard focus, empty, loading and error where they apply.
- For interactions (e.g. the architecture diagram): a short sequence of frames, or a clickable prototype, showing before, during and after.

**How to make them.** Build the mockup as static HTML using the real tokens in `src/styles/tokens.css` and real content, then screenshot it with Playwright at each width and theme. Save everything under `design/mockups/<task-id>/` with names like `home-390-dark.png`.

**How to share.** Nia hands the mockup off (section 6). Sam pushes it to a `mockup/<task-id>` branch and opens a **draft PR** titled `<Task ID> mockup: <page>` with the screenshots in the description. Nia links it on the Notion Task and posts it in Slack #general for Abiodun. Mockup PRs are never merged into `main`; close them once the build PR is merged.

**Content rules (mockups and build):**
- Real content only, from the Master CV and each project's `portfolio.json`. No lorem ipsum.
- **Repo first (standing rule, Decision 42fa417874ae81f7b549d2a547b378ca).** Before creating any portfolio document or data (portfolio.json, case-study markdown, write-ups), study the whole project repo: Terraform, pipelines, README, docs and diagrams. Only what is in the repo goes in. Leave missing values blank and list them for Abiodun; never assume a value. Numbers the repo can't hold (such as costs or test results from a real run) come only from Abiodun's own runs, with the source named.
- The site is all about Abiodun. Never mention a team, agents or colleagues.
- Project clients are labelled **Scenario brief**, never presented as real client work.
- No footer note (or any other note) about an AI team, agents or fictional clients. The "Scenario brief" label on case studies is enough.
- UK English. Short, confident, plain sentences.

## 4. Design system

- **Tokens only.** Every colour, size, space, radius, shadow and duration comes from `src/styles/tokens.css`. No raw hex values or pixel spacing in components.
- **One accent colour,** used for actions and highlights only.
- **Type:** one variable typeface plus a mono; follow the type scale.
- **Space:** 8 px grid.
- **Motion:** 150–300 ms, ease-out, `transform` and `opacity` only; everything respects `prefers-reduced-motion`.
- New tokens or components are a design decision: include them in the mockup and get them approved with it.

## 5. Code standards

- **Astro + TypeScript (strict).** Pages in `src/pages`, layouts in `src/layouts`, reusable pieces in `src/components` (PascalCase file names, typed `Props`).
- **Zero JavaScript by default.** Use an island (Svelte or Preact) only where interaction needs it, hydrated with `client:visible` or `client:idle`, never `client:load` unless it's above the fold and essential.
- **Images** through `astro:assets` (sized, modern formats, lazy below the fold). Every image and diagram has meaningful alt text.
- **Semantic HTML first:** landmarks, one `h1` per page, logical heading order, real buttons and links.
- **Links** use `import.meta.env.BASE_URL` so they work on GitHub Pages and the future custom domain.
- **Dependencies:** no new package without a Decision log entry covering why, size, licence and maintenance. Prefer the platform.
- **Third-party scripts:** none, except the approved analytics (GoatCounter).
- **Secrets:** never in the repo or client code. The site reads public GitHub data at build time with a read-only token stored as an Actions secret.

## 6. Git workflow

- `main` is protected: changes only through PRs that Abiodun merges.
- Branches: `feature/<task-id>-short-name`, `fix/<task-id>-short-name`, `mockup/<task-id>`.
- Commit messages start with the Task ID: `CCL-TASK-17: add project filter`.
- Keep PRs small: aim for under 400 changed lines; split larger work.
- **Sam is the only contributor.** Author and committer are both `Sam <362148597+sam-cypherlabs@users.noreply.github.com>`. No `Co-Authored-By`, `Claude-Session` or "Generated with/by Claude Code" lines, and no model names, in any commit, PR title, PR body or comment. Check `git log --format='%an <%ae> | %cn <%ce>%n%B' origin/main..HEAD` before every push.
- **Nia never commits or pushes.** She hands off her finished work in `/mnt/project-files/nia-handoff/<task-id>/` and sets the Task's next step to "Sam to commit". Sam reviews it for data, build and performance, commits it as himself on the task branch, opens the PR and notes on the Task that it came from Nia's work.

## 7. Pull requests

Use the PR template. Every PR includes the Task ID, a link to the approved mockup, before and after screenshots at 390 px and 1440 px, and the completed checklist. The other developer reviews; Abiodun merges.

- **Straight after opening a PR**, check the stored body with `gh api repos/cypher04/Cypher-cloud-lab-site/pulls/<n> --jq .body`. It must have no "Claude", "Generated with/by" or "Requested by" line. If it does, rewrite it, wait for the `no-attribution` run, then fetch the stored body again: an edit can re-add the footer, so check again after every edit, including the fix. The required `no-attribution` check is the backstop, not the fix.
- **GitHub Copilot** comments are advisory. Sam resolves every one on his PRs before asking Abiodun to merge (fix it or explain in the PR body) and logs lessons in `docs/kb`. Copilot never blocks a merge.

## 8. Testing

- **CI on every PR:** build, Lighthouse (mobile) with budgets of Performance 95, Accessibility 98, Best Practices 100, SEO 100, axe-core accessibility tests, link check, visual regression screenshots.
- **Core Web Vitals budgets:** LCP < 2.0 s, INP < 200 ms, CLS < 0.1. JS < 100 KB compressed per page.
- **Manual, before every visible PR:** keyboard-only pass (every control reachable, focus always visible and never hidden), a screen reader pass (VoiceOver or NVDA), reduced-motion check, and a look in Chrome, Firefox and Safari on iOS.

## 9. Definition of Done (website)

- [ ] Matches the approved mockup at 390 px and 1440 px, in both themes
- [ ] Uses tokens only; premium-feel checklist passed
- [ ] WCAG 2.2 AA: keyboard, screen reader, contrast, 24×24 px targets, reduced motion
- [ ] CI green: build, Lighthouse budgets, axe, links, visual regression
- [ ] Real content only, backed by the project repo; nothing about the team; scenarios labelled
- [ ] No new dependency without a Decision log entry
- [ ] Peer-reviewed; Abiodun merged
- [ ] Live site checked after deploy

## 10. Release and rollback

1. After merge, watch the **Deploy to GitHub Pages** workflow until it succeeds.
2. Open the live URL on a phone-sized and a desktop window; click through the changed pages.
3. Run Lighthouse against the live page; note the scores on the Task.
4. If something is broken in production: **revert the merge commit** in a PR immediately, then fix forward on a new branch. Log it as an Incident in Notion.

## 11. Keeping this guide alive

When a retro or review teaches the team something, add it here in a small PR. This guide changes only through PRs that Abiodun merges.

## 12. Knowledge base

Past website issues and gotchas live in [`docs/kb/`](kb/README.md). **Read it before you start a task, and write an entry the same day you fix something.** Issues go in `docs/kb/issues/`, how-tos and gotchas in `docs/kb/notes/`, each from its template.
