# MedSyn reskin: how to build it with Slo

For the developer taking the reskin into the production doctor app (`medask_doctors_app` in sentinel). Written 17 Dec 2026.

## 1. What you are building

A design reskin of the doctor app that is live today. Same features, same APIs, new look, plus the small states a real user runs into (a wrong password message under the field, an offline banner, a 404 page, a signed-out dialog, dark mode).

- **No backend work.** Every screen uses an API production already has.
- **No patient layer.** That comes later as its own piece of work.
- **No new features.** Summarise, PDF, copy, attachments, credits and search already exist in production. They keep their behaviour and get the new look.

## 2. What you have

| Item | What it is for |
|---|---|
| This repository (`medsynreskin`) | The reference build: your production code with the reskin applied |
| The click-through | The same build running on sample data, so you can see every screen |
| The states page (`/states` on the click-through, `/mda/states` locally) | All 129 states, one link each. Add `&theme=dark` for dark mode |
| `REFERENCE_BUILD.md` | Every change by area, what was left as production has it, and what to confirm |
| The Figma files | The design source: design system, web app |

The first commit is production untouched (sentinel `main`, 17 Dec 2026). Everything after it is the reskin. `git diff 300d9b1 HEAD` shows every change, and `git diff 300d9b1 HEAD -- <file>` shows the change to one file.

The reference build uses your file names, class names, props, store shapes and folder layout, and follows `AGENTS.md`. It passes type check and all 726 tests, including production's own plugin and export tests.

## 3. How to use the reference build with Slo

Treat the reference build as the worked answer, and let Slo do the work in sentinel through its normal two workflows (Specification Development, then Code-Test-Review). Do not copy the folder over production in one go: production keeps moving, and the review steps are where mistakes get caught.

**Give Slo access to it.** Clone `medsynreskin` next to your sentinel checkout and name its path in each request, under Screens and references. Slo reads files and images, so it can open the reference component, its diff and a screenshot.

**What goes in a request, and what does not.** Slo finds file paths, symbols and conventions by reading the code, so the requests below carry only what it cannot find: the outcome, the rules, what is out of scope, and how to tell it is done. They name the reference build as the place to look, not a list of files to change.

**Do not bring across `src/demo`.** It is sample data for the click-through. Production does not need it. The same goes for `.env.demo`, `vercel.json` and the two `demo` scripts in `package.json`.

**Run in manual mode** for the first request, and read the context bundle before the spec is drafted. Check that Slo has picked up the reference build and has understood "restyle, do not rewrite".

## 4. The order to build in

Six requests, in this order. Each one leaves the app working and can be merged by itself. The first is the base for all the others.

| # | Request | Depends on |
|---|---|---|
| 1 | Design foundations and dark mode | none |
| 2 | App shell: menu, search, usage card, dialogs, toasts, error pages | 1 |
| 3 | Chat: empty chat, conversation, question box, files panel, top bar | 1, 2 |
| 4 | Summary as a dialog | 1, 3 |
| 5 | Sign-in and onboarding | 1 |
| 6 | Settings and legal pages | 1, 2 |

After request 1 the app already looks different, because production's old colour names are pointed at the new colours. Screens not yet restyled keep working.

## 5. The requests

Each block below is ready to save as `request.md` in its own numbered folder under your feature-requests root. Replace `<reference>` with the path to your clone of `medsynreskin`.

### Request 1: Design foundations and dark mode

```
## What this is
The doctor app gets one shared set of design tokens (colours, type sizes,
spacing, radii, shadows) and one set of shared styles (buttons, fields,
dialogs, menus, badges). Today colours and sizes are written into each
page. After this, a colour or button change is made in one place. The app
also gets a dark mode.

## Rules
- Token names match the Figma library. Do not rename them.
- The old --medask-* colour names stay, pointed at the new tokens, so
  screens not yet restyled keep working.
- Dark mode is set on the html element. It follows the device by default
  and can be chosen later in Settings. The page must not flash light
  before turning dark.
- Floating surfaces (menus, dialogs, panels over the page) are lighter
  than the page in dark mode, not darker.
- The font is Inter, served by the app. The logo and favicon are MedSyn.
- No screen layout changes in this request.

## Out of scope
Restyling individual screens. Each later request does its own area.

## Done when
- The tokens and shared styles exist and the app builds and passes tests.
- Every existing screen still works and picks up the new colours.
- Switching the html element to dark turns the whole app dark with
  readable text, and to light turns it back.
- The browser tab shows the MedSyn mark and the title MedSyn.

## Open questions
None.

## Screens and references
<reference>/REFERENCE_BUILD.md, section "Look and feel".
The token and shared style files under <reference>/src/assets/css.
```

