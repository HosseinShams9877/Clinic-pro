# Panel UX fix report

December 1, 2026 · Clinic-pro

## Changes and verification

The build and API checks finished. Chrome verification stopped when Computer Use received Escape, before the panel flows could be exercised. The table records the checks that ran. Browser interaction, screenshot parity, and the 320 px layout remain unverified.

| # | Fix | What changed | Files changed | Verification |
|---|---|---|---|---|
| 1 | Doctor surgery selector | Both calendar entry points use a searchable Persian combobox with keyboard selection. A configured doctor catalog takes precedence. An empty catalog uses five labels from the final demo until the clinic supplies its list. | `SurgeryTypeSelect.tsx`, `AppointmentForm.tsx`, `SurgeryCalendar.tsx`, `DoctorWorkspace.tsx`, `doctor/services/read.ts`, `default-surgery-types.ts`, `styles/panels/index.css` | The running build returned five choices for the seeded doctor. Search, keyboard selection, and display were reviewed in source. |
| 2 | Doctor voice upload button | The upload form uses the demo’s block layout and right-aligned footer in RTL. The submit button inherits the demo’s compact 4 px vertical and 11 px horizontal padding, 8 px radius, and solid button weight. | `DoctorWorkspace.tsx`, `styles/panels/index.css` | Compared selectors and values with the final demo’s `doctor.js` and `doctor.css`. |
| 3 | Doctor voice success toast | A shared toast hook dismisses success after 3,000 ms. The doctor header is keyed to the active section, so navigation unmounts the notice and cancels its timer. The doctor booking toast also uses the shared hook. | `PanelToast.tsx`, `DoctorWorkspace.tsx`, `SurgeryCalendar.tsx` | Reviewed timer and navigation cleanup in source. |
| 4 | Doctor voice tabs and deletion | The selected tab uses the demo’s pressed styling. Doctors can confirm removal of an archived voice or an unclaimed pending voice with no linked booking. Removal hides the voice and audio from both panels and retains the underlying records and booking links. | `DoctorVoices.tsx`, `styles/panels/index.css`, `doctor/schemas/actions.ts`, `doctor/services/mutations.ts`, `doctor/types/index.ts`, `panels/schemas/request.ts`, `panels/services/{clinical-records,read,workflows}.ts`, `prisma/schema.prisma`, both migrations | API regression tests verified ownership, pending and archived eligibility, retained bookings, and file access revocation. The active-tab styling was reviewed in source. |
| 5 | Doctor finance details | The balance and settled lists expose a dedicated `جزئیات` control. The dialog uses the demo’s share metrics, covered-operations and payments tables, and empty-payment state. The source is the doctor’s ledger records. | `DoctorFinance.tsx`, `doctor/lib/finance.ts`, `panels/services/views.ts` | Compared with the demo’s `finance.js` and `finance.css`. The running build returned a share with linked surgeries and payments. |
| 6 | Secretary dashboard completion | The dashboard now offers `پایان رسیدگی و بایگانی` after a linked booking. Confirming `بایگانی` archives the voice and opens the archive view. | `VoiceQueue.tsx`, `secretary/services/mutations.ts` | API regression tests verified rejection before a linked booking and persistence after one exists. |
| 7 | Secretary voice actions | The labeled `عملیات` dropdown offers details, play/pause, and archive or reopen. The primary booking button stays in the same row and focuses the form. The demo’s arrow toggles the details directly, so the requested dropdown expands that behavior using the same panel styles. | `VoiceQueue.tsx`, `styles/panels/index.css` | Compared row actions with the demo’s `office.js`. Reviewed keyboard dismissal and focus in source. |
| 8 | Secretary doctor preselection | Only active assigned doctors appear. A single assignment is preselected. The assignment also scopes linked voice reads, audio, booking, and archive writes on the server. | `AppointmentForm.tsx`, `secretary/services/{read,mutations}.ts`, `panels/services/{booking-access,clinical-records,mutations,read}.ts`, `prisma/schema.prisma`, both migrations, `panels-seed.mjs` | API tests and local HTTP verified one visible doctor and rejection of booking or voice access outside assignments. Preselection was reviewed in source. |
| 9 | Voice and booking codes | The UI displays stable Persian-digit codes prefixed `و-` for voice and `ج-` for bookings and surgeries. Codes derived from existing record IDs use ten digits. Existing short numeric voice codes retain their digits. The database IDs remain the identifiers used by mutations and relationships. | `panels/services/{record-code,clinical-records,views}.ts`, `DoctorVoices.tsx`, `DoctorFinance.tsx`, `SurgeryList.tsx`, `SurgeryCalendar.tsx`, `VoiceQueue.tsx`, `voice-archive.ts`, `PaymentHistoryDialog.tsx` | API tests and local HTTP verified the code format. Codes are for display and search, with no uniqueness guarantee for the truncated hash. |
| 10 | Reception surgery selector | Doctor selection enables the shared combobox for that doctor’s catalog and clears any prior surgery choice. A doctor with an empty catalog yields an unavailable field. The API checks catalog membership on submission. | `AppointmentForm.tsx`, `SurgeryTypeSelect.tsx`, `SurgeryCalendar.tsx`, `panels/services/{clinical-records,mutations}.ts`, `prisma/schema.prisma`, both migrations, `panels-seed.mjs` | API tests and local HTTP used two doctors with different catalogs. The wrong doctor/type combination returned 400 and the correct one created a confirmed booking. |
| 11 | API inventory | Checked every current panel write from the React Query client through the Zod action union and service dispatcher. Checked file reads and inventoried all public API handlers. | `panels/schemas/request.ts`, `panels/services/workflows.ts`, `booking-access.test.ts`, this report | All nine API routes appeared in the build. Local HTTP exercised panel authentication, snapshots and restrictions. See the route table and gaps below. |

