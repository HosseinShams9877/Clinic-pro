# Clinic management panels

## Executive summary

Six Persian RTL panels now run at `/panel/doctor`, `/panel/secretary`, `/panel/reception`, `/panel/accounting`, `/panel/patient`, and `/panel/personnel`. The server checks the signed-in role before loading a panel or returning its data. Bookings, voice messages, referrals, accounting entries, requests, and rewards persist in Prisma.

The six scenarios in `سناریوی_کامل_پنل_های_کلینیک_خیرخواه.docx` governed the workflows. The dashboard, navigation, component classes, icons, Jalali picker, dialogs, and browser interactions come from `پنل نهایی دموها/kheirkhah-platform1/پلتفرم/clinic-panels/`. The role-specific demo entry documents point to fragments of the shared `index.html`. §10 records the subsequent modular React refactor.

## Database and migrations

| Area | Prisma models |
| --- | --- |
| Access | `User`, `PanelSession`, `PanelLoginAttempt` |
| Surgery and accounting | `Doctor`, `Surgery`, `VoiceMessage`, `SurgeryShare`, `SurgeryShareItem`, `Payment` |
| Patient | `PatientProfile`, `PatientRequest`, `PatientMobileChallenge`, `LabResult`, `Survey`, `PointTransaction` |
| Loan review | Existing `LoanRequest` linked to `PanelLoanCase`. The link stores patient ownership, the approved amount, and deposit details. Linked requests carry an internal identifier and the bank reference stays empty. |
| Personnel | `PersonnelProfile`, `Shift`, `Payslip`, `PersonnelRequest`, `PersonnelDocument`, `PersonnelCircular`, `LunchChoice` |
| Shared | `Message`, `PanelFile` |

SQLite migrations applied to a fresh development database and a separate test database. All three PostgreSQL migrations applied to a fresh local PostgreSQL 17.11 instance. Prisma reported no schema difference. On a PostgreSQL deployment that already has the two public loan tables, verify their schema against `202611180001_public_loan` and baseline that migration before deploying the additive migrations. The existing deployment database was outside this run.

Data writes that span several records use transactions. A referral decision updates the patient record, message, and points together. Accounting preserves posted payments, guards against paying above the share, and distinguishes a planned check from a paid one. Calendar records use Gregorian dates and render through the demo’s Jalali picker. The server enforces the lunch window from 10:00 until 14:00 Tehran time.

## Authentication

`/login` posts username and password to the server and verifies a bcrypt hash. The session cookie is `Secure`, `HttpOnly`, and `SameSite=Strict`. Prisma stores only its token digest and expiry. Sessions expire after eight hours. Sign-out revokes the stored token. Role checks cover the panel document, the JSON API, and file delivery. Mutations require the application origin. Protected responses send `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow, noarchive`.

Test accounts are `doctor`, `secretary`, `reception`, `accounting`, `patient`, and `personnel`. Four additional local patient accounts cover the loan stages. Their usernames are `patient-review`, `patient-approved`, `patient-rejected`, and `patient-deposited`. The seed command requires an explicit password and a SQLite URL. Use a fresh setup or the existing local `prisma/panels-dev.db`, where this review run set the fixture password to `ClinicPanelsReview!26`.

To run the existing local fixture in PowerShell from the project root:

```powershell
$env:DATABASE_URL = 'file:./panels-dev.db'
$env:PANELS_TEST_MOBILE = '1'
npm.cmd run db:generate
npm.cmd run panels:db:migrate
$env:PANELS_SEED_PASSWORD = 'ClinicPanelsReview!26'
npm.cmd run panels:seed
npm.cmd run dev
```

Open `http://localhost:3000/login`. For PostgreSQL, set `DATABASE_URL` and the HTTPS `PANELS_ORIGIN`, deploy migrations, and provision individual accounts through the database. The review seed keeps existing accounts and their passwords on repeat runs.

## Panel features and demo sources

