# MedSyn doctor app: reskin reference build

This is the production doctor app (`medask_doctors_app`, sentinel `main` as downloaded on 17 Dec 2026, version 0.3.1) with the new design applied and the extra states added. It has no patient layer.

It is a reference: it shows what each screen and state should look like, and how the change fits the existing code. It is not a branch to merge as it stands.

Three rules were followed.

1. **No new server work.** Every screen talks to an API that production already has. Nothing in `src/api` calls a path that does not exist today.
2. **Same code shape as production.** Same file names, class names, ids, props, store shapes and folder layout. New files follow the same naming.
3. **Features follow production; looks follow the design.** Where production already has a feature (Summarise, PDF, copy, credits), its logic and markup are kept and only its styles change.

## Read the history

The first commit (`300d9b1`) is production, untouched. Everything after it is the reskin and the new states.

`git diff 300d9b1 HEAD` shows every change. Outside `src/demo` and the tests it is 60 files changed, 24 added, 2 removed.

## Run it

Use pnpm (11.9.0). npm install fails on this project.

| What | Command |
|---|---|
| Install | `pnpm install --frozen-lockfile` |
| See every state on sample data, no server needed | `pnpm demo`, then open `/mda/states` |
| Tests | `pnpm test` (67 files, 726 tests) |
| Type check and production build | `pnpm build` |

`/mda/states` lists 129 states with a link to each. Add `&theme=dark` to any link for dark mode.

## How sample data works

Everything for it is in `src/demo/` and loads only when `VITE_MEDASK_DOCTORS_DEMO=true` (`.env.demo`). It replaces `fetch`, `XMLHttpRequest` and Google sign-in with stand-ins that answer in the server's own `{ data, errors }` shape. Screens, stores and the API client do not know it is there, and the production build contains none of it. Each state is reached through the screen's real logic (a server answer, a form step), never through a review switch in product code.

Do not copy `src/demo` into production. It is only for looking at states.

## What each state needs from the server

The states page marks every state as one of three kinds. The lists live at the bottom of `src/demo/demoScenarios.ts`.

| Kind | Count | Meaning |
|---|---|---|
| Reads today's API | 39 | The screen shows an answer the server already gives |
| Front end only | 61 | Nothing is needed from the server |
| Check with the server | 29 | The state depends on a particular code or message. Hover the state for what to confirm |

The "check" states, grouped. The codes below were read from the server code on 17 Dec 2026. `SLO_BUILD_GUIDE.md` has the full state-by-state list.

- **Sign-in and account codes:** `invalid_credentials`, `password_login_unavailable` (account made with Google), `email_already_registered`, `invalid_or_expired_password_reset_token`, a failed reset-email request.
- **Access code codes:** `access_code_not_found`, `expired_access_code`, `access_code_fully_redeemed`, `inactive_access_code`, `duplicate_email_redemption`.
- **Answer stream:** the friendly status words are matched to the status messages the stream sends (`lib/doctorsStatusWords.ts`); the failed answer with Retry; the non-medical reply.
- **Uploads:** the refusal message shown in the question box, including `scanned_pdf_too_large`.
- **Usage:** the bar turns amber at 75 percent and red at 100. The question box shows a notice at 75 and switches off at 100. These are front-end placeholders. The server does not act on the percentage; it refuses a question only for credits (`insufficient_credits`, `no_active_credit_allocation`). A decision is needed.
- **Summary:** the failed summary, and the plugin being switched off.
- **Errors:** conversation not found (`conversation_not_found`, 404), conversation failed to load, server unavailable, session ended (401 after a failed refresh), no access grant.

## What changed, by area

**Look and feel (all screens)**
- `src/assets/css/tokens.css`: design tokens, light and dark. Names match the Figma library. `main.scss` maps production's old `--medask-*` names to them, so untouched code follows the new colours.
- `_doctors-mixins.scss`: shared buttons, fields, dialogs, menus, badges and type sizes. Used inside each component's scoped styles.
- `_doctors-entry.scss`, `_doctors-dialog.scss`: shared pieces for sign-in forms and the Google dialogs.
- Dark mode: `<html data-theme>`, `lib/medaskDoctorsAppearance.ts`, and a small script in `index.html` so the page does not flash. Chosen in Settings. Floating surfaces (menus, dialogs, search, panels on a phone, toasts) use `m.raised-surface`; the sidebar and grey pages use `m.on-grey-surface`.
- New shared components: `DoctorsAlert`, `DoctorsFieldError`, `DoctorsSpinner`, `DoctorsLogo`, `DoctorsFullPageMessage`, `DoctorsConnectionBanner`, `DoctorsSessionExpiredDialog`.
- Font: Inter, served from `public/fonts`. Favicon: the MedSyn mark.

**Sign-in and onboarding**
- Field-level errors under each field (`lib/doctorsFormValidation.ts`).
- Wrong-password, already-registered and access code refusals shown from the server's codes.
- An offline message on sign-in.
- Profile in two steps.
- The Welcome page is gone. A doctor who has just finished setting up lands on the empty chat and sees one toast, once: "You're all set, Dr. Priya Sharma". `/welcome` redirects to the chat.

**Menu (sidebar)**
- Light menu: logo, "Search chats", "New chat", then the chat history, usage and the profile.
- Search, "New chat" and the history scroll together as one panel.
- The menu folds to a strip of icons on wide screens (`isSidebarCollapsed` in the UI store, remembered on the browser). The chat widens when it is folded.
- Loading and empty history states. Rename and delete from the row menu, with a confirm before delete.

