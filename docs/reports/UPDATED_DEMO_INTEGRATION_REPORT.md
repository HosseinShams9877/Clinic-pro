# Updated demo integration report

December 2, 2026 · Clinic-pro

The updated archive was compared with the previous demo and the application. The application now has a protected admin panel with eight sections, shared lab publishing, the revised accounting ledger, and the requested filter, survey, and footer changes. Exact demo parity is pending. The remaining implementation differences and browser verification gap are recorded below.

## Archive comparison

The archive `kheirkhah-platform-updated-labs.zip` was extracted to the ignored directory `.cdp-tmp/updated-demo/site-demo` and used as a read-only comparison source. Its SHA-256 was `45a0c701f47cd30f4a0585d434bd31e9073cdfaa7fe1c8410a63142b20c2622c`. A relative-path and SHA-256 comparison against `پنل نهایی دموها/kheirkhah-platform1/پلتفرم` found 178 updated files and 176 previous files. Of their union, **123 were identical, 41 changed, 14 were added, and 12 were removed**.

| Area | Modified in the updated archive | Added in the updated archive |
|---|---|---|
| Admin site editor | — | `cms/admin.css`, `cms/admin.html`, `cms/admin.js`, `cms/catalog.json`, `cms/demo-bootstrap.js`, `cms/demo-store.js` |
| Admin workspace and shared accounts | `clinic-panels/index.html` | `clinic-panels/clinic-club.js`, `clinic-panels/clinic-messaging.js`, `clinic-panels/clinic-shifts.js`, `clinic-panels/clinic-users.js`, `clinic-panels/festival-art.webp`, `clinic-panels/panel-account.css`, `clinic-panels/panel-account.js` |
| Accounting and doctor finance | `clinic-panels/accounting.js`, `clinic-panels/finance.js`, `clinic-panels/loans.js` | — |
| Reception and secretary | `clinic-panels/reception.js`, `clinic-panels/office.js` | — |
| Doctor | `clinic-panels/doctor.js`, `clinic-panels/surgeries.js`, `clinic-panels/voices.js` | — |
| Patient | `clinic-panels/patient-account.js`, `clinic-panels/patient-labs.js`, `clinic-panels/patient-messages.js`, `clinic-panels/patient-portal.css`, `clinic-panels/patient-portal.js`, `clinic-panels/patient-requests.js`, `clinic-panels/patient-rewards.js`, `clinic-panels/patient-survey.js` | — |
| Personnel | `clinic-panels/staff-profile.js`, `clinic-panels/staff-requests.js`, `clinic-panels/staff.js` | — |
| Public site | `about.html`, `admission.html`, `clinics.html`, `doctor.html`, `doctors.html`, `guide-item.html`, `guide.html`, `index.html`, `international-patients.html`, `loan.html`, `medical-services.html`, `patient-rights.html`, `platform.html`, `services.html`, `surgical-services.html`, `visiting.html`, `assets/js/doctor.js`, `assets/js/doctors.js`, `assets/js/guide.js`, `assets/js/home-svc.js`, `assets/js/services.js` | `assets/js/cms-public.js` |

The updated archive removed `README.txt` and these extraction artifacts:

- `.fuse_hidden0000000200000001`, `.fuse_hidden0000000300000003`, `.fuse_hidden0000000400000002`
- `.fuse_hidden0000000500000004`, `.fuse_hidden0000000600000005`, `.fuse_hidden0000000700000008`
- `.fuse_hidden0000000800000006`, `.fuse_hidden0000000900000007`, `.fuse_hidden0000000a0000000b`
- `.fuse_hidden0000000b00000009`, `.fuse_hidden0000000c0000000a`

## Application changes and parity