| Route | Features | Demo source in `clinic-panels/` |
| --- | --- | --- |
| `/panel/doctor` | Weekly calendar, quick surgery request, completed surgery filters and details, recorded or uploaded voice messages, open and settled share views | `doctor.js`, `weekly.js`, `surgeries.js`, `voices.js`, `finance.js` |
| `/panel/secretary` | Doctor audio queue, linked surgery bookings, direct bookings, weekly approval tracking, archive and reopen | `office.js`, `weekly.js`, `panel-menu.js` |
| `/panel/reception` | Weekly and list appointments, doctor filter, direct booking, date-only or timed approval, rejection with reason, completed-surgery registration, referral review and archive | `reception.js`, `weekly.js`, `patient-requests.js` |
| `/panel/accounting` | Unreviewed surgeries per doctor, grouped and per-surgery share amounts, partial and full payments, planned checks, Jalali ledger filters, four loan states with deposit details | `accounting.js`, `loans.js`, `finance.js` |
| `/panel/patient` | Messages and actions, referral uploads and tracking, lab PDFs, experience survey, own-code loan check and tracking, account, simulated mobile verification, points and discounts | `patient-portal.js`, `patient-requests.js`, `patient-labs.js`, `patient-messages.js`, `patient-loans.js`, `patient-account.js`, `patient-survey.js`, `patient-rewards.js` |
| `/panel/personnel` | Weekly shifts and overnight end marker, messages, payslips and advance requests, five request types, personnel file and documents, searchable circulars, Tehran-time lunch scheduling | `staff.js`, `staff-payroll.js`, `staff-requests.js`, `staff-profile.js`, `staff-files.js`, `staff-lunch.js` |

The initial delivery copied four demo CSS files and used JavaScript renderers with an authenticated API. The modular refactor in §10 replaces those CSS and JavaScript assets. The Vazirmatn font remains byte-for-byte identical to the demo. Screens with real or seeded data can differ in row count and content from the static demo.

## Verification

These results are from the initial delivery. See §10 for verification of the modular refactor.

| Check | Result |
| --- | --- |
| TypeScript | `tsc --noEmit` passed |
| Vitest | 52 files and 373 tests passed. The checkout contained 51 existing test files with 361 tests. The new panel file adds 12 tests. |
| Production build | `next build` passed and generated 52 static pages. The panel and login endpoints are dynamic. |
| SQLite and PostgreSQL | Both engines accepted their migrations. The PostgreSQL schema diff was empty. |
| Authentication | All six root routes redirected without a session, rejected a different role, and served Persian RTL with the correct role. Tests covered forged and expired credentials, invalid passwords, cross-origin requests, sign-out, private files, and persisted workflows. |
| Chromium | 32 authenticated views at 1280 px and 320 px for 64 view checks. Zero page-width overflows, axe findings, or runtime exceptions. The login page also had zero axe findings. |
| Demo comparison | Compared six dashboard screenshot pairs at desktop and mobile widths. The full CSS and font hashes matched. Differences included signed-in identity, live rows, sign-out, completion, and the mobile wrapping adjustments. Full pixel identity across all data states was unverified. |
| Live HTTP | Verified audio upload and range playback, secretary booking and archive reopening, date-only approval, surgery completion, partial and full settlement, referral upload and patient notification, lab PDF, own-code loan review and deposit, test mobile verification, personnel requests, private document access, and after-hours lunch rejection. |

## Gaps and decisions

- The scenarios describe simulated mobile verification and appointment SMS copy. Local SQLite can display a simulated verification code with `PANELS_TEST_MOBILE=1`. Referral scheduling updates the signed-in patient's inbox and records the appointment details shown in the demo SMS preview. Live SMS delivery requires a provider.
- Personnel requests store an outcome and response. The six scenarios include the personnel submission and tracking screens. Production personnel outcomes, lab results, payroll files, profiles, circulars, and accounts require clinic data or an authorized provisioning process. Review fixtures use the supplied demo data.
- Patient loan applications are scoped to the current patient's own national code. A new request waits for the accounting decision. Approval and deposit are manual panel operations. The public JetPay flow continues separately.
- A physical microphone, the open-hours lunch submission, and a Persian screen reader were outside the observed checks.

## Change boundaries

Existing public route sources, website components, public assets, and public loan code are unchanged. The shared Next configuration adds headers only for panel URLs. All 114 files in `پلتفرم/` match the Git checkout and the final mtime and SHA-256 probe found zero differences. Both source folders were read only. HEAD remained at `d756a36e813b296784acff84fe356a1f8ae5faf3` and all work remains uncommitted for owner review.

## Demo inventory

