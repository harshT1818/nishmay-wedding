# Make your own wedding website with Claude

This guide turns this project into a website for your wedding. You bring the
details, photos and card; Claude does the editing. It is written for both of you:

- **You:** read [Start here](#start-here) and [What to gather](#what-to-gather).
- **Claude:** read the whole file before changing anything.

## Start here

You need:

- a copy of this project on your computer
- [Claude Code](https://claude.com/claude-code)
- [Node.js](https://nodejs.org) 22 or later
- free accounts on [GitHub](https://github.com), [Supabase](https://supabase.com) (the database) and [Vercel](https://vercel.com) (the hosting)

Open the project folder in Claude Code and paste this:

> Read docs/TEMPLATE.md completely and help me turn this project into my own
> wedding website. First ask me for the details in "What to gather", a few at a
> time. Then follow the steps in order, show me each page as it is ready, and
> tell me exactly what to click whenever something needs my account. Don't guess
> any name, date, time, venue or translation: ask me.

## What you get

| Address | What it is | Who sees it |
| --- | --- | --- |
| `/i/<private link>` | The invitation. Each guest gets their own link, showing their name and only the ceremonies they are invited to | That guest |
| `/save-the-date` | An animated save-the-date with music, calendar and WhatsApp buttons | Anyone |
| `/live` | For the wedding days: what's happening now, announcements, and photos guests upload | Anyone |
| `/admin` | Guests, links, replies, ceremony details, the live page and photo approval | You, after signing in at `/login` |

The invitation runs in this order: doors that open on a tap (and start the
music), cover, shloka, letter, couple photos, countdown, ceremonies with
timings, directions and calendar buttons, the seven steps around a 3D fire,
families, RSVP, the printed card to flip through, and a closing scene. Guests
can switch between English and Gujarati.

There are two kinds of link. A **named link** greets one guest or family and
takes an RSVP. An **open link** has no name and no RSVP, for sending to a group.

## What to gather

**Needed**

- Both names as they should appear, full names, and the hashtag if you have one
- Every ceremony: name, date, start time, venue, full address, Google Maps link
- The timings inside each main ceremony (for example, ring ceremony 5:30 pm, dinner 8 pm)
- Parents' names, and anyone else to list: grandparents, siblings, late elders
- The invitation wording, in each language you want
- Three portrait photos of the couple
- Music you have the right to use, as an MP3 (about 1 MB or less)
- Who is invited to which ceremonies (this can come later, in the admin)

**If you have them**

- The printed card as a PDF or high-resolution scans. The colours, artwork and wording can all come from it
- Dress codes and notes for guests

---

The rest of this guide is mainly for Claude.

## Rules for Claude

1. **Never invent facts.** Names, dates, times, venues, relationships, shlokas and
   blessings come from the couple or their card. If two sources disagree, ask.
2. **Mark unchecked text.** Comment `// VERIFY` beside every translation or line you
   wrote yourself, and give the couple the list to check with a fluent speaker.
   Existing `VERIFY` comments belong to the previous wedding; replace that text.
3. **Secrets stay in `.env.local`.** Never print, commit or paste them in chat.
   Have the user fill the file in.
4. **Local development uses the real database.** Once `.env.local` is filled in,
   anything saved from `localhost` is saved for real. Check pages with the sample
   invitations below, and never send test RSVPs to a real guest's link.
5. **Read the bundled Next.js docs** in `node_modules/next/dist/docs/` before using
   a Next.js API. This version differs from older ones; for example, `proxy.ts`
   replaces `middleware.ts`.
6. **Ask before** pushing, deploying, or running SQL on a database that has data.

## Step 1: See it running

```bash
npm install
npm run dev
```

Sample invitations work without a database, in development only. They are
defined in `data/invitations.ts`:

| Open | To check |
| --- | --- |
| `/i/demo-all` | Every ceremony |
| `/i/demo-wedding-only` | A wedding guest |
| `/i/demo-sangeet-only` | A guest who isn't invited to the wedding itself |
| `/i/demo-undated` | Ceremonies with no date yet |
| `/i/demo-none` | No ceremonies |
| `/i/demo-open` | An open link: no name, no RSVP |
| `/i/demo-long-name` | A very long guest name |

`/save-the-date` also works now. `/live` and `/admin` need the database (step 5).

## Step 2: Remove the previous wedding

The names, photos, card and music here belong to another couple. Start with a
new Git history too, so their files don't stay in your repository's past.

1. If the project came with a `.git` folder, **confirm with the user that this is
   their own copy**, then delete that folder and run `git init`.
2. Delete `Kankotri_Card.pdf`, the save-the-date PNG in the project root,
   `private/kankotri/`, `public/kankotri/pages/`, `public/images/` and
   `public/audio/wedding-theme.mp3`. Replacements are in step 4.
3. Delete the unused starter images: `public/next.svg`, `vercel.svg`, `file.svg`,
   `globe.svg` and `window.svg`. Do this along with `app/page.tsx` in step 3, which
   uses two of them.
4. Keep the ornaments in `public/kankotri/icons/` only if the couple has the
   right to use them. They were cut from the previous couple's card.

When personalising is finished, search the project for the previous couple's
first names, surnames, combined nickname, hashtag, city, venues, month and
year. Nothing should be left.

## Step 3: Put in the new details

Most of the text is in the two content files. The rest is written directly into
the pages listed here, so work through every row.

| File | What to change |
| --- | --- |
| `content/kankotri.ts` | Nearly all invitation text in both languages: names, families, letter, shlokas, vows, dates. Also `invitedDates()` near the end, where the month, year and city are written in |
| `content/ceremonies.server.ts` | The three main ceremonies: titles, date, tithi, end time, venue, timings |
| `data/invitations.ts` | Sample invitations. Match them to the new ceremonies |
| `app/layout.tsx` | Browser title and description |
| `app/page.tsx` | **Still the Next.js starter page.** Replace it, for example with a redirect to `/save-the-date` |
| `app/i/[invitationId]/page.tsx` | Link preview title, description and city |
| `app/save-the-date/page.tsx` | Page title and description |
| `components/save-the-date/SaveTheDateExperience.tsx` | `SHARE_TEXT`, calendar title and dates, names, date, city, hashtag |
| `app/live/page.tsx`, `components/live/HappeningNow.tsx`, `components/live/UploadMoment.tsx` | Names and hashtag |
| `components/kankotri/Moments.tsx` | Photo list and descriptions |
| `components/kankotri/Tithi.tsx` | The year in the hidden heading for screen readers |
| `lib/invitations/ceremonies.ts` | Couple's names in calendar entries |
| `components/admin/GuestAdmin.tsx` | WhatsApp message, shared image name, CSV file name |
| `components/admin/AdminShell.tsx`, `app/admin/layout.tsx`, `app/login/layout.tsx`, `app/login/page.tsx` | Admin titles, dates and names |
| `components/invitation/WeddingExperience.tsx` | `LANG_KEY`, the browser storage name |
| `package.json` | Project name |

### Which date and venue wins

The database and `content/ceremonies.server.ts` can both hold a ceremony's date,
start time and venue:

- **The database wins** wherever it has a value. Blanks fall back to the content file.
- Titles, inner timings, tithi, verse and card page always come from the content file.
- If they differ, the admin dashboard flags it.

The full rule is at the top of `lib/invitations/ceremonies.ts`.

### Ceremonies and their designs

A ceremony's `slug` in the database picks its design, through `SLUG_KINDS` in
`content/ceremonies.server.ts`:

| Slug | Design | Detailed timings |
| --- | --- | --- |
| `pre-wedding-rituals` | mangalik | Yes |
| `engagement-sangeet` | sangeet | Yes |
| `marriage` | parinay | Yes. The countdown aims at its first timing |
| `mehendi` | mehendi | No, a single start time |
| `kankotri` | kankotri | No, a single start time |
| Anything else | Matched by keyword, otherwise `other` | No |

To give a new ceremony its own design, add its kind to `EventKind` and
`eventThemes` in `content/kankotri.ts`, and its slug to `SLUG_KINDS`.

## Step 4: Artwork, photos and music

Keep the same file names and shapes, and no code needs to change.

| File | Size used | Notes |
| --- | --- | --- |
| `public/kankotri/cover-blank.jpg` | 2400×1484 | Cover background, with an **empty** frame where the names go |
| `public/kankotri/cover.jpg` | 2400×1484 | Cover with names; art for the kankotri ceremony |
| `public/kankotri/palace-stage.jpg` | 2400×1591 | Behind the letter |
| `public/kankotri/stationery-7.jpg` | 2000×1290 | Behind the RSVP |
| `public/kankotri/chhatri-left.jpg`, `peacock-garden.jpg`, `arch-centre.jpg`, `chhatri-right.jpg` | 1400×1400 | Ceremony art: mangalik, sangeet, parinay, mehendi. Keep the subject centred, as phones and desktops crop differently |
| `public/kankotri/elephant.png` | Transparent PNG | Walks in at the end |
| `public/kankotri/icons/*.png` | Transparent PNG | Single-colour line art; the site recolours it. Names are listed in `IconName` |
| `public/kankotri/og-cover.jpg` | 1200×630 | Link preview. Names in the middle, as WhatsApp may crop it square |
| `public/kankotri/share-card.jpg` | 1080×1350 | Sent with the WhatsApp message from phones |
| `public/images/couple1.jpeg` to `couple3.jpeg` | Portrait | Couple photos. Resize to about 1600 px tall |
| `public/audio/wedding-theme.mp3` | About 1 MB or less | Loops; also used by the save-the-date |
| `public/kankotri/pages/page-2.webp`, `page-3.webp`, `page-7.webp` | 1800 px wide | Card pages every guest may see |
| `private/kankotri/page-4.webp`, `page-5.webp`, `page-6.webp` | 1800 px wide | Card pages with venues, for invited guests only |

- **Cover names:** the names are live text placed over the frame. If the cover
  image changes, measure the frame's centre and size as fractions of the image and
  update `MEDALLION` (and `RATIO`, if the shape changes) in
  `components/kankotri/CoverHero.tsx`.
- **Colours:** change the `@theme` block in `app/globals.css`, using colours picked
  from the card. Ceremony colours are in `eventThemes`.
- **Fonts:** `app/i/[invitationId]/fonts.ts`.
- **Private card pages:** never put pages 4 to 6, or a PDF of the whole card, in
  `public/` or in Git. `private/` is already ignored by Git.

No printed card? See [Common changes](#common-changes).

## Step 5: Set up the database

The user does the account steps; Claude prepares the values and SQL.

1. Create a **new** Supabase project, in the region closest to most guests.
2. In the SQL Editor, run [`supabase/schema.sql`](../supabase/schema.sql).
3. Edit [`supabase/seed.example.sql`](../supabase/seed.example.sql) with the real
   ceremonies and run it. The admin can edit ceremonies but not add them, so
   include them all.
4. Under Authentication, turn off new user sign-ups. Then add a user with an email
   and a strong password for each person who will manage guests.
5. Make each of them an admin:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'you@example.com';
   ```

6. Copy `.env.example` to `.env.local` and fill it in. Its comments explain each
   value, including how to generate `INVITATION_ENCRYPTION_KEY`. Back that key up.
7. If there are private card pages, upload them:

   ```bash
   node scripts/upload-private-kankotri.mjs
   ```

   The last line must say `bucket is public: false`. A message that the bucket
   already exists is fine.
8. Restart `npm run dev`, sign in at `/login`, and check that the ceremonies appear.

## Step 6: Put it online

1. In `vercel.json`, set `regions` to the Vercel region nearest the Supabase
   project. It is `bom1` (Mumbai) now. A distant region makes every invitation
   slow to open.
2. Run `npx tsc --noEmit`, `npm run lint` and `npm run build`.
3. Push to a **private** GitHub repository.
4. Import it in Vercel, add the values from `.env.local` as environment
   variables, and deploy.
5. Settle on the final web address before sending any links. Links contain it.

## Step 7: Check before inviting anyone

Create two test guests and an open link in the admin, then check on a real phone:

- [ ] Names, dates, timings, venues and families match the card, in both languages
- [ ] A wedding guest and a non-wedding guest each see only their own ceremonies, dates and card pages
- [ ] Opening another ceremony's card page with that guest's link, at `/api/invitations/<token>/card/6`, says "Not found"
- [ ] Directions start from the phone's location and reach the right venue
- [ ] Calendar buttons create the right date and time
- [ ] An RSVP appears in the admin, can be changed, and the open link has no RSVP
- [ ] The WhatsApp message arrives with its emoji intact and shows the preview image
- [ ] Switching an invitation off in the admin makes its link stop working
- [ ] A photo uploaded on `/live` stays hidden until it is approved
- [ ] `/admin` sends a signed-out visitor to `/login`
- [ ] The site is comfortable on a small phone, and with reduced motion turned on

Then switch off the test invitations. The admin has no delete button; to remove
test guests completely, delete their rows from `guests` in Supabase, which also
deletes their links and replies.

## Using the admin

- **Add guests:** Guests → add. Type names, pressing Enter between them, or paste a
  list (up to 100). Tick their ceremonies. Each name gets its own link.
- **Send:** use the WhatsApp button beside each guest. On a phone it shares the card
  image with the message; on a computer it opens WhatsApp with the text.
- **Change ceremonies later:** edit the guest. The same link updates.
- **On the day:** in Live, mark the ceremony that is happening, post updates, and
  approve photos.

## Common changes

**No printed card.** In `app/i/[invitationId]/page.tsx`, remove `CardKeepsake` and
its `cardPages`. Remove `kankotri` from the navigation in
`components/kankotri/TopBar.tsx` and the "See it on the card" button in
`components/kankotri/Celebrations.tsx`. Delete the card API route and its entry in
`next.config.ts`. Keep `content/ceremonies.server.ts`, which still supplies the
timings, and reword the admin messages that mention "the card".

**A different number of card pages.** Update `keepsake.pages`, each `cardPage`,
`allowedCardPages` and `PRIVATE_CARD_PAGES`, the shared page numbers, and the
page list in the upload script. Any page showing a venue belongs with the private ones.

**Another language instead of Gujarati.** Rename the `gu` key everywhere, including
`Lang`, `L`, the language toggle and the `:lang(gu)` styles. Then replace the
Gujarati fonts, the digits and time-of-day words in `content/kankotri.ts`, and
the month and day names in `lib/invitations/ceremonies.ts`.

**One language only.** Hide `LangToggle` and make the default the only choice.

**Another tradition.** Sections are separate components, listed in order in
`app/i/[invitationId]/page.tsx`. Remove or replace `Invocation` (shloka),
`Saptapadi` (seven steps) and the deities in `Family`, and update the navigation.
The Ganesh seal is in `Gate.tsx`.

**Outside India.** India's time zone (`Asia/Kolkata`, `+05:30`) is written into
`lib/invitations/ceremonies.ts`, `lib/invitations/getInvitationByToken.ts`,
`lib/admin/format.ts` and `lib/admin/dashboard.ts`. If the place changes its
clocks during the year, use the offset for the wedding date.

**Dates in two different months.** `invitedDates()` assumes a single month. Rewrite it.

## How it works, and what not to break

Built with Next.js 16, React 19, Tailwind CSS 4, Framer Motion, three.js and Supabase.

**Privacy**

- The browser never reads the database. Server code does, using the secret key.
- A link's token is random. The database keeps a hash to look it up and an
  encrypted copy so the admin can show it again.
- A guest's page is sent only the ceremonies they are invited to. Keep venue
  details in `ceremonies.server.ts`, never in `content/kankotri.ts`, which reaches
  every browser.
- Private card pages go through an API route that checks the invitation each time.
- Invitation pages ask search engines not to list them, and link previews never
  include the guest's name.
- Every admin page and API route calls `getAdminUser()` itself. Any new one must too.
  `proxy.ts` only refreshes the sign-in session.

**Speed**

- One database query loads the whole invitation.
- 3D scenes download only when needed, and are skipped on phones with Data Saver
  on or very little memory. Each has a simpler fallback.
- Music isn't downloaded until the guest opens the doors.
- Animations respect the device's reduced-motion setting. Keep that in anything new.

**Known limits**

- An RSVP is yes or no for the whole invitation, not per ceremony or per person.
- Anyone with a guest's link can open it and reply as them.
- `/live` is public and anyone can upload to it. Approval controls what appears on
  the page, but an uploaded file can be opened by someone who knows its address.
- Photo reactions aren't limited to one per person.

## Lessons already learned

- **WhatsApp links:** use `https://api.whatsapp.com/send?text=`, never `wa.me`, which
  garbled emoji. Build emoji with `String.fromCodePoint`, one code point each.
- **WhatsApp previews:** save the image as a baseline JPEG, not progressive.
  WhatsApp remembers old previews, so raise the `?v=` number in
  `app/i/[invitationId]/page.tsx` whenever the image changes.
- **Map links:** a shared Google Maps route can include the sender's home as its
  start. `lib/maps/directions.ts` extracts only the venue. Never show a saved link directly.
- **Partial invitations:** guests not invited to the wedding shouldn't see its date
  anywhere: cover, letter, closing or link preview.
- **iPhone motion:** tilt needs permission, requested by the tap that opens the doors.
- **Sample links and real data:** a sample name such as `demo-all` must never exist as
  a real token in the database.

## Building without this code

If you have only this guide, Claude can still build the site from it. Use "What
you get" as the feature list, "How it works" and "Lessons already learned" as
requirements, and `supabase/schema.sql` as the database. Build in this order:
sample invitations, invitation page, database and private links, RSVP, admin,
WhatsApp sharing, save-the-date, live page.
