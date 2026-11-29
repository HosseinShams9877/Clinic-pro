# Phase 12 — Panel inventory and conflict log

## Sources and checkout

- The final demo is `پنل نهایی دموها/kheirkhah-platform1/پلتفرم/clinic-panels/index.html`. Its six entry pages are `doctor-panel.html`, `secretary-panel.html`, `surgery-panel.html`, `finance-panel.html`, `patient-panel.html`, and `staff-panel.html`. The extracted copy matched all 176 archive files checked, including all 41 files in `clinic-panels`.
- The request's inline scenario specifies the real role boundaries, state transitions, persistence, and authorization. The demo supplies the visible design and Persian copy. The insurance and quality mockups and public-site pages are outside the six-panel task.
- `D:\New folder\Clinic-pro` at `d756a36` contains the Next.js 15 public-site project. It has neither `src/app/(public)` nor the SaaS auth, permission, tenancy, and verification infrastructure. `D:\New folder\clinic` at `83a6ef3` contains those pieces and the report template. The first checkout is the writable workspace for this session. The second was inspected read-only.

## Demo inventory

Routes in this section are fragments of `clinic-panels/index.html`.

### Shared surfaces

- The panel picker has six entry tiles. Each panel has the clinic mark, role title, active navigation, hover and focus states, and a return link. The accounting and desk shells include their own markup. Visual sources are the inline styles in `index.html` followed by `doctor.css`, `finance.css`, `office.css`, and `patient-portal.css`, in that cascade order.
- The Jalali picker has month navigation, date cells, selection, today, clear where optional, and close. Week navigation has previous, current, and next controls on the surgery grids. Numeric inputs and displays use `numbers.js` for digit conversion and grouping. The demo uses a local variable Vazirmatn font.
- Relevant modal states include focus on entry and return, Close and Cancel, validation messages, and success notices. The sources mostly use native dialogs and synchronous local renders. No shared network-loading screen appears in the demo.

### Doctor

| Fragment | Visible sections and controls |
| --- | --- |
| `#doctor` | `داشبورد پزشک`, voice send, quick surgery registration, Saturday–Friday grid with today marker, per-day add, appointment cards, empty day, and detail popup. Registration collects full name, contact number, surgery type, and proposed day. Detail shows patient, type, date, time or `تعیین نشده`, status, and rejection reason. The open-share area has calculation and balance tabs, tables, daily or grouped share detail, and the finance link. |
| `#doctor/surgeries` | Name or surgery-ID search, type select, Jalali range, apply and reset, result count, empty state, pagination, and surgery detail. Columns show name with ID, type, actual date, share status, and detail action. |
| `#doctor/voices` | Pending and archive tabs, search and date filters, playable waveform, count of linked surgeries, description, status, detail, and empty or playback-error states. Detail shows voice code, send and resolution times, secretary, note, and linked appointments. The send dialog has start/stop, file chooser, playback preview, optional description, validation, and success toast. |
| `#doctor/finance`, `/pending`, `/balance`, `/settled` | Primary tabs for unsettled and settled accounts, sub-tabs for pending calculation and balance, surgery-type and Jalali operation-date filters, payment-date filters on the settled view, reset, result count and empty state. Details show share total, paid and remaining amounts, covered surgeries and related payments with method, date, amount and reference. |

Sources in `clinic-panels` are `doctor.js`, `weekly.js`, `demo-appointments.js`, `surgeries.js`, `voices.js`, and `finance.js`.

### Reception — secretary

| Fragment | Visible sections and controls |
| --- | --- |
| `#office` | Doctor voice queue with doctor, code, timestamps, description, play/pause and `رزرو نوبت جراحی`. Expanded row has booking form, connected appointments, `ثبت بیمار بعدی`, success/error notices, and a separate `ثبت بیمار` action with a registration and file-code dialog. |
| `#office/appointments` | Weekly surgery calendar, week controls, per-day direct request form, patient/type/date/time/status details, and rejection reason. |
| `#office/voices`, `#office/voices/archive` | Pending and archived voice views, playback, connected requests, and archive confirmation action after linked registration. Archived filters include doctor, patient name or voice code, send range, and archive range. Detail shows the archive timestamp and secretary text. Empty lists and read, playback, duplicate, and archive errors are styled. |

Sources are `office.js`, `patients.js`, `panel-menu.js`, `weekly.js`, and `persian-calendar.js`.

### Reception — desk