The source root is `پنل نهایی دموها/`. The archive and all 176 extracted files are listed below. The nested demo includes other prototype pages and assets alongside the six panels.


```text
kheirkhah-platform1.zip
kheirkhah-platform1/پلتفرم/.fuse_hidden0000000200000001
kheirkhah-platform1/پلتفرم/.fuse_hidden0000000300000003
kheirkhah-platform1/پلتفرم/.fuse_hidden0000000400000002
kheirkhah-platform1/پلتفرم/.fuse_hidden0000000500000004
kheirkhah-platform1/پلتفرم/.fuse_hidden0000000600000005
kheirkhah-platform1/پلتفرم/.fuse_hidden0000000700000008
kheirkhah-platform1/پلتفرم/.fuse_hidden0000000800000006
kheirkhah-platform1/پلتفرم/.fuse_hidden0000000900000007
kheirkhah-platform1/پلتفرم/.fuse_hidden0000000a0000000b
kheirkhah-platform1/پلتفرم/.fuse_hidden0000000b00000009
kheirkhah-platform1/پلتفرم/.fuse_hidden0000000c0000000a
kheirkhah-platform1/پلتفرم/about.html
kheirkhah-platform1/پلتفرم/admission.html
kheirkhah-platform1/پلتفرم/assets/css/about-page.css
kheirkhah-platform1/پلتفرم/assets/css/admission-refresh.css
kheirkhah-platform1/پلتفرم/assets/css/assistant.css
kheirkhah-platform1/پلتفرم/assets/css/doctor.css
kheirkhah-platform1/پلتفرم/assets/css/doctors.css
kheirkhah-platform1/پلتفرم/assets/css/finance.css
kheirkhah-platform1/پلتفرم/assets/css/guide.css
kheirkhah-platform1/پلتفرم/assets/css/home.css
kheirkhah-platform1/پلتفرم/assets/css/info.css
kheirkhah-platform1/پلتفرم/assets/css/layout-refinement.css
kheirkhah-platform1/پلتفرم/assets/css/loan.css
kheirkhah-platform1/پلتفرم/assets/css/panel.css
kheirkhah-platform1/پلتفرم/assets/css/patient.css
kheirkhah-platform1/پلتفرم/assets/css/patient-pages.css
kheirkhah-platform1/پلتفرم/assets/css/quality.css
kheirkhah-platform1/پلتفرم/assets/css/services.css
kheirkhah-platform1/پلتفرم/assets/css/staff.css
kheirkhah-platform1/پلتفرم/assets/css/style.css
kheirkhah-platform1/پلتفرم/assets/css/visiting-page.css
kheirkhah-platform1/پلتفرم/assets/css/vivid.css
kheirkhah-platform1/پلتفرم/assets/fonts/NotoNastaliqUrdu-Bold.woff2
kheirkhah-platform1/پلتفرم/assets/fonts/Vazirmatn-Variable.woff2
kheirkhah-platform1/پلتفرم/assets/img/building.jpg
kheirkhah-platform1/پلتفرم/assets/img/building-dusk.jpg
kheirkhah-platform1/پلتفرم/assets/img/corridor.jpg
kheirkhah-platform1/پلتفرم/assets/img/corridor-wide.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/abbasi-moghaddam.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/abdvand.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/abolhassani.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/aghadoust.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/ahmadi.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/ahmadzadeh.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/chahichi.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/farajipour.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/hero/aghadoust.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/hero/farajipour.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/hero/nezam-zavareh.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/hero/taheri-nassaj.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/kheirkhah.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/montazer.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/nezam-zavareh.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/taheri-nassaj.jpg
kheirkhah-platform1/پلتفرم/assets/img/doctors/talebian.jpg
kheirkhah-platform1/پلتفرم/assets/img/dr-abdvand.jpg
kheirkhah-platform1/پلتفرم/assets/img/dr-ahmadi.jpg
kheirkhah-platform1/پلتفرم/assets/img/dr-kheirkhah.jpg
kheirkhah-platform1/پلتفرم/assets/img/guide/gallbladder-hero.jpg
kheirkhah-platform1/پلتفرم/assets/img/guide/hero.jpg
kheirkhah-platform1/پلتفرم/assets/img/guide/v-doctor.jpg
kheirkhah-platform1/پلتفرم/assets/img/guide/v-or.jpg
kheirkhah-platform1/پلتفرم/assets/img/guide/v-prep.jpg
kheirkhah-platform1/پلتفرم/assets/img/help-bg.jpg
kheirkhah-platform1/پلتفرم/assets/img/or-hero.jpg
kheirkhah-platform1/پلتفرم/assets/img/or-room.jpg
kheirkhah-platform1/پلتفرم/assets/img/patient-hero.jpg
kheirkhah-platform1/پلتفرم/assets/img/p-form.jpg
kheirkhah-platform1/پلتفرم/assets/img/p-lab.jpg
kheirkhah-platform1/پلتفرم/assets/img/p-or.jpg
kheirkhah-platform1/پلتفرم/assets/img/services/cat-aes.jpg
kheirkhah-platform1/پلتفرم/assets/img/services/cat-cardio.jpg
kheirkhah-platform1/پلتفرم/assets/img/services/cat-gen.jpg
kheirkhah-platform1/پلتفرم/assets/img/services/cat-gyn.jpg
kheirkhah-platform1/پلتفرم/assets/img/services/cat-uro.jpg
kheirkhah-platform1/پلتفرم/assets/img/services/colon.jpg
kheirkhah-platform1/پلتفرم/assets/img/services/ent.jpg
kheirkhah-platform1/پلتفرم/assets/img/services/eye.jpg
kheirkhah-platform1/پلتفرم/assets/img/services/gallbladder.jpg
kheirkhah-platform1/پلتفرم/assets/img/services/hernia.jpg
kheirkhah-platform1/پلتفرم/assets/img/services/hero.jpg
kheirkhah-platform1/پلتفرم/assets/img/services/or.jpg
kheirkhah-platform1/پلتفرم/assets/img/services/stomach.jpg
kheirkhah-platform1/پلتفرم/assets/img/services/thyroid.jpg
kheirkhah-platform1/پلتفرم/assets/js/assistant.js
kheirkhah-platform1/پلتفرم/assets/js/assistant-data.js
kheirkhah-platform1/پلتفرم/assets/js/doctor.js
kheirkhah-platform1/پلتفرم/assets/js/doctor-profiles.js
kheirkhah-platform1/پلتفرم/assets/js/doctors.js
kheirkhah-platform1/پلتفرم/assets/js/doctors-data.js
kheirkhah-platform1/پلتفرم/assets/js/finance.js
kheirkhah-platform1/پلتفرم/assets/js/guide.js
kheirkhah-platform1/پلتفرم/assets/js/guide-data.js
kheirkhah-platform1/پلتفرم/assets/js/home.js
kheirkhah-platform1/پلتفرم/assets/js/home-svc.js
kheirkhah-platform1/پلتفرم/assets/js/i18n.js
kheirkhah-platform1/پلتفرم/assets/js/i18n-extra.js
kheirkhah-platform1/پلتفرم/assets/js/info.js
kheirkhah-platform1/پلتفرم/assets/js/insurance-admin.js
kheirkhah-platform1/پلتفرم/assets/js/loan.js
kheirkhah-platform1/پلتفرم/assets/js/main.js
kheirkhah-platform1/پلتفرم/assets/js/panel.js
kheirkhah-platform1/پلتفرم/assets/js/patient.js
kheirkhah-platform1/پلتفرم/assets/js/quality.js
kheirkhah-platform1/پلتفرم/assets/js/service-router.js
kheirkhah-platform1/پلتفرم/assets/js/services.js
kheirkhah-platform1/پلتفرم/assets/js/services-data.js
kheirkhah-platform1/پلتفرم/assets/js/staff.js
kheirkhah-platform1/پلتفرم/assets/js/survey-data.js
kheirkhah-platform1/پلتفرم/assistant.html
kheirkhah-platform1/پلتفرم/clinic-panels/accounting.js
kheirkhah-platform1/پلتفرم/clinic-panels/demo-appointments.js
kheirkhah-platform1/پلتفرم/clinic-panels/doctor.css
kheirkhah-platform1/پلتفرم/clinic-panels/doctor.js
kheirkhah-platform1/پلتفرم/clinic-panels/finance.css
kheirkhah-platform1/پلتفرم/clinic-panels/finance.js
kheirkhah-platform1/پلتفرم/clinic-panels/index.html
kheirkhah-platform1/پلتفرم/clinic-panels/loans.js
kheirkhah-platform1/پلتفرم/clinic-panels/numbers.js
kheirkhah-platform1/پلتفرم/clinic-panels/office.css
kheirkhah-platform1/پلتفرم/clinic-panels/office.js
kheirkhah-platform1/پلتفرم/clinic-panels/panel-menu.js
kheirkhah-platform1/پلتفرم/clinic-panels/patient-account.js
kheirkhah-platform1/پلتفرم/clinic-panels/patient-labs.js
kheirkhah-platform1/پلتفرم/clinic-panels/patient-loans.js
kheirkhah-platform1/پلتفرم/clinic-panels/patient-messages.js
kheirkhah-platform1/پلتفرم/clinic-panels/patient-portal.css
kheirkhah-platform1/پلتفرم/clinic-panels/patient-portal.js
kheirkhah-platform1/پلتفرم/clinic-panels/patient-requests.js
kheirkhah-platform1/پلتفرم/clinic-panels/patient-rewards.js
kheirkhah-platform1/پلتفرم/clinic-panels/patients.js
kheirkhah-platform1/پلتفرم/clinic-panels/patient-survey.js
kheirkhah-platform1/پلتفرم/clinic-panels/persian-calendar.js
kheirkhah-platform1/پلتفرم/clinic-panels/reception.js
kheirkhah-platform1/پلتفرم/clinic-panels/sample-lab-result.pdf
kheirkhah-platform1/پلتفرم/clinic-panels/sample-staff-contract.pdf
kheirkhah-platform1/پلتفرم/clinic-panels/sample-staff-education.pdf
kheirkhah-platform1/پلتفرم/clinic-panels/staff.js
kheirkhah-platform1/پلتفرم/clinic-panels/staff-files.js
kheirkhah-platform1/پلتفرم/clinic-panels/staff-leave-form.pdf
kheirkhah-platform1/پلتفرم/clinic-panels/staff-lunch.js
kheirkhah-platform1/پلتفرم/clinic-panels/staff-payroll.js
kheirkhah-platform1/پلتفرم/clinic-panels/staff-profile.js
kheirkhah-platform1/پلتفرم/clinic-panels/staff-request-guide.pdf
kheirkhah-platform1/پلتفرم/clinic-panels/staff-requests.js
kheirkhah-platform1/پلتفرم/clinic-panels/staff-shift-notice.pdf
kheirkhah-platform1/پلتفرم/clinic-panels/surgeries.js
kheirkhah-platform1/پلتفرم/clinic-panels/Vazirmatn-Variable.woff2
kheirkhah-platform1/پلتفرم/clinic-panels/voices.js
kheirkhah-platform1/پلتفرم/clinic-panels/voice-sample.mp3
kheirkhah-platform1/پلتفرم/clinic-panels/weekly.js
kheirkhah-platform1/پلتفرم/clinics.html
kheirkhah-platform1/پلتفرم/doctor.html
kheirkhah-platform1/پلتفرم/doctor-income.html
kheirkhah-platform1/پلتفرم/doctor-panel.html
kheirkhah-platform1/پلتفرم/doctors.html
kheirkhah-platform1/پلتفرم/finance-panel.html
kheirkhah-platform1/پلتفرم/guide.html
kheirkhah-platform1/پلتفرم/guide-item.html
kheirkhah-platform1/پلتفرم/index.html
kheirkhah-platform1/پلتفرم/insurance-panel.html
kheirkhah-platform1/پلتفرم/international-patients.html
kheirkhah-platform1/پلتفرم/loan.html
kheirkhah-platform1/پلتفرم/medical-services.html
kheirkhah-platform1/پلتفرم/patient-panel.html
kheirkhah-platform1/پلتفرم/patient-rights.html
kheirkhah-platform1/پلتفرم/platform.html
kheirkhah-platform1/پلتفرم/quality-panel.html
kheirkhah-platform1/پلتفرم/README.txt
kheirkhah-platform1/پلتفرم/secretary-panel.html
kheirkhah-platform1/پلتفرم/services.html
kheirkhah-platform1/پلتفرم/staff-panel.html
kheirkhah-platform1/پلتفرم/surgery-panel.html
kheirkhah-platform1/پلتفرم/surgical-services.html
kheirkhah-platform1/پلتفرم/visiting.html
```