### Request 2: App shell

```
## What this is
The parts of the app that stay on screen around every page: the menu, the
search, the usage card, the profile menu, and the dialogs, toasts and
full-page messages. They get the new design and the states a doctor meets
when something goes wrong.

## Rules
- The menu is light, not dark blue. It has the logo, "Search chats",
  "New chat", the chat history, usage, and the profile.
- Search, "New chat" and the history scroll together. The logo stays at
  the top; usage and the profile stay at the bottom.
- On wide screens the menu folds to a strip of icons and remembers the
  choice on that browser. New chat and search stay reachable when folded.
- Search opens on recent chats before anything is typed. Ctrl K opens it.
- The usage card keeps every field and message it shows today (team,
  credits, the no-credits notices, over limit, unmetered, measurement
  gaps). Only its look changes.
- Deleting a chat asks first. There is no Undo.
- Logging out asks first.
- When the browser is offline, a banner says so and the question box is
  switched off until the connection returns.
- When the session ends and cannot be renewed, a dialog says the doctor
  has been signed out and takes them to sign in.
- A page that does not exist shows a 404 page. A conversation that does
  not exist, a page that fails to load and an unreachable server each
  show their own full-page message.
- Toasts can carry a title, a close button, an error look and one button.
- The production patients entry in the menu stays as it is, behind its
  flag.

## Out of scope
The patient layer. The Plan and Payment pages.

## Done when
- States C9, C11, T8, S3, S4, S5, S7 and S8 on the states page match the
  reference build in light and dark, on a wide screen and on a phone.
- The usage card's existing tests pass unchanged.

## Open questions
- The usage bar turns amber at 75 percent and red at 100. Is that the
  right threshold, or should credits drive it? Owner: backend.
- The signed-out dialog says "after a period without activity". Does that
  match the session rule? Owner: backend.

## Screens and references
<reference>/REFERENCE_BUILD.md, sections "Menu (sidebar)" and "Settings
and shell". Run the reference build and open the states named above.
```

### Request 3: Chat

```
## What this is
The chat itself: the empty chat, a conversation, the question box, the
files panel and the top bar, in the new design.

## Rules
- The empty chat shows the MedSyn mark and "Ask a clinical question".
  No sample-question cards.
- An answer sits in a bordered block. Key points keep their coloured
  section. The answer arrives structured from the server as it does
  today; do not change how it is parsed.
- Citation tags stay exactly as production shows them.
- While an answer is prepared, the status line uses fixed, friendly words
  matched to the status messages the server sends.
- A failed answer shows Retry.
- "Jump to latest" appears when the doctor has scrolled up.
- A refused or failed file shows inside the question box with the
  server's message, not as a toast.
- The files panel starts closed. It keeps both tabs. The "Stored at"
  line is removed.
- The top bar order is Documents, the plugin actions, PDF, copy. PDF and
  copy use the export code production already has. A new conversation
  shows the title only.
- On a phone the chat's bar shows the buttons only, because the phone top
  bar already carries the title. Toasts show under the top bar, not over
  the question box.
- All five speed modes stay.
- There is no Stop button and no answer feedback.

## Out of scope
The summary panel (request 4). Any change to the chat API or the stream.

## Done when
- States C1, C2, C3, C6 and C14 on the states page match the reference
  build in light and dark, on a wide screen and on a phone.
- Asking a question, a follow-up, attaching a file, copying and saving a
  PDF all work against the real server.

## Open questions
- The friendly status words are matched to a list of server status
  messages. Is the list complete? Owner: backend.
- The question box shows a notice at 75 percent usage and switches off at
  100. Is that wanted, and what does the server do at the limit?
  Owner: backend and product.

## Screens and references
<reference>/REFERENCE_BUILD.md, sections "Chat" and "Top bar".
```

### Request 4: Summary as a dialog