| Fragment | Visible sections and controls |
| --- | --- |
| `#reception` | Weekly surgery calendar with waiting, confirmed, and rejected cards, approve and reject dialogs, source, rejection reason, optional separate hour and minute controls, week navigation, and direct registration. |
| `#reception/appointments` | Weekly and list views, doctor filter, table and empty state, detail popup, and direct registration with patient, mobile, doctor, type, day, and optional time. |
| `#reception/patient-requests` | Pending and archive tabs, patient name, tracking code, requested date, status and detail action. Review dialog displays description and form image or missing-image copy, Jalali visit day and optional time, and submit. Archive row and detail show the assigned visit and simulated SMS. Empty, validation, and success states are distinct. |

Sources are `reception.js`, `weekly.js`, `persian-calendar.js`, and `patient-requests.js`.

### Accountant

| Fragment | Visible sections and controls |
| --- | --- |
| `#accounting`, `#accounting/review` | Doctor search and cards with unreviewed count. Surgery selection table has row and select-all checkboxes. Share editor switches total or per-surgery entry, shows selection and sum, supports payment terms, previews the records, confirms, and shows success, empty, invalid-amount, and duplicate states. |
| `#accounting/payables` | Accounts grouped by doctor with share, paid, balance, status, and ledger action. Details show covered operations and payment rows. Payment controls include cash, transfer, check, planned or paid, amount, payment or due date, reference, add/remove, multi-check generation, allocation, and confirmation. |
| `#accounting/history` | Settled and open accounts, doctor ledger, paid and open-share sub-tabs, Jalali dates, payment and share tables, and drill-down dialogs with covered surgeries and related payments. |
| `#accounting/loans` | National-code inquiry, status tabs for review, approved, rejected and deposited, search, date filters, empty state, detail, approve/reject, and separate deposit form with date and bank reference. |

Sources are `accounting.js`, `loans.js`, and `finance.js`.

### Patient

| Fragment | Visible sections and controls |
| --- | --- |
| `#patient` | Welcome, latest unread message and detail, lab cards with ready/pending statuses, and two-step experience survey. The survey has rating controls, optional comment, previous/next, submit, and confirmation. |
| `#patient-appointments` | Previous-request table with tracking code, registration date, status and visit information. New-request dialog has required image choice, preview and filename, remove/reselect, optional note, format/size guidance, submit, validation, and confirmation. |
| `#patient-tests`, `/blood`, `/glucose` | Lab table, status filter, ready action, and PDF result modal with specimen date, result-ready date, view and download. |
| `#patient-messages` and its detail fragments | Unread/read tabs, subject, sender, time, open action, read transition, per-tab empty states and related-section links for lab results, appointments and rewards. The demo recognizes `followup`, `lab`, `prep`, `desk`, `update`, and generated request identifiers. |
| `#patient-loans` | National-code input, eligibility check, mock-code examples, apply, tracking and status, new or other code action, and transfer details. |
| `#patient-account` | Name, national code, copyable file code, masked mobile, change-number modal, send/resend, simulated code input, save and error states, and demo sign-out. |
| `#patient-rewards` | Current balance, ways to earn, campaign join and joined states, discount cards with insufficient/unclaimed/redeemed states, discount codes, and transaction history. |

Sources are `patient-portal.js`, `patient-requests.js`, `patient-labs.js`, `patient-messages.js`, `patient-loans.js`, `patient-account.js`, `patient-survey.js`, and `patient-rewards.js`.

### Staff

| Fragment | Visible sections and controls |
| --- | --- |
| `#staff`, `#staff/shifts` | Weekly shift grid, previous/next, morning, evening, night and rest, tomorrow marker for overnight shifts, latest unread message and new-request action on dashboard. |
| `#staff/messages` | Unread/read tables, empty states, details, and related shift, payslip, request, and lunch links. |
| `#staff/payroll` | Year and month filters, earnings, deductions, net, payment date, empty state, detail, payslip download, and advance form and tracking. |
| `#staff/requests` | Request action, type/status/Jalali-range filters, reset, results and empty state, detail with code, status, submitted fields and reviewer response or no-response copy. The creation dialog switches date or amount inputs. The profile has a separate correction dialog. |
| `#staff/profile` | Personal information, job information and document tabs, masked identity and contact data, view/download links, correction action, and confirmation. |
| `#staff/files` | Circular and file tabs, search, issuing-unit filter, unread chip, circular detail with attachment, file metadata, download, and empty state. |
| `#staff/lunch` | Today and cutoff, open or closed badge, last choice, attendance, three conditional meal options, submit, success and failure, before-open and after-close copy, and the five examples under an expandable test section. |