## §10 Architecture Compliance

The six `src/app/panel/<role>/page.tsx` routes are thin React Server Components. Each renders its role's server panel, which checks the existing session before calling a read service. The server snapshot hydrates TanStack React Query v5. Client components own interactive controls and fragment navigation. Next.js can render the initial dashboard HTML before those controls hydrate.

Each role owns its React components, Persian navigation, pure helpers, Zod schemas, service entry points, query hooks, types, and constants. Role mutation types are derived from the role's Zod schemas. Shared bookings, messages, access checks, and protected records go through the existing panel services and public shared types. The JSON route validates input and dispatches to services. Prisma imports stay inside panel services. The authenticated panels follow the Knowledge Base module contract.

### Role module trees

```text
src/modules/doctor/
├── components/
│   ├── DoctorFinance.tsx
│   ├── DoctorPanel.tsx
│   ├── DoctorVoices.tsx
│   ├── DoctorWorkspace.tsx
│   ├── SurgeryList.tsx
│   └── VoiceRecorder.tsx
├── content/
│   └── navigation.ts
├── lib/
│   └── finance.ts
├── queries/
│   └── panel.ts
├── schemas/
│   └── actions.ts
├── services/
│   ├── mutations.ts
│   └── read.ts
├── types/
│   └── index.ts
└── constants/
    └── status.ts

src/modules/secretary/
├── components/
│   ├── SecretaryPanel.tsx
│   ├── SecretaryWorkspace.tsx
│   └── VoiceQueue.tsx
├── content/
│   └── navigation.ts
├── lib/
│   └── voice-archive.ts
├── queries/
│   └── panel.ts
├── schemas/
│   └── actions.ts
├── services/
│   ├── mutations.ts
│   └── read.ts
├── types/
│   └── index.ts
└── constants/
    └── surgery-types.ts

src/modules/reception/
├── components/
│   ├── ReceptionPanel.tsx
│   ├── ReceptionWorkspace.tsx
│   └── ReferralQueue.tsx
├── content/
│   └── navigation.ts
├── lib/
│   └── referrals.ts
├── queries/
│   └── panel.ts
├── schemas/
│   └── actions.ts
├── services/
│   ├── mutations.ts
│   └── read.ts
├── types/
│   └── index.ts
└── constants/
    └── referral-tabs.ts

src/modules/accounting/
├── components/
│   ├── AccountingLedger.tsx
│   ├── AccountingPanel.tsx
│   ├── AccountingWorkspace.tsx
│   ├── AccountReview.tsx
│   ├── LoanReview.tsx
│   └── PaymentSchedule.tsx
├── content/
│   └── navigation.ts
├── lib/
│   └── ledger.ts
├── queries/
│   └── panel.ts
├── schemas/
│   └── actions.ts
├── services/
│   ├── mutations.ts
│   └── read.ts
├── types/
│   └── index.ts
└── constants/
    └── payment.ts

src/modules/patient/
├── components/
│   ├── PatientAccount.tsx
│   ├── PatientAppointments.tsx
│   ├── PatientLabs.tsx
│   ├── PatientLoan.tsx
│   ├── PatientPanel.tsx
│   ├── PatientRewards.tsx
│   ├── PatientSurvey.tsx
│   └── PatientWorkspace.tsx
├── content/
│   ├── navigation.ts
│   └── survey.ts
├── lib/
│   └── presentation.ts
├── queries/
│   └── panel.ts
├── schemas/
│   ├── actions.ts
│   └── attachment.ts
├── services/
│   ├── mutations.ts
│   └── read.ts
├── types/
│   └── index.ts
└── constants/
    └── rewards.ts

src/modules/personnel/
├── components/
│   ├── PersonnelPanel.tsx
│   ├── PersonnelWorkspace.tsx
│   ├── ShiftSchedule.tsx
│   ├── StaffFiles.tsx
│   ├── StaffLunch.tsx
│   ├── StaffPayroll.tsx
│   ├── StaffProfile.tsx
│   └── StaffRequests.tsx
├── content/
│   └── navigation.ts
├── lib/
│   └── personnel.ts
├── queries/
│   └── panel.ts
├── schemas/
│   ├── actions.ts
│   └── stored-request.ts
├── services/
│   ├── mutations.ts
│   └── read.ts
├── types/
│   └── index.ts
└── constants/
    ├── calendar.ts
    └── personnel.ts
```