**Chat**
- The empty chat is the MedSyn mark and "Ask a clinical question". No sample-question cards.
- Each answer sits in a bordered block, with the coloured Key Points section.
- Friendly status words while an answer is prepared.
- Retry on a failed answer. "Jump to latest" when scrolled up.
- Refused and failed files show inside the question box, not as a toast.
- The files panel starts closed. The "Stored at" footer is removed.
- Search opens on recent chats.

**Top bar: Documents, Summarise, PDF, copy**
- The order is Documents, the plugin's Summarise button, PDF, then the copy icon.
- PDF and copy use production's own code: `lib/conversationExport.ts` and `composables/usePrintDocument.ts`. Nothing new.
- A new conversation shows the title only (`hideActions`).
- On a phone the bar shows the buttons only. See "Phone layout".

**Summarise (production's plugin, shown as a dialog)**
- `src/plugins` keeps production's logic: the registry, the slot, the store, the polling, the review points, the safety list and the server-made PDF.
- The summary opens as a dialog over the chat, not as a side panel. On a phone it fills the screen. This is the one place the plugin's markup changed: `DoctorsSummaryPanel` gains a backdrop around the panel, `role="dialog"`, and closes on Escape or a click outside. Its content, wording, props and events are the same.
- The `<style>` blocks of `SummariseAction`, `DoctorsSummaryPanel`, `DoctorsSummarySection` and `DoctorsSummaryFooter` use the tokens. In the footer, Regenerate sits on the left, Copy and Download PDF on the right.
- Because it is a dialog, it can never sit beside the open files panel and squeeze the chat.

**Phone layout**
- The chat's own bar shows only the buttons on a phone (Documents, Summarise, PDF, copy). The title is already in the phone top bar, so it is not repeated. A new or failed conversation shows no second bar.
- Toasts show under the top bar on a phone, so they never cover the question box.
- A long placeholder in the question box is cut to one line.

**Usage card (production's fields, restyled)**
- Production's script is kept as it is: team, available credits, credits used, the unmetered note, the three "no credits" notices, over limit, and the measurement gaps.
- The card has the new look. One addition: the bar changes colour at 75 and 100 percent.

**Settings and shell**
- One profile form: view first, then edit. Save is enabled only when something changed.
- Appearance (light, dark, follow the device).
- Log out asks first.
- 404 page, offline banner, signed-out dialog, server-unavailable page.
- Toasts can carry a title, a close button, an error tone and one action button.
- Legal pages (terms, privacy, disclaimer) on the tokens.

## The only change in `src/api`

`medaskDoctorsApiClient.ts` gains `onSessionExpired(listener)`. It tells the app when a request was refused and the refresh also failed, so the signed-out dialog can show. No path was added or changed.

## Production code left as it is

- **Patients.** Production's four placeholder patient views and their routes are untouched and stay behind `patientManagement`, which is off. The menu keeps production's "View patients" row for when the flag is on.
- **Plan and Payment** (`DoctorPlanView`, `DoctorPaymentView`): untouched. They only exist when `directSubscription` is on, which it is not. They still use the old colours and are not in the designs, so they need designing before that switch is turned on. Payment now goes to the new chat instead of Welcome.
- **Not used anywhere, untouched:** `DoctorEntryView`, `DoctorsSourceDrawer`, `DoctorsStarterCardGrid`, `api/medaskDoctorsClient.ts`.
- **Removed:** `DoctorWelcomeView` and its feature list, and the unused `public/vite.svg`.

## To confirm before building

1. **Usage at the limit.** See "Usage" above.
2. **Disclaimer page.** `/disclaimer` carries draft wording from the design. It needs the approved text.
3. **Signed-out dialog.** The server ends a session when its refresh token runs out, not after a period without activity. The dialog says "Your session has ended".
4. **Speed modes.** All five of production's modes are kept.

## Not in this build

- The patient layer (records, reports, visit notes, transcription, patient chats).
- Answer feedback (thumbs up or down).
- A Stop button for an answer.
- Show and Hide on the Google password dialogs.

## Tests changed, and why

Existing specs were changed only where they pinned the old look or old copy.

| Spec | Reason |
|---|---|
| `DoctorsBrandingLayouts` | No beta badge; logo through `DoctorsLogo`; token colours |
| `GoogleSignInDialogs` | Copy says MedSyn |
| `DoctorsSidebar` | Scrollbar colours now from tokens |
| `DoctorsChatTopBar` | Button height 36px; PDF now sits before the copy icon |
| `DoctorsComposer` | A refused file shows in the question box, not as a toast |
| `DoctorChatEmptyView`, `DoctorsConversationHistoryFlow` | Starter cards removed from the empty chat |
| `DoctorsStreamingIndicator` | Friendly status words |
| `DoctorsDocumentsPanel` | "Stored at" footer removed |
| `medaskDoctorsChat`, `DoctorChatActiveView`, `DoctorsChatLayout` | Files panel starts closed |
| `DoctorLegalViews` | "Back to MedSyn" |
| `medaskDoctorsUi`, `medaskDoctorsAuth` | New: toast with a button; expired session; server down |

New specs: `DoctorsSidebarFolding`, `DoctorsAllSetToast`. Production's plugin and export specs are unchanged and pass.

Behaviour rules that specs pin in the stylesheets (thin scrollbars, forced-colours, reduced motion, short-height layouts, the mobile menu layer) were kept and only recoloured.
