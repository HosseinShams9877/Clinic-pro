# Admin panel parity report

December 2, 2026 · Clinic-pro

Reviewed all eight admin sections against the extracted updated demo in `.cdp-tmp/updated-demo/site-demo`. The site-editor review used `cms/admin.html`, `cms/admin.css`, and `cms/admin.js`. The other sections were compared with the corresponding scripts in `clinic-panels/`.

## Differences fixed

| Section | Change | Application files |
|---|---|---|
| Shared panel layout | All seven panels use the viewport width. Removed the 740 px and 980 px caps on admin sections and the shared lab publisher. The content fills the area beside the RTL sidebar on desktop and beneath the mobile menu bar on smaller screens. Tables retain their own scroll regions where needed. | `src/styles/panels/index.css`, `src/styles/panels/admin.css` |
| Site editor | Matched the demo’s media order, page and location filters, and replacement and viewing labels. Video rows show whether a video exists. Text fields are editable in the page and section tree and expose `پیش‌نمایش`, `ذخیره پیش‌نویس`, `انتشار`, and `سابقه تغییرات` directly. | `src/modules/admin/components/SiteEditor.tsx`, `src/styles/panels/admin.css` |
| Users and access | Matched `کاربران و دسترسی‌ها`, `＋ کاربر جدید`, and the search, role, and status filters. Search uses names, sign-in usernames, and stored patient or personnel mobile numbers where available. | `src/modules/admin/content/navigation.ts`, `src/modules/admin/components/AdminUsers.tsx`, `src/modules/admin/services/read.ts` |
| Messages | Replaced the flat sent list with `ارسال‌شده`, `پاسخ داده‌شده`, and `بسته‌شده` tabs and counts. Matched the demo’s live subject or recipient search, recipient type, and Jalali send-date range. Added the `＋ پیام جدید` dialog, recipient search, staff-position groups, reply mode, notice mode, threaded replies, and confirmed closure. Existing one-way notices appear under closed. Patient and personnel inboxes can read and reply to their own conversations. | `src/modules/admin/components/AdminMessages.tsx`, `src/components/panel/ThreadBody.tsx`, `src/modules/panels/services/threads.ts`, `src/modules/panels/schemas/threads.ts`, patient and personnel workspaces |
| Personnel requests | Added the demo’s nested status tabs and counts, list columns, and `بررسی` and `جزئیات` actions. Request dates, amounts, notes, and stored responses appear in review. Rejection requires a reason. Approval accepts an optional note. | `src/modules/admin/components/AdminMessages.tsx`, `src/modules/personnel/services/read.ts`, `src/modules/admin/services/mutations.ts` |
| Shifts | Matched `＋ گروه جدید`, `ویرایش اعضا`, `حذف گروه`, `مرور و انتشار`, and `انتشار برنامه`. Calendar cells preload the saved shift and hours. Publication previews prior and proposed shifts for each affected person. Group removal keeps published shifts. | `src/modules/admin/components/AdminOperations.tsx`, `src/modules/admin/services/mutations.ts`, `src/modules/admin/services/records.ts` |
| Customer club | Added `مخاطبان` and persistent manual audience groups. Campaigns can target a selected group. Matched live title, type, and status filters, the six demo type labels, and `کمپین جدید`, `ادامه ویرایش`, and `مشاهده`. The table shows the in-panel channel and records recipient count and publication time for new campaigns. | `src/modules/admin/components/AdminOperations.tsx`, `src/modules/admin/components/ClubAudiences.tsx`, `src/modules/admin/schemas/actions.ts`, `src/modules/admin/services/` |
| Labs | The shared publisher now stretches across the workspace. Reviewed the demo’s `ثبت جواب` and `ارسال‌شده‌ها` tabs and live sent-history search against the existing publisher. | `src/components/panel/LabPublisher.tsx`, `src/styles/panels/admin.css` |
| Loans | Matched the demo’s patient or request-ID search placeholder, request date labels, and `عملیات` heading in the admin and accounting loan table. National-ID lookup remains a distinct `بررسی` action. | `src/components/panel/LoanReview.tsx` |
| Account | Removed the profile-card width cap. Reviewed the account fields and password action against the demo. The application continues to identify accounts by username. | `src/modules/admin/components/AdminOperations.tsx`, `src/styles/panels/admin.css` |

The conversation, shift, and club changes use the existing private panel API, role checks, Prisma records, and React Query snapshots. Conversation messages use the current inbox and admin record tables. This pass added no schema changes or migrations.

## Public sign-in

Chose the footer option. A teal, 44 px-high `ورود به پنل` button with a person icon appears in the first footer block below the clinic introduction. The label is translated in English and Arabic. The native link targets `/login` and has a visible keyboard focus outline. The login page and authentication flow are unchanged.

## Verification

| Check | Result |
|---|---|
| `npm run typecheck` | Passed with zero TypeScript diagnostics. |
| `npm test` | Passed. **391 of 391 tests across 59 files.** Two new service tests exercised conversation ownership, status and closure, and duplicate-safe group delivery. |
| `npm run build` | Passed with Next.js 15.5.29. **60 of 60** static pages generated. |
| Width and overflow | **56 checks passed** in isolated Chromium at **320, 640, 1024, and 1280 px**. The eight admin sections account for 32 measurements. The six other role dashboards account for 24. At every width the shell filled the viewport, the admin content filled its column, and the measured page and workspace had zero horizontal overflow. |
| Footer | **Four viewport checks passed.** The visible button remained within the viewport, accepted Tab focus with a visible outline, and opened `/login`. Desktop and 320 px screenshots were visually inspected. |
| Admin interactions | Browser checks confirmed live message search, recipient type, Jalali send date, request status, user status, and the media and inline text controls. The 320 px and 1280 px message screenshots were visually inspected. |
| Filters across the existing panels | Reviewed the role-panel filter handlers. Searches, selects, dates, and status tabs update their views immediately. No `اعمال فیلتر` control was present in the panel code. |

The interactive desktop Computer Use bridge failed to connect. The viewport and interaction checks used a headless Chromium instance against the production build and an isolated SQLite copy. Screenshots and measurement data are under the ignored `.cdp-tmp/admin-parity/` directory.

## Remaining demo differences

- **Site editor**. Preview remains limited to a content slot. The demo’s embedded full-page preview, companion renderer, and complete unsaved-edit navigation prompt remain pending.
- **Users and account**. Username sign-in is retained. Phone-based identity verification and temporary-password delivery were not ported. The permission model covers supported application actions rather than the full set of demo-only controls.
- **Shifts**. Review and publication cover a person or group for one date. Recurring rotations, date-effective individual overrides, staffing rules, and week-wide draft comparison remain pending.
- **Customer club**. Manual audiences and in-panel sending work. The demo’s visit-based audiences, scheduled or SMS delivery, retry and cancel statuses, multi-step campaign builder, and detailed earning and spending rules remain pending.
- **Messages and requests**. Real records are used in place of the demo’s sample data. The report verifies the status and filter controls and the reply lifecycle. It does not establish pixel-identical styling or a screen-reader pass.

## Preservation

No commits were made. HEAD stayed at `dc7c07164572a79790f2d7708c311c5df8032a0b`. All **114** files in `پلتفرم/` matched their pre-work paths, sizes, modification times, and SHA-256 hashes. The updated demo was read only. Existing database hashes matched their pre-work values, including the restored test database. No seed ran. The public-site edits were limited to the shared footer link and its styles.