| Area | Delivered | Remaining parity differences |
|---|---|---|
| Admin entry and access | A role-gated `/panel/admin` using the existing username/password session. The footer adds one muted dot link to `/login` with a localized accessible name. | The demo uses a mock mobile sign-in flow. The application keeps existing login behavior. |
| Site editor | The admin editor loads all **2,240** source catalog slots from an authenticated route, with image and video galleries, a page and section tree for trilingual text, upload, private previews, draft and publish, history, restore, and version conflict checks. Source fields were copied into `src/modules/admin/content/site-catalog.json`. The editor stores revisions in the application database. | The editor previews the selected slot at desktop or mobile width. The demo's complete static page preview and companion public renderer remain pending. Asset previews use existing application images and private uploads. |
| Users and access | Admin can create and edit non-admin accounts, enable or disable access, reset passwords, set role and individual permissions, and manage doctor–secretary assignments. Password changes revoke existing sessions. | The demo's mobile identity verification, temporary-password delivery and dedicated doctor-side secretary provisioning remain pending. Permission coverage includes mapped mutations, CMS data, and labs. The demo's full per-screen permission matrix is broader. |
| Requests and messages | Admin can send a message to a patient or personnel account, review personnel requests, and send an approval or rejection with a reply. Replies and notices use the existing inboxes. | The demo's threaded inbox, its reply and recipient grouping UI, and its interactions with every panel remain pending. |
| Personnel shifts | Admin can create/edit groups, inspect the weekly table, and publish a shift for a person or group. The shift and notice reach the existing personnel panel. | The demo's recurring rotations, date-effective group overrides, weekly draft review, staffing rules, and group deletion flow remain pending. |
| Customer club | Admin can save a campaign draft, publish an announcement to patients, and maintain points rules for surveys, appointments, and the follow-up discount. The patient panel lists eligible active campaigns and receives an inbox notice. | The demo's audience groups, scheduled delivery, campaign-specific surveys, point awards and discount redemption rules, and festival artwork remain pending. |
| Admin and accounting loans | Both panels share the loan review workflow. Disbursement can record the actual amount, date, bank reference, and optional patient-file number. | This is ledger entry. No transfer is initiated. The demo and application use different lookup and dialog state around this workflow. |
| Admin and reception labs | A shared publisher accepts a PDF up to 1 MiB, updates a matching pending lab where present, saves the result and patient notice together, and provides a searchable sent history. Reception visibility and writes are permission-controlled. The patient’s PDF stays subject to file ownership checks. | There was no browser comparison of the publisher, mobile history cards, or PDF viewer. |
| Accounting | Due dates for unscheduled balances, upcoming and overdue tabs, check settlement with the original scheduled date retained, a breakdown of payment movement, and flat paid history ordered by actual payment date. The share review groups by doctor ID and records the due date before confirmation. | The demo's sample surgery national codes were not ported. Existing surgery records have no verified patient-profile relation for this field. Some share review and payment-dialog details still differ. |
| Doctor and secretary filters | Search, type, doctor, and date changes apply immediately. All three remaining `اعمال فیلتر` buttons were removed. Reset and date validation remain available. The app already scopes doctor appointments, surgery records, shares, and voice records by database ownership. | Current filter and navigation interactions have no manual browser trace. |
| Patient survey and shared account changes | The survey card and button disappear from the dashboard when the saved snapshot shows completion, including after reload. All panel roles have password change access through the application session. | The production SMS integration for mobile changes is unchanged and remains unavailable. |

The application changes are in `src/modules/admin`, `src/modules/labs`, the existing panel modules, shared components in `src/components/panel`, and panel CSS. The new route handlers and pages are `src/app/api/panels/admin/catalog/route.ts` and `src/app/panel/admin/page.tsx`. The lab and admin writes use the existing Zod-validated `POST /api/panels` dispatcher and React Query v5. SQLite and PostgreSQL migrations add lab publication metadata, accounting due and deposit fields, and storage for admin settings.

## Admin credentials and seed

| Field | Value |
|---|---|
| Sign-in URL | `/login` |
| Username | `admin` |
| Initial password | The owner’s `PANELS_ADMIN_PASSWORD` value when the seed runs. It must be 16–72 UTF-8 bytes and differ from `PANELS_SEED_PASSWORD`. |
| Destination | `/panel/admin` |

The seed accepts an owner-supplied secret and has no embedded password. An example PowerShell generator for an owner-run seed is shown below. The owner can retain that value in their credential store.

```powershell
$env:PANELS_ADMIN_PASSWORD = node -e "process.stdout.write(require('node:crypto').randomBytes(24).toString('base64url'))"
```

`scripts/panels-seed.mjs` bcrypt-hashes the admin password on creation. It retains an existing admin account and rejects a conflicting use of the `admin` username by another role. The original demo accounts still use `PANELS_SEED_PASSWORD`. **The seed script was never executed during this work.** The owner can apply the migration to the intended database and run `npm run panels:seed` with those two secrets.

## Verification

| Check | Result |
|---|---|
| `npm run typecheck` | Passed with zero TypeScript diagnostics. |
| `npm test` | Passed. **58 of 58 files, 389 of 389 tests.** New coverage exercised PDF validation, duplicate protection, delivery to the correct patient, private file access, reception permissions, and CMS revision and permission conflicts. |
| `npm run build` | Passed with Next.js 15.5.29 and **60 of 60** static pages generated. The build registered the admin panel and catalog routes. |
| Local production HTTP smoke | Passed on an isolated SQLite copy with a test-only admin fixture. It exercised all seven role pages, private headers, the public footer link, admin authorization, the 2,240-slot catalog, persisted survey removal, and accounting due-date persistence. |
| Manual browser checks | The Windows Computer Use native pipe was unavailable both initially and after resetting the browser connection. Browser interactions, screenshot comparison, and layout checks at **320, 640, 1024, and 1280 px** remain unverified. |
| Migration and data | The updated migration succeeded on two isolated SQLite verification databases. The pre-existing test database was restored with the original SHA-256. The application database and login files were preserved. PostgreSQL rollout remains for the owner. |

The only public-site source change was the requested footer link in `src/components/layout/SiteFooter.tsx`. No public-site pages or assets from the ZIP were ported. All **114** reference files under `پلتفرم/` matched the pre-work paths, sizes, modification times, and SHA-256 hashes. The previous demo tree and the owner’s ZIP were preserved. **No commits were made.** HEAD stayed at `dc7c07164572a79790f2d7708c311c5df8032a0b`.