Sources are `staff.js`, `staff-requests.js`, `staff-payroll.js`, `staff-profile.js`, `staff-files.js`, and `staff-lunch.js`. The panel directory also contains one sample voice and six sample PDFs covering lab, contract, education, leave, a staff guide, and a shift notice.

## Scenario rules by role

- **Shared access** — authenticate all five route roots and every subroute, resolve role and tenant server-side, return expired or absent sessions to `/login?next=<path>`, refuse unauthorized staff, and scope patient records by the authenticated customer ID. Return 404 for a foreign patient record. Verify scope again in every action and asset read.
- **Doctor** — create a pending surgery request with a required type and optional mobile and jump to the proposed week. Review confirmation, date-only approval, time, or rejection reason. Filter actual surgeries by patient or ID, type and date. Send voice recordings or files up to 1.5 MB with optional note, then follow independent voice and surgery lifecycles. Read only the doctor's own pending, unpaid, partially paid, or settled finance, with actual surgeries and payment evidence. There is no doctor patient-creation or code-issuance workflow.
- **Secretary** — register one or several surgery requests per voice, or a direct request without a voice. Each request has its own proposed date and reception status. Resolve a voice after registering its requests and retain playback, linked appointments, secretary and resolution time in archive. Rejection remains visible and a new request can be submitted after coordination.
- **Reception desk** — review waiting requests by date and doctor, check their source, approve with or without a time or reject with a required reason, and create confirmed direct bookings. Patient-form requests have tracking, description and image. Assign a Jalali visit day with optional time, archive the result, and make the assignment and date-aware message visible to the patient. Show the simulated SMS in reception.
- **Accountant** — audit completed unreviewed surgeries, select a subset, confirm group or individual shares, and remove only that subset from review. Allocate cash, transfer or check rows without overpayment, generate editable check dates and amounts, and distinguish partial from full settlement. Provide per-doctor payment and outstanding-share history. Keep loan approval and disbursement separate and show the patient the amount, date and clinic destination after transfer.
- **Patient** — use the authenticated profile for appointments. Validate JPG, PNG or WebP up to 1 MB and allow note, removal and replacement. Display a tracking code when waiting and the assigned visit day and optional time when booked. Read own results and messages only, mark opened messages read, and follow linked records. Submit one survey for points, see the owned loan's lifecycle, change mobile with verification, and transact rewards atomically. The example balance is 320 + 60 − 200 = 180.
- **Staff** — read own weekly schedule and overnight shifts. Open messages and preserve read state. Filter and download own payslips, request an advance, track leave, shift swap, advance, assistance and correction requests with type-specific inputs, view own profile and authorized documents, and find circulars by title/number and unit. Allow changing the same-day lunch choice from 10:00 inclusive to 14:00 exclusive in Tehran, require a meal only for attendance, and show the saved state after closure. Preserve the five demo examples.

## Conflict log