## API inventory

There are nine `route.ts` files under `src/app/api`. The shared panel handler bundles 19 action values behind one authenticated POST. It validates the action and delegates to the role’s service. The React Query mutation client refreshes the relevant role snapshot from the response.

| Route | Methods | Status and scope |
|---|---|---|
| `/api/panels` | GET, POST | Implemented. Authenticated role snapshot and validated panel actions listed below. |
| `/api/panels/files/[id]` | GET | Implemented. Authorized reads for voices, referral attachments, ready patient lab files, payslips, personnel documents, and circulars. |
| `/api/status` | GET | Implemented. Public service availability. |
| `/api/loan/inquiry` | POST | Implemented. JetPay credit inquiry. |
| `/api/loan/send-otp` | POST | Implemented. JetPay purchase OTP dispatch. |
| `/api/loan/verify` | POST | Implemented. JetPay OTP and purchase verification. |
| `/api/loan/confirm` | POST | Implemented. JetPay purchase confirmation. |
| `/api/loan/status` | GET | Implemented. JetPay transaction status lookup. |
| `/api/loan/transactions` | GET | Implemented. JetPay transaction list lookup. |

The six public loan routes were verified by the existing automated suite. The local run made no live JetPay transactions. Session endpoints are implemented as `GET /login`, `POST /login`, and `POST /login/logout` outside `src/app/api`.

| Panel action values | Status |
|---|---|
| `book`, `decide` | Implemented. Doctor and secretary bookings, direct reception booking, and reception confirmation, rejection, and completion. |
| `voice`, `archiveVoice`, `deleteVoice` | Implemented. Doctor upload and removal, and secretary archive and reopen. |
| `scheduleReferral` | Implemented. Reception schedules a patient appointment request. |
| `share`, `payments`, `loanDecide` | Implemented. Accounting share registration, ledger payments, and loan review and deposit recording. |
| `referral`, `loanCheck`, `loanApply`, `survey`, `reward` | Implemented. Patient referral upload, panel loan check and application, survey, and rewards. |
| `readMessage`, `staffRequest`, `lunch` | Implemented. Read status for patient and personnel messages, personnel requests, and lunch selection. |
| `mobileStart`, `mobileConfirm` | Implemented for explicitly enabled local SQLite tests. Production SMS delivery is missing and the actions return HTTP 503 outside that test mode. |

An admin panel, admin role, and settings or access-management routes are missing. A future `/panel/admin` and admin service can use the existing Route Handler and service boundaries to manage user access, doctor-secretary assignments, and surgery catalogs. The demo-only standalone patient-registration flow also has no corresponding control or endpoint in the current secretary panel.

## Database and rollout

The PostgreSQL and SQLite migrations are additive. They create assignment and catalog tables and add a voice removal timestamp. Existing secretary bookings and explicitly assigned voices supply the assignment backfill. In a clinic with one active doctor, existing active secretaries with no recorded assignment receive that doctor. With multiple doctors, a secretary without recorded relationships starts with no doctor access. Catalog entries are backfilled from completed surgeries and can be replaced by the clinic’s curated catalog. The seed script sets up the same relations for demo accounts.

Both a fresh SQLite database and an existing SQLite test database accepted the migration. The existing test database was restored from its pre-run copy. PostgreSQL migration execution and deployment remain pending. Existing application database files, login code, password hashes, and sessions were preserved. The build, seed, and HTTP smoke check used a separate SQLite fixture.

## Test results and repository preservation

| Check | Observed result |
|---|---|
| `npm run typecheck` | Passed, exit 0, zero TypeScript diagnostics. |
| `npm test` | Passed, exit 0. **57 of 57 files, 385 of 385 tests.** Three new API regression tests cover assignment boundaries, catalog enforcement, and voice lifecycle. |
| `npm run build` | Passed, exit 0. Next.js 15.5.29 compiled the production build and generated **58 of 58** static pages. |
| Local production HTTP smoke | Passed for three fixture roles and two doctor catalogs. Confirmed the anonymous 401, one-doctor secretary scope, finance records, invalid booking rejection, valid booking persistence, and localized display codes. |
| Manual Chrome verification | Stopped by the user before the panel flows were exercised. |
| Public website, login, and demos | The working-tree changes are limited to panel code, panel database definitions and seed, and this report. No public website, login, or demo files changed. |
| Read-only reference `پلتفرم/` | All **114 files** had identical path, byte length, last-write time, and SHA-256 before and after. |
| Commits | **None.** HEAD stayed at `ce26be311e75c7f8bb70368c05d544ba4714bd21`. |
