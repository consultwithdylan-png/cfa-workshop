# Couch Flipping Academy — Workshop Landing Page

Live site: **https://www.couchflippingacademy.com**

> **Since 2026-12-08 the homepage (`/`, `index.html`) is the evergreen training sign-up** (a copy of `training.html`; `/training` still works). The Saturday live-workshop registration page moved to **/workshop** (`workshop.html`). When you edit the evergreen sign-up page, change both `index.html` and `training.html` (keep them identical).
Owner: Dylan Pabia, Couch Flipping Academy LLC (Fortson, GA)

This is the registration page for the free weekly couch-flipping workshop (a webinar that sells the paid Couch Flipping Academy coaching program). Visitors register here, the lead goes to GoHighLevel (GHL), and GHL sends the email/SMS reminders.

> **For AI assistants / new developers:** this README is the source of truth. Read it fully before editing. This repo is **public**, so never commit passwords, API keys, EINs or other private info.

---

## How it works (60-second version)

1. Static HTML/CSS/JS. No framework, no build step.
2. Push to `main` → Cloudflare Pages project `cfa-workshop` auto-deploys in about a minute.
3. `www.couchflippingacademy.com` is a CNAME to `cfa-workshop.pages.dev`. The root domain redirects to `www` (set in GHL).
4. The registration form POSTs to a GHL Inbound Webhook, then sends the visitor to `thank-you.html`.

## Evergreen training (added 2026-12-06)

A second funnel beside the live Saturday workshop: **/training** (sign-up, pick a start time; one every 15 min around the clock; the form offers the next session plus the next noon and 7 PM in the visitor's time, `evergreen.primeTimes`) → **/room?t=<personal token>** (the replay plays in sync like it's live: no controls, late joiners join at the live point, scripted chat from `room-chat.js` plus real attendee chat (live to the same session, replayed later; hide in admin), simulated viewer count, student testimonials loop on the stage before it starts (`evergreen.waitVideos`), Enroll ($497 via /foundingmember) + Book-a-call offers pop up together at 1:00:43 right after the $497 offer, "Ask Dylan" questions get emailed to Dylan). Video since 2026-12-07: YouTube juYLPwlV348 (V2, 1:07:25); chat timed against a transcript of it, reactions always after Dylan asks.
Files: `training.html`, `evergreen.js`, `room.html`, `room.js`, `room-chat.js`; settings in `config.js` → `evergreen`. Backend + tracking live in cfa-academy (`/api/eg/*`); stats at learn.couchflippingacademy.com/admin → **Evergreen** (who watched, how far, drop-off by minute, clicks).
GHL: evergreen sign-ups are only sent to GHL when `evergreen.ghlWebhookUrl` is set (needs its own workflow, not the Saturday one).

## Files

| File | What it is |
|---|---|
| `index.html` | Homepage = evergreen training sign-up (identical copy of `training.html`). |
| `workshop.html` | The Saturday live-workshop landing page (was `index.html` until 2026-12-08). Sections, top to bottom: HERO (headline, video, "what you'll learn", countdown, form) → PAIN → TESTIMONIALS → WHY COUCHES → FAIL POINTS → ROADMAP → WHO IT'S FOR → FRAMEWORK → FAQ → FINAL CTA → legal footer. Each section starts with an HTML comment like `<!-- HERO -->`. |
| `thank-you.html` | After registering: confirms the seat, offers add-to-calendar, and has the "showroom" mini-game where visitors walk around and meet students. |
| `game.js` | The thank-you page game (canvas). A furniture showroom with couches, L/U sectionals, a counter, and student "booths". Student lines are in the `STUDENTS` object; the store sign text is drawn in `drawFloor`. Joystick sits on the right side on touch devices. |
| `config.js` | **The settings file.** Workshop schedule, Zoom link, GHL webhook URL, GHL time zone. Most routine changes happen here. |
| `app.js` | Works out the next workshop date, runs the countdowns, YouTube lightbox, the form submit to GHL, and visit stats (`CFA_TRACK`). |
| `styles.css` | All styles. Design tokens are at the top (`:root`). Newer additions are appended at the bottom. |
| `privacy.html`, `tos.html` | Privacy Policy and Terms (served at `/privacy` and `/tos`). Both include the SMS/text-messaging sections required for A2P 10DLC. **Don't remove those.** |
| `couch-scene.jpg` | Hero background photo (the gray sectional against a brick wall). |