| ID | Observed difference | Resolution for implementation |
| --- | --- | --- |
| C-01 | The demo auto-enters via hashes and its portal mark can return to a public panel picker. It has no username/password form or credentials. The SaaS has mobile/password staff login and a separate patient OTP page. A scan of 105 demo HTML, JS, CSS and text files found no username/password labels or identifiers. | Use the existing session system behind the required shared password login and an allowlisted `next` path. Preserve the public-linked account login address as needed. The staff seed's credentials are a separate source. Matching absent demo credentials requires an owner-supplied fixture or approval of new test-only credentials. |
| C-02 | Secretary is `#office` in the demo and desk is `#reception`. Existing SaaS staff roles are manager, doctor, and secretary. | Keep two role-specific route trees and navigation states under `/reception`, discriminated by the resolved membership. Define desk, accountant and personnel permissions using the existing permission primitive and preserve the manager route. |
| C-03 | The demo validates doctor's mobile as required and accepts a blank surgery type. | Use the demo form layout and labels with required surgery type and optional, validated mobile. Source the validation copy from an applicable demo or scenario string. |
| C-04 | Secretary booking from a voice expands the row inline. The scenario calls it a popup. The demo includes secretary-only independent patient registration and file-code issuance, which the scenario omits from that role's workflow. | Keep the demo's expanded row for the voice form and run the linked-request workflow. Confirm the scope of the independent secretary patient-registration action before wiring file-code issuance. The doctor gets no such action. |
| C-05 | The desk's approve dialog only writes an optional time against the proposed date. Some demo rows infer acceptance from a non-empty time. | Persist a separate confirmed date and optional time. Allow date selection in the existing approve form style when changing it. Drive every surface, including voice-linked rows, from the stored outcome. |
| C-06 | The doctor dashboard, completed-surgery list, doctor finance, and accounting use independent samples. Doctor finance has three financial subviews, with `در انتظار پرداخت` acting as a primary group. | Keep the tab hierarchy and source all rows from one completed-surgery, share and payment workflow. Unpaid, partially paid and settled balances follow the scenario. |
| C-07 | Secretary voice archive and linked rows come from separate browser stores. The archived secretary label is generic, and doctor voice search only indexes voice code/ID and linked patient names. | Persist archival actor and timestamp, query actual linked surgery IDs as well as patient names and dates, and keep appointment and voice states independent. |
| C-08 | The accounting demo exposes payment plans and due dates. Its payables and history lists group rows differently from the scenario's share-level explanation. | Keep the list hierarchy and check-generation controls. Use share-level transactions. Planned checks have due dates and commitments, and affect paid and settled totals when recorded as paid. |
| C-09 | Patient loan sample codes permit switching to other sample files. The demo combines static eligibility and simulated records. | Scope the lookup to the signed-in patient's national code and records, and confine demo fixtures to a test tenant. Production eligibility needs an approved data source. Keep approval and transfer separate. |
| C-10 | The patient portal uses a default file code, shared lab/message fixtures, and browser state for account and survey. One booking-message text mentions time even for a date-only assignment. | Query customer-owned rows and private attachments. Use date-only wording from the approved source where no time was assigned. Keep simulated mobile verification limited to test. |
| C-11 | The staff shift-swap form uses the leave date range. Profile correction is opened from the profile, not the generic new-request form. | Use the same field styling for one target date or shift and for the correction fields. Keep the profile shortcut and make both request types available in the generic form. |
| C-12 | The demo's CSS has values absent from the supplied §46 tokens, including finance blue `#0855cc`. Its inline icons, such as the doctor heading's 1.8 stroke, differ from the product icon set's 1.7 stroke. It uses a variable Vazirmatn file where the SaaS shell loads fixed weights. | Map exact existing token values first and document differences. Pixel equality for unmatched values and paths requires agreement on using existing demo values in a panel-scoped layer. The font source is self-hosted Vazirmatn in both. |
| C-13 | Demo tables lack captions and a number of dialog, request, and storage failures are browser-specific. There is no reference for asynchronous loading. | Add captions and accessible header names without changing visible table layout. Reuse actual demo validation, empty, and error copy where applicable. Use the originating button and region's pending state for asynchronous operations. |
| C-14 | The demo stores business records, a referral image, and voice data in browser storage. The scenario needs durable cross-role state and owner-protected downloads. | Keep browser state for transient UI only. Use module-owned transactions, authenticated reads, and private file delivery, with route handlers reserved for files that need browser-native playback or download. |
| C-15 | Hash-based demo views do not have App Router paths. The patient account has existing `/account/profile` and `/account/login` deep links. | Translate in-scope fragments to authenticated paths under the requested roots. Preserve existing deep links and legacy public entry points. |

## Implementation constraints found in the SaaS checkout

- The project pins Prisma 6.x with SQLite development and separate PostgreSQL migration support. The task describes Prisma 7. A version upgrade would change dependency and build files outside the panel scope.
- `npm run check:files` failed before implementation. `prisma/schema.prisma` has 1,232 lines and the gate allows 1,000.
- `npm run check:rls` failed before implementation. It reported 18 findings across `injection_records`, `debt_follow_ups`, `doctor_shift_ranges`, `customer_notes`, `installments`, and `internal_notes`.
- Existing appointments, customers, membership, messages, and leave cover parts of the scenario. Schema inspection found no dedicated surgery voice links, doctor share ledger, loan-review workflow, lab records, rewards ledger, payroll, or lunch records. Patient password credentials also lack an existing storage path. A migration proposal must explain the missing models and new columns, how ownership and RLS apply, and how existing public workflows stay intact.
- The matching checkout's public route tree is `c99e4cf412815d8fa8a4db79d5363c35fe74a2e1` at HEAD. The working tree diff for `src/app/(public)` was empty. Neither reference directory was edited.