### React Query v5 hooks

| Module | Read hook | Mutation hook |
| --- | --- | --- |
| Doctor | `useDoctorPanel` | `useDoctorMutation` |
| Secretary | `useSecretaryPanel` | `useSecretaryMutation` |
| Reception | `useReceptionPanel` | `useReceptionMutation` |
| Accounting | `useAccountingPanel` | `useAccountingMutation` |
| Patient | `usePatientPanel` | `usePatientMutation` |
| Personnel | `usePersonnelPanel` | `usePersonnelMutation` |

Role hooks live in each module's `queries/panel.ts`. The shared `panel-query.ts` owns cache updates and the `/api/panels` query and mutation transport. `src/core/api/client.ts` contains the underlying HTTP call. The shared query client is created for the panel layout.

### Shared files and conversion exceptions

- Routes and integration include the six `src/app/panel/*/page.tsx` files, `src/app/panel/layout.tsx`, `src/app/api/panels/route.ts`, and `src/app/api/panels/files/[id]/route.ts`. `src/app/layout.tsx` and `next.config.ts` add panel-only layout and header branches.
- Shared React controls and hydration live in `src/components/panel/`. Shared panel schemas, types, queries, and services live in `src/modules/panels/`. `src/modules/panels/services/panels.test.ts` exercises access and authorized reads as well as persisted workflows.
- `src/styles/panels/index.css` and `tokens.css` use scoped Tailwind v4 component rules and semantic design tokens. They preserve demo selector relationships, responsive sizing, gradients, and the Vazirmatn font. The copied panel CSS and JavaScript are retired.
- `src/app/login/route.ts` and `src/app/login/logout/route.ts` retain the standalone login and sign-out behavior by request. `src/modules/panels/document.ts` still renders the login form, which loads the dedicated `public/panel-assets/login.css`. Authentication and the original seed database were verified against their pre-refactor hashes. The existing PDF, audio, and font assets remain in their native formats.

