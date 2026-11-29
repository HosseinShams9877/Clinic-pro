# Phase 12 — Clinic panels implementation plan

The demo inventory, requested rules, conflicts, and baseline checks are recorded in [the panel audit](PHASE_12_PANEL_AUDIT.md). The implementation target identified from the task is `D:\New folder\clinic` (Clinic-Projects). The final demo is in the neighboring `Clinic-pro` workspace.

1. **Establish the baseline.** Capture the SaaS public route tree and protected barrels. Run `npm run build` and `npm run verify` in the writable SaaS checkout and preserve the output. Resolve the pre-existing schema line and RLS failures within the agreed migration scope. Keep existing tests and public code intact.
2. **Wire the shared login and panel gates.** Reuse server-side session creation and membership resolution. Validate the requested return path against the actor's accessible routes. Enforce panel permissions at each module read and write, scope patients by session customer ID, and return 404 for foreign records. Make seed credentials demo-only after obtaining the absent fixture identities and credentials. Keep the existing public login links functional.
3. **Map the schema and visual source.** Confirm reusable module reads and writes. Specify one cohesive migration for genuinely missing persistent fields or tables, with PostgreSQL RLS coverage. Translate demo markup and CSS into scoped panel components and catalogs. Reuse the self-hosted font, icon registry, and matching tokens. Use Server Components for reads, client components for interactive controls, and Server Actions for writes. Record every source value that has no matching project token.
4. **Ship panels in order.** Add exactly one new test file per panel experience. Run and record `npm run build` and `npm run verify` after each increment.

   | Sequence | Implementation and primary test path |
   | --- | --- |
   | 1. Doctor | `/doctor`, `/doctor/surgeries`, `/doctor/voices`, `/doctor/finance` and finance views. Cover week jump, optional mobile, required type, own data, voice limit and preview, and balance calculations. |
   | 2. Secretary | `/reception`, `/reception/appointments`, `/reception/voices` and archive. Cover two appointments from one voice, then archival without changing reception statuses. |
   | 3. Reception desk | `/reception`, `/reception/appointments`, `/reception/patient-requests`. Cover date-only and timed acceptance, rejection with reason, direct booking, and patient request disposition. |
   | 4. Accountant | `/accounting`, review, payables, history and loans. Cover subset review and the 28M → 10M paid → 18M remaining → settled flow, overpayment protection, and separate loan approval and transfer. |
   | 5. Patient | `/account`, appointments, tests, messages, loans, profile and rewards. Cover image validation, cross-customer 404, read transitions, results, appointment notification, mobile verification, and the 320 → 380 → 180 points flow. |
   | 6. Staff | `/staff`, messages, shifts, payroll, requests, profile, files and lunch. Cover permissions, overnight shift display, type-specific request data, protected documents, and the 10:00 and 14:00 Tehran boundaries. |

5. **Verify and report.** Compare each authenticated view, dialog, responsive breakpoint, and key state with the untouched demo in a browser. Check role navigation, anonymous/expired redirects, foreign patient records, permission refusals, and public bytes. Write `reports/phase-12-panels-report.md` in the SaaS checkout following its `reports/README.md`, with commands and exits, all conflicts and deviations, verified scope, deferrals, and unfinished decisions.

## Open decisions before acceptance

- **OQ-1** — Which test-only usernames and passwords should be seeded? The demo supplies no credential set.
- **OQ-2** — May panel styles use exact values already present in the final demo when the SaaS token block has no equivalent? Which requirement takes precedence when the project icon differs from the demo path?
- **OQ-3** — Does the secretary's demo-only `ثبت بیمار` button authorize independent file-code issuance? The inline scenario describes this role's surgery-request and voice workflows.
- **OQ-4** — Which source determines production loan eligibility? The demo only provides mock national-code rules.
- **OQ-5** — May the phase resolve the six existing RLS omissions and split or compact the checked-in schema as part of the one migration? Both existing gate failures otherwise block a green verification.