The logo image is hosted on GHL's CDN (`assets.cdn.filesafe.space/...`), not in this repo.

## Visit stats

Every page load sends a tiny `view` signal, and a valid form submit sends `optin`, to `statsUrl` in `config.js` (the course platform's `/api/track`). See the numbers at **learn.couchflippingacademy.com/admin → Landing page**: page views, unique visitors, opt-ins, conversion rate, and where visitors came from.

- No cookies and nothing personal is sent. The visitor's source (utm tags or referring site) is kept in `sessionStorage` for that tab only, so an opt-in is credited to the same source.
- Tag links you post or run as ads with `?utm_source=facebook&utm_campaign=ad-name` to see them by name.
- A valid form submit also sends a copy of the sign-up (name, email, phone only if they opted in to texts, workshop date, source) to `leadsUrl`, for the pipeline at **/admin → Leads**. GHL still gets every lead from the webhook as before.
- **Personal join links:** that sign-up call replies with the person's own link (`learn.couchflippingacademy.com/join/<token>`), and the form sends it to GHL as `webinar_link` instead of the plain Zoom link. So every reminder using `{{contact.webinar_link}}` carries their personal link, and tapping it during the workshop marks them Attended in **/admin → Leads** before opening Zoom. If that call fails or takes over 3 seconds, the plain Zoom link is used and the sign-up still goes through. The Zoom link itself still comes from `config.js`.
- Set `statsUrl: ""` or `leadsUrl: ""` to turn either off. The tracking code lives in the `cfa-academy` repo (`functions/api/track.js`).

## Workshop schedule (`config.js`)

- Every **Saturday at 6:00 PM Eastern**, 2 hours, same recurring Zoom link every week.
- The page always shows the next upcoming session. It rolls forward on its own 2 hours after each start, and handles EST/EDT automatically.
- To skip a week, add the date to `schedule.skip`, e.g. `["2026-11-28"]`.
- For a one-off extra session, add it to `workshops`, e.g. `{ start: "2026-12-03T19:00:00-05:00", zoom: "..." }`.
- `ghlTimeZone` **must match** GHL → Settings → Business Profile → Time Zone. It's currently `America/Los_Angeles` (Pacific). If the GHL account is switched to Eastern, change this to `America/New_York`.

## Registration form → GoHighLevel

The form asks for full name, email, phone, and an **optional, unchecked SMS consent checkbox**.

- The phone number is only sent when the SMS box is checked. This is required for A2P compliance; keep it that way.
- Repeat sign-ups: `/api/lead` replies `dup: true` when that email is already registered for the same workshop (any device), and the page then skips the GHL webhook (no second reminder sequence or alert). The browser also remembers the email + workshop it registered. Submitting the same email for the same workshop again skips GHL and /api/lead (no repeat confirmation or alert) and goes straight to the thank-you page. A different email or a later workshop goes through.
- If someone types a phone but leaves the box unchecked, the first submit highlights the box and asks once ("tap again to register without texts"). The second submit goes through. The box stays optional and unchecked.
- The fields are sent form-encoded to `ghlWebhookUrl`:
  - `full_name`, `first_name`, `last_name` (the name is split at the first space)
  - `email`, `phone`, `sms_consent` (`yes`/`no`), `source`, `page`
  - `webinar_datetime` (`MM-DD-YYYY HH:MM` in the GHL account time zone), `webinar_iso`, `webinar_label`, `webinar_link` (the person's personal join link, see Visit stats)

GHL sub-account **"Couch Flipping Academy"**. Workflow **"CFA Workshop – Registrations"** (published):

1. Inbound Webhook trigger.
2. Create/Update Contact, including custom fields Webinar Date, Webinar Label and Webinar Link.
3. Add tag `workshop-registrant`.
4. Send the confirmation email and SMS.
5. Remind 1 day before (email), 1 hour before (SMS), and at start (SMS "We're LIVE").

All messages use `{{contact.webinar_label}}` / `{{contact.webinar_link}}`. There are no hard-coded dates. Re-entry is allowed, so people can register again for a later week.

If you rename or add form fields, update the GHL workflow mapping too.

## Email & SMS sending (configured in GHL, not in this repo)

- **Email:** sent through GHL/LeadConnector (Mailgun) from the dedicated sending domain `mg.couchflippingacademy.com`.
  - From: "Dylan from Couch Flipping Academy" `<dylan@couchflippingacademy.com>`.
  - Replies come back into GHL Conversations and are forwarded to Dylan's Gmail.
- **SMS:** A2P 10DLC registered under Couch Flipping Academy LLC; the brand and campaign are approved. It sends from the business's Atlanta (470) number in GHL.
  - The SMS consent wording on `index.html`, `privacy.html` and `tos.html` was submitted as part of that registration. If you change it, keep the same disclosures: message types incl. promotional offers, "msg frequency varies", "msg & data rates may apply", STOP/HELP, "consent not required", and links to Privacy and Terms.
- **DNS** for couchflippingacademy.com is managed in GHL (Settings → Domains). The domain does not support nameserver changes. Records:
  - `www` → Cloudflare Pages
  - Root A record (GHL redirect)
  - Mailgun records on `mg.`

## Brand / design

- Colors (in `:root`): navy `#040a1f`–`#10276a`, blue `#1f8bff`, blue-2 `#38b6ff`, cyan `#5fd4ff`, muted text `#b8c7e6`, red `#ff3b4a`.
- Fonts (Google Fonts): **Bebas Neue** for headlines, **Barlow Condensed** for labels/kickers, **Inter** for body.
- The look matches the webinar slides: dark navy, glowing electric-blue borders, condensed all-caps headlines, a `.grad` blue gradient on key words.
- Reuse existing classes (`.slide`, `.wrap`, `.panel`, `.kicker`, `.grad`, `.blue`, `.btn`) before adding new ones.

## Editing checklist

1. Change the files and preview both desktop (about 1280px wide) and mobile (about 390px wide).
2. Commit to `main`. Cloudflare deploys automatically.
3. Check the live site: hard-refresh www.couchflippingacademy.com.
4. If you touched the form or `app.js`, submit a test registration and confirm the contact shows up in GHL with the right webinar date. Then delete the test contact.

## Content notes

- Testimonial videos are YouTube IDs on `data-id` attributes (`index.html` TESTIMONIALS section).
- The footer has the earnings disclaimer and the LLC's name, address and phone. Keep them.
- Earnings-type claims ($ amounts, testimonial numbers) should be reviewed before running paid ads.

## Workshop chat links (/enroll, /call)
Short links Dylan pastes in the Zoom chat during the pitch:
- `couchflippingacademy.com/enroll` forwards to the $799 checkout (mid-pitch).
- `couchflippingacademy.com/foundingmember` forwards to the $497 Founding Member checkout (COPE prod_fal1HLuO; the evergreen room's Enroll button).
- `couchflippingacademy.com/call` is the book-a-call page (`call.html`, `call.js`): questions first (work, goal, hours, truck, experience, ready to invest, notes), saved to the course app (`applyUrl`, also sent to GHL (`ghlCallWebhookUrl` → workflow "CFA Book-a-Call Answers": contact field Call Application, tag call-application, contact note) and → /admin → Leads, stage Booked a Call, and emailed to Dylan), then the GHL calendar from `links.call` with name/email/phone prefilled. Meta events: CallLinkClick on view, SubmitApplication on submit.

Change where they point in `config.js` → `links`. Each click is counted as a view of `/enroll` or `/call` (learn.couchflippingacademy.com/admin → Landing page → Pages). These don't count toward landing-page visitors or conversion rate. Files: `enroll.html` + `go.js` (redirect), `call.html` + `call.js` (questions + calendar).

## Changing the workshop day/time (checklist)
1. Edit the recurring Zoom meeting ("Free Couch Flipping Training – Couch Flipping Academy", ID 895 1425 7607) to the new day/time. Editing keeps the same link.
2. People already registered for the old time: update their GHL custom field **Webinar Date** (and Webinar Label) to the new session so their reminders reschedule, and update `leads.workshop_at` in the course app (cfa-academy D1) so their join link still counts attendance.
3. Send them a "we moved to [new day/time], same link" email + SMS (Dylan approves the wording first).
4. Change `schedule` in `config.js` (or add one-off sessions to `workshops`), commit, and check the live countdown.

## Meta (Facebook) Pixel
`pixel.js`, loaded on every page after `config.js`. Off until `metaPixelId` is set in `config.js`.
- `PageView` on every page, `Lead` when the sign-up form submits (with hashed email + name for matching; phone is never sent, per the SMS consent terms), `InitiateCheckout` on /enroll, custom `CallLinkClick` on /call.
- Lead carries an `event_id` so a server-side Conversions API copy can be de-duplicated later.
- privacy.html mentions the pixel in Cookies & Tracking. The SMS sections are unchanged.

### Evergreen reminders (GoHighLevel)
The server (cfa-academy `functions/api/eg/register.js`) posts every evergreen sign-up to the GHL workflow **"CFA Evergreen Training – Reminders"**: confirmation email + text, 1-hour text + email, 5-minute text, and a "haven't joined yet" text 20 minutes in for anyone not tagged `evergreen-attended`. That tag comes from **"CFA Evergreen Training – Joined (tag)"**, pinged by the server the first time someone shows up in the room. Messages use `{{inboundWebhookRequest.webinar_label}}` / `webinar_link`, never the Saturday contact fields. Texts only go to people who checked the SMS box (no consent = no phone sent).

When you change `room.js`, `room-chat.js`, `evergreen.js` or `config.js`, bump the `?v=` on their `<script>` tags in `room.html` / `training.html`, or returning visitors keep the old cached copy.

## Couch Flipping Masterclass ($27 paid seat, added 2026-12-11)
`/masterclass` (`masterclass.html`) sells a $27 seat to the live Saturday session, aimed at baby-steppers (get out of debt faster, save more, give more generously). Every button goes to `/getticket` (`getticket.html` + `go.js`), which counts the click, fires Meta `InitiateCheckout`, and forwards to `config.js` → `links.masterclass` (the COPE checkout). While that's `""`, the buttons just come back to /masterclass. Page copy promises the Zoom link by email (and text if opted in) right after checkout. Dylan doesn't want the page to mention the Academy offer or any back-end pitch, so keep it off this page. The free `/workshop` page is unchanged. COPE sends buyers to `/masterclass-thanks` (`masterclass-thanks.html`, set in the COPE product's Thank you page) with `?order=`; it fires the browser Purchase with event id `mc-<order>` (amount from cfa-academy `/api/mc-order`), matching the server Purchase from the COPE webhook so Meta counts it once.

### Masterclass step 1 (/getticket)
`getticket.html` + `mc-optin.js`: name, email, phone (required) and the optional, unchecked SMS box. Sends them to cfa-academy `POST /api/mc-optin` (saved in Leads as source `masterclass-optin`), then `go.js` (`window.CFA_GO`) forwards to COPE with the Facebook ids/UTMs as before. If saving fails or takes 3+ seconds, it still goes to checkout. COPE links can't be prefilled, so buyers type name/email again there.

## Paid funnels: guide and recorded Masterclass (branch `two-funnels`, built 2027-01-01, not live)
Two funnels, both ending in the $49/month Academy founding membership:
- **Funnel 1:** `/first-flip` ($7 "Your First Couch Flip" guide; the $27 recorded Masterclass is the order bump) → `/guide-thanks` (offers the Masterclass to anyone who skipped the bump) → `/masterclass-training` → `/academy-offer` → `/get-the-app`.
- **Funnel 2:** `/masterclass-training` ($27 recorded Masterclass) → `/academy-offer` ($49/month) → `/get-the-app`.

The live $27 Saturday seat page `/masterclass` is separate and unchanged. Settings are in `config.js` → `funnel`; every offer is `live: false` with no checkout link, so buttons read "Opening soon". On `*.pages.dev` preview copies, `config.js` turns off the Meta pixel and visit stats and shows the buttons as buyers will see them, but no checkout opens.
Pages and graphics were recovered from Dylan's Dec 31 review drafts (the ChatGPT guide mockup is `img/ff/guide-mockup.webp`; Masterclass box and 3-part graphic are `img/mc/masterclass-box.webp` and `img/mc/masterclass-mockup.webp`). The cfa-academy side from Dec 31 (Masterclass-only app accounts, order check, price test stats) was not recovered, so `funnel.statusUrl` is "" and `/guide-thanks` offers the Masterclass without checking other devices.
To go live: make the COPE products (guide $7, recorded Masterclass $27, Academy $49/month), put each product link in `config.js` → `funnel.*.checkout`, set COPE's thank-you pages (guide → /guide-thanks, Masterclass and bump → /academy-offer, Academy → /get-the-app), set the Masterclass as the guide's order bump in COPE, add refund terms, set `recordingReady: true` once it's recorded, then `live: true`.