```
## What this is
The Summarise button and the clinical summary get the new design, and the
summary opens as a dialog over the chat, not as a panel beside it. Nothing
about how a summary is made, checked or downloaded changes.

## Rules
- The summary is a centred dialog on wide screens and fills the screen on
  a phone. Escape, the close button and a click outside all close it.
- The plugin's logic, wording, polling and PDF download stay as they are.
  The only markup change is the dialog wrapper around the panel.
- The safety block, the review points and the disclosure keep their
  content and order.
- In the footer, Regenerate is on the left; Copy and Download PDF are on
  the right. On a phone the three share one row.
- The dialog can be open over the files panel. The two never sit side by
  side.

## Out of scope
Any change to the summary plugin's behaviour or API.

## Done when
- State C15 (being written, ready with review points, failed, switched
  off) matches the reference build in light and dark, on a wide screen
  and on a phone.
- The plugin's existing tests pass unchanged.

## Open questions
None.

## Screens and references
<reference>/src/plugins/summary/components. `git diff 300d9b1 HEAD` on
DoctorsSummaryPanel.vue shows the wrapper and the styles.
```

### Request 5: Sign-in and onboarding

```
## What this is
Sign in, create account, forgot and reset password, the Google dialogs,
profile setup and the access code page, in the new design, with clear
messages when something is wrong.

## Rules
- A mistake in a field shows under that field, in words.
- Wrong email or password, an account that already exists, an expired
  reset link and each access code refusal show the message that fits the
  code the server sends. No new server codes.
- Sign-in says so when the browser is offline.
- Google sign-in behaves exactly as today.
- Profile setup is two steps.
- The Welcome page is removed. A doctor who has just finished setting up
  lands on the empty chat and sees one message, once, that leaves by
  itself: "You're all set, <name>". The old /welcome address goes to the
  chat.
- The product is called MedSyn everywhere.

## Out of scope
Email verification codes. Sign in with Apple. Any change to the auth API.

## Done when
- States A1, A2, A3, A5, A6, A8, A9 and A10, and C1 "First time", match
  the reference build in light and dark, on a wide screen and on a phone.
- A new doctor can register, fill in the profile, enter an access code
  and reach the chat against the real server.

## Open questions
- Confirm the code the server sends when an account was made with Google
  and the doctor tries a password. Owner: backend.

## Screens and references
<reference>/REFERENCE_BUILD.md, section "Sign-in and onboarding".
```

### Request 6: Settings and legal pages

```
## What this is
Settings (profile, appearance, subscription) and the legal pages (terms,
privacy, disclaimer), in the new design.

## Rules
- The profile is shown first and edited on request. Save is enabled only
  when something changed.
- Appearance offers light, dark and follow the device.
- Subscription shows the access the doctor has, or that there is none.
  There is no Deactivate button.
- The legal pages keep production's text. The link back says
  "Back to MedSyn".

## Out of scope
Plan and Payment pages. Account deletion.

## Done when
- States T2, T5 and T9 match the reference build in light and dark.
- Saving the profile works against the real server.

## Open questions
- The disclaimer page carries draft wording. It needs the approved text.
  Owner: Centrix.

## Screens and references
<reference>/REFERENCE_BUILD.md, section "Settings and shell".
```

## 6. States that depend on the server

The states page marks each state with a dot.

| Dot | Count | Meaning |
|---|---|---|
| Green | 39 | Reads an answer the server gives today |
| Grey | 61 | Front end only |
| Amber, dashed | 29 | Depends on a server code or message. Hover it to see what to confirm |

Go through the 29 amber states with the backend before or during the request they belong to. They are listed in `REFERENCE_BUILD.md` under "What each state needs from the server". The sample server in the reference build shows the code each one expects.

## 7. Checking your work

- Open the same state in your build and in the click-through, side by side, in light and dark, wide and phone width.
- The reference build's tests show which existing specs had to change and why (`REFERENCE_BUILD.md`, "Tests changed, and why"). Expect the same specs to need the same change.
- Production's plugin, export and usage card tests should pass without edits. If one fails, the restyle has touched behaviour.

## 8. Not part of this work

- The patient layer.
- Plan and Payment pages (switched off in production, not designed).
- Three production files that nothing uses: the old entry view, the source drawer and the starter cards. They are untouched in the reference build.
- The mobile apps.
