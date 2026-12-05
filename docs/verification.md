# Verification

How this project is tested, and the traps that make test results lie.

There is no test-runner dependency. Verification is a set of plain scripts that drive
**real server actions over the no-JavaScript progressive-enhancement path** — the same
requests a browser with JS disabled would send. That choice is deliberate: it exercises
validation, authorization, and the redirect chain end to end, and it is the only way to
prove the no-JS path still works, which the enrollment funnel promises.

## Running everything

```bash
# Terminal 1 — server pointed at the TEST database
npm run dev:test

# Fixture accounts the product cannot create yet, and a clean limiter.
# Run this BEFORE EVERY suite run — see the rate-limit trap below.
npm run seed:test-fixtures -- --clear-rate-limits

# Terminal 2
npm run check:email                          # no server or database needed
npm run check:reset-email                    # likewise
E2E_ADMIN_PASSWORD='...' npm run e2e         # every harness
```

Individual harnesses run standalone — each seeds its own fixtures:

```bash
E2E_ADMIN_PASSWORD='...' node scripts/e2e/verify-promote.mjs
```

Plus the static gates, which catch more than they look like they do:

```bash
npm run typegen     # regenerate PageProps/LayoutProps — run FIRST after adding a route
npm run typecheck
npm run lint
npm run build       # must pass with .env.local ABSENT (see the env trap below)
```

## What each script covers

| Script | Proves |
|---|---|
| `scripts/check-school-email.ts` | The school email rule, with no database. Edge cases a worked example leaves open. |
| `scripts/check-reset-email.ts` | The reset email renders in all three locales, carries the link in **both** HTML and plain text, declares the right `lang`, leaks no raw message key, and escapes a URL containing markup. No database, no server. |
| `scripts/e2e/verify-enroll.mjs` | The eight-step funnel, all 8 acknowledgments enforced, honeypot, minimum fill time, signature intent, no student name on the confirmation page. |
| `scripts/e2e/verify-bugfix.mjs` | The two bugs reported from production: autofill-triggered honeypot rejection, and sibling carry-over. Includes what must NOT carry over. |
| `scripts/e2e/verify-admin.mjs` | Application review, the status machine, countersignature, promotion, all four record templates, and every authorization boundary including cross-family scope. |
| `scripts/e2e/verify-promote.mjs` | The promote trap, school ID assignment, school email generation and mailbox status. |
| `scripts/e2e/verify-agreement.mjs` | The printable executed agreement renders with its evidence envelope and refuses unauthorized readers. |
| `scripts/e2e/verify-notifications.mjs` | Family status emails — and the two milestones that must NOT send. Inspects the email queue for template ids and stored locales. |
| `scripts/e2e/verify-language.mjs` | The language toggle driven with no JavaScript, plus the `returnTo` redirect guard. |
| `scripts/e2e/verify-translate.mjs` | The language lens endpoint: origin/length/locale guards, the agreement refusal, and the cache. |
| `scripts/e2e/verify-password-reset.mjs` | Reset and change-password: enumeration resistance asserted by string equality, single-use / expiring / purpose-bound tokens, and the `sessionEpoch` bump that evicts sessions created before the reset. |
| `scripts/e2e/verify-homeschool.mjs` | Read-only (GETs only). Homeschool+ copy (short and full name, since 2026-12-05): new price ($19.95 / $10), a link to the app's sign-up (`app.vaschool.org/enroll`, with the UTM tags the app uses to attribute the sign-up to this site — asserted key by key, with the printed address kept short) and **no** app-login link inside `<main>`, no Taekwondo promise, no form on `/homeschool`. Also checks `/`, `/tuition`, `/admissions`. Header/footer legitimately link the login for enrolled families, so the login check is scoped to `<main>` (it failed on the whole page before 2026-11-09). That `/homeschool` is static is checked in the build table (○), not here. |
| `scripts/check-agreement-hash.ts` | Pins the SHA-256 of **every** agreement version (Iowa `2026-08-01`, national `2026-11-09-national`) so no change to signed wording can pass unnoticed. See `agreement-versions.md`. `verify-enroll.mjs` also walks a full **Texas** agreement (national wording, missing-state rejection). |

## The database rule

**Point local work at `va_school_test`.** `.env.local` sets `MONGODB_DB=va_school_test`,
and `npm run dev:test` forces it regardless.

This is not hygiene, it is a scar. A destructive test helper was once run against the
**live** database and destroyed a real family's enrollment application. The audit log
proved it happened but holds no PII by design, so it was unrecoverable.

Consequences now baked in:

- `scripts/seed-test-fixtures.ts` **hard refuses** any database not named
  `va_school_test`. Not a warning, not a `--force` flag. The check is on the resolved
  database name, because `NODE_ENV` says nothing about which cluster the URI points at.
- The e2e harnesses **refuse any non-localhost `E2E_BASE_URL`**. They create applications
  and students; pointed at production they would write fixtures into real records.
- Never write an unconditional `deleteMany({})`. If a helper needs to clear data, scope
  it to fixture-shaped documents and assert the database name first.

## Trap 1 — a harness that reads "the first id on the page" will lie to you

This cost real time, twice, and produced five confident false failures.

The admin harness used to grab the first `/admin/applications/<id>` match on the list
page, then assert on fixture values like `Peanut allergy`. That works exactly once.
Afterwards:

- Running any other harness first put a **newer** application at the top, so the
  assertions ran against a different record and failed for reasons that had nothing to
  do with the code.
- Worse, the harness **mutated** whichever record it grabbed — advancing its status,
  countersigning it, promoting it.
- The student roster had the same flaw one layer down, so `School ID shows as unassigned
  initially` failed against a student that a previous run had already given an ID.

**Every harness now seeds its own fixture and every fixture value is unique per run**
(`Date.now().toString(36)`), and ids are resolved by proximity to that unique name rather
than by position. Preserve both properties.

Note the two admin tables disagree on layout, which is why the id lookup searches both
directions: the student roster wraps the name in its link (id **before** the name), while
the applications table puts a trailing "Review" link in the last cell (id **after**).

## Trap 2 — partial unique indexes make fixed fixtures unrepeatable

`students.schoolId` and `students.schoolEmail` both carry **partial unique** indexes.
So a fixed fixture cannot be re-promoted:

- The second student with the same name and birthday correctly collides on the email and
  resolves to `lily16v13.2@vaschool.org`.
- The same school ID cannot be assigned twice at all.

This is why the canonical email example is asserted in `check-school-email.ts` — no
database, nothing to collide with — while the e2e harness proves only the *wiring*
(promotion generates an address, stores it, marks it pending).

## Trap 3 — `next build` then `next dev` in the same tree gives spurious 404s

Running `npm run build` and then `next dev` leaves dev reading a partial manifest.
Symptom: `/` returns 200 and **every other route 404s**, which reads exactly like a
catastrophic routing regression.

```bash
rm -rf .next && npm run dev
```

If routes 404 in dev but the production build lists them, this is the cause. Check the
build output first — it enumerates every route it compiled.

## Trap 4 — the build must pass with no `.env.local`

Vercel builds with no `.env.local`, and an eager `zod` parse of the environment at module
scope runs during page-data collection, failing the build with a missing `SESSION_SECRET`.
`lib/env.ts` therefore validates **lazily** behind a Proxy.

Regression test: `npm run build` must succeed with `.env.local` renamed away.

## Trap 5 — driving server actions by hand needs four fields, verbatim

A form post to a server action must carry, exactly as rendered:

```
$ACTION_REF_<n>      (empty value)
$ACTION_<n>:0        the action id       — VERBATIM
$ACTION_<n>:1        the bound arguments — VERBATIM
$ACTION_KEY          — omitting this makes the action silently not execute
```

Rebuilding the bound reference instead of echoing it only appears to work when the form
is first on the page. Omitting `$ACTION_KEY` produces a 500 with a suspiciously short
`application-code` time and a "Connection closed" message — the action never ran.

`findForm()` in each harness captures all four. Reuse it rather than reinventing it.

**There are TWO wire formats, and knowing only one costs an afternoon.** The four fields
above are what a BOUND action emits (`saveEnrollmentStep.bind(null, slug)`). An action
passed directly — `action={setLanguageAction}` — emits something else entirely:

```
$ACTION_ID_<hash>     one hidden input, EMPTY value; the NAME is the identifier
```

Searching for `$ACTION_REF_` on a page whose form uses the direct shape finds nothing, and
the failure reads exactly like "the component did not render".

**Never hardcode the action index, and never rebuild the id field.** `verify-enroll.mjs`
did both: it looked for `$ACTION_1:0` and reconstructed it as
`JSON.stringify({ id, bound: "$@1" })`. Adding the language toggle to `/enroll` shifted the
wizard form to `$ACTION_2` and every step broke at once. Discover the index from
`$ACTION_REF_(\d+)`, echo the values verbatim, and skip forms belonging to other actions
(the toggle is identifiable by its `returnTo` field).

## Trap 8 — `npm run dev:test` and `spawn EINVAL` on Windows

Symptom, with nothing else in the output:

```
Error: spawn EINVAL
  errno: -4071, code: 'EINVAL', syscall: 'spawn'
```

Node 18.20.2 / 20.12.2 / 22 hardened `child_process.spawn` (CVE-2024-27980) so it
refuses to launch `.bat` and `.cmd` files without `shell: true`. `dev:test` spawned
`npx.cmd`, so it broke on Windows the moment Node was updated — and the error names
neither npx nor Next, which is why it reads like a corrupted install.

The fix was **not** `shell: true`, which would hand the arguments to `cmd.exe`. It
spawns Next's JavaScript entry point directly with the current Node binary:

```js
spawn(process.execPath, [require.resolve("next/dist/bin/next"), "dev"], …)
```

No `.cmd`, no shell, and it behaves identically on macOS and Linux.

If you hit this in another script, look for `npx`/`.cmd` in a `spawn` call before
suspecting anything else.

## Trap 7 — "does not leave the site" is not the same as "is safe"

`verify-language.mjs` asserted that a crafted `returnTo` did not redirect off-site. It
passed for `/enroll/../admin` — which never leaves the origin, and which a browser
**normalises to `/admin`**, defeating the funnel-scoped allowlist entirely.

The assertion was too weak, so it certified the bug. A redirect target is safe here only
if it is same-origin, under `/enroll`, and contains no traversal left for the browser to
resolve — including percent-encoded (`%2e%2e`) forms. Both the guard in
`lib/actions/language.ts` and the assertion now check all of that.

The general lesson: when testing a guard, assert the property you actually want, not the
absence of the most obvious violation.

## Trap 6 — the suite exhausts its own rate limits

The public enrollment submit is capped **per IP per hour** and **per guardian email per
day**. A full suite run makes five real submissions from one address, so running it twice
in an hour trips the limiter and the later harnesses fail with:

> We have received several submissions from your connection recently. Please wait a little
> while, or call the school and we will help directly.

That is **the app working correctly**, reported as a test failure. It cost real time to
diagnose, because a rejected server action returns `200` with the form redisplayed — the
status alone says "refused" without saying why.

Two mitigations, both now in place:

- `npm run seed:test-fixtures -- --clear-rate-limits` resets the counters. Safe: every
  `rateLimits` document carries a TTL and would expire on its own, so nothing is a record
  of anything. Deliberately opt-in, so it cannot silently mask a limiter regression.
- Every harness uses a **per-run guardian email** (`promote-test+<run>@example.com`), so
  the per-email daily cap cannot accumulate across runs.

Each harness also now prints the server's own error text via `serverError()` when a
submit is refused. If you add a harness that submits, use it — never report a bare
`status=200`.

## Trap 8 — a limiter that touches the database can take the page down with it

`/api/translate` documents an invariant at the top of the file: *this feature degrades, it
never fails the page.* The harness caught it breaking that promise on the first real
outage — an Atlas connection timeout threw straight out of `consumeRateLimit`, past the
route, and returned a **500 on a marketing page**. Every model call, cache read and cache
write was carefully wrapped; the rate limiter was not, because a limiter reads like control
flow rather than I/O.

Both limiters (per-IP in the route, the global spend cap in the service) are now wrapped,
and both **fail closed**: when the counter cannot be read, the model is not called. The
global cap is the only control that actually bounds the bill, so spending money without
being able to count it is the wrong side to fail on. The reader sees the English original.

Two general lessons, and the second is the one that keeps biting:

- Anything that talks to the database is I/O and can fail, including the code that exists
  to protect you.
- **An invariant that depends on every callee keeping its own promise is one refactor away
  from being false.** The route now carries a final `try/catch` backstop even though
  `translate()` is written never to throw.

## Trap 9 — `hidden` controls paint, not mounting

The language lens was placed in the header twice: once inside the desktop nav (`hidden
lg:flex`) and once beside the mobile trigger (`lg:hidden`). Exactly one is ever *visible*,
so the header looked right at every width. Both were **mounted**, and the lens reaches
outside its own subtree — it attaches a delegated `click` listener to `<main>`.

So one click ran two handlers. `reveal()` inserts its panel synchronously and then awaits
the translation, so the first handler inserted the panel and the second saw a panel already
there and treated the click as a toggle, removing it. Appear and vanish inside a single
tick. The report was **"it doesn't recognize the paragraph clicks"** — which sends you
looking at the listener, the selector, and the scan root, none of which were wrong.

Three things to take from it:

- **A component that touches global state — `document` queries, listeners on shared nodes,
  timers, `body` classes — must be mounted once and styled responsively.** Never duplicated
  per breakpoint. Responsive *visibility* is not responsive *mounting*.