### Verification and visual preservation

| Check | Result |
| --- | --- |
| TypeScript strict | `tsc --noEmit` passed |
| Vitest | 52 files and 373 tests passed, including all 12 panel tests |
| Production build | `npm run build` passed. All six authenticated panel routes are dynamic. |
| Architecture audit | All eight requested directories exist in each role module. No client component calls raw `fetch`, no panel component uses `document.querySelector`, and no panel page or component imports Prisma. |
| Production Chromium | 64 authenticated RTL view checks across 32 views at 1280 px and 320 px. Zero page overflows, axe violations, or runtime exceptions. The login page had zero axe violations. |
| Dashboard style comparison | The measured typography, layout, spacing, and color properties matched across all 12 comparisons using identical demo markup. All six panels retain the demo's 16 px base font at 320 px. The public home page retains its existing 14.5 px base font at that width. |
| Browser interactions | Verified all six anonymous redirects, the wrong-role redirect, doctor calendar and quick booking, date-only reception approval, patient survey, rewards navigation, and sign-out. |
| Live workflow | Verified voice upload and range playback, secretary booking and archive reopening, surgery completion, partial and full settlement, referral scheduling and notification, lab PDF, loan review and deposit, test mobile verification, personnel request and document access, and the Tehran lunch window. Test writes used a copy of the review database. |
| Preservation | Public route sources, components, and assets match the checkout. The reference tree has zero differences across 114 file hashes and mtimes. The Prisma schema, review database, login and logout handlers, and session service match their pre-refactor SHA-256 hashes. HEAD remains `d756a36e813b296784acff84fe356a1f8ae5faf3`, and the Git index is empty. |

The refactor preserves the demo's Persian RTL dashboard layout, navigation, palette, typography, and responsive component patterns. The 12 dashboard screenshot pairs cover six roles at both widths. The narrow-screen typography adjustment is scoped to panels. It restores the demo's base size and small-text scaling, while accounting search fields retain the demo's native input colors.

At a 320 px viewport, the static secretary demo's document scroll width was 387 px. The live secretary dashboard measured 305 px and fit within the viewport. Authenticated controls and live data affect wrapping and row counts. The measured dashboard CSS comparison covers matching markup. Full pixel identity across all live views and data states remains unverified.