- **A symptom of "nothing happens" can be two things happening.** Idempotence was the
  missing property, not correctness. `reveal()` now holds a `WeakSet` of in-flight targets
  so a second dispatch is dropped rather than inverted, and only a deliberate gesture is
  allowed to close a panel.
- **Assert on the count, not the presence.** The old check asked "is the control in the
  header?" and passed throughout, because one *was*. `verify-translate.mjs` now asserts
  `title="Translate"` appears **exactly once** in the HTML.

The same bug hid a second, unrelated one: `MIN_CHARS = 25` was applied to headings too, and
this site's headings are short by design — "Who teaches here" is 16, "Four pathways" 13,
"Funding" 7. Headings were in the selector and filtered out one line later, so *no heading
on the site had ever been translatable*. Headings now have their own floor of 4. Worth
remembering that one visible failure can mask another with the same symptom.

## A finding worth knowing: middle names change the school email

The rule is *first name + day of birth + first letter of last name + 2-digit year*.
Implemented as stated, everything after the given name is the surname — so a **middle
name supplies the initial**:

| Legal name | Born | Address |
|---|---|---|
| Lily Von Der Becke | 16 Mar 2013 | `lily16v13@vaschool.org` ✅ the school's example |
| Mary Jane Watson | 31 Dec 2009 | `mary31j09@vaschool.org` — **J from Jane**, not W |

This is correct for `Von Der Becke` (initial `V`, from the first surname token) and
surprising for anyone entered with a middle name. If the school wants surname-initial to
mean the *final* token, that is a one-line change in `lib/school-email.ts` — but it would
then produce `B` for Von Der Becke and break their stated example. Ask before changing.

Mononyms produce `null`, and callers must handle it rather than invent a letter.

## Current status

Last full run — all five harnesses green in a single `npm run e2e`, **134 checks**, plus
17 in the database-free email check:

| Suite | Result |
|---|---|
| `check:email` | 17 / 17 |
| `check:reset-email` | 23 / 23 |
| `check:agreement` | Iowa pinned at `2308d0e0…` (unchanged), national at `067a373d…` (2026-11-09) |
| `verify-enroll` | 20 / 20 |
| `verify-bugfix` | 28 / 28 |
| `verify-admin` | 45 / 45 |
| `verify-promote` | 24 / 24 |
| `verify-agreement` | 17 / 17 |
| `verify-notifications` | 24 / 24 |
| `verify-language` | 35 / 35 |
| `verify-translate` | 16 / 16 (1 skipped without `ANTHROPIC_API_KEY`) |
| `verify-password-reset` | 28 / 28 |
| typecheck · lint · build | clean; the 18 static marketing pages remain `○` |

**212 checks across 8 harnesses**, green from an emptied database.

The build's `○` / `ƒ` column is a real assertion, not decoration: the language cookie is
read in `app/(marketing)/enroll/layout.tsx` rather than the root layout precisely so the
marketing pages stay static. If they ever appear as `ƒ`, a cookie is being read too high in
the tree.

### Run of 2026-11-09 (state-versioned agreement)

All 11 harnesses green from `npm run e2e`, **303 checks**: errors 22, enroll 35 (incl. the
Texas/national walk and missing-state rejection), bugfix 28, admin 45, promote 24,
agreement 17, notifications 24, language 35, translate 18 (+2 skipped, no
`ANTHROPIC_API_KEY`), homeschool 27, password reset 28. Stored records confirmed:
IA → `2026-08-01` / `2308d0e0…`, TX → `2026-11-09-national` / `067a373d…`.

Windows notes from that run: port 3000 may be taken — run `next dev -p <port>` with
`E2E_BASE_URL` and `NEXT_PUBLIC_SITE_URL` set to match (the translate origin guard
compares against it).

## What is NOT covered

Be honest about the gaps rather than implying a green run means more than it does.

- **No browser is involved.** Client-side JS, the React Compiler output, hydration, and
  focus management are unverified by these scripts. The no-JS path is what is proven.
- **No visual or accessibility regression testing.** Contrast ratios in
  `design-system.md` are design targets checked by hand, not asserted.
- **Email delivery is not exercised** against Resend. The failure path (application still
  saves, `emailStatus: 'failed'`) is what matters and is covered by the admin view.
- **No load or concurrency testing.** Idempotency is checked with a rapid double submit,
  not with genuine parallelism.
- **`/portal` is still in the tree** and still covered by the admin harness's scope
  checks, even though the app is intended to be enrollment-only. See the division of
  intent on `dailyApp` in `lib/site.ts`.
