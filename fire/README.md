# Imago Solis — the digital fire invitation

A standalone experience for the gala, reached by QR code, plus the two pages
that support it. None of it touches the main landing page.

| Address | What it is | Who it is for |
| --- | --- | --- |
| `imagosolis.com/fire` | the invitation | guests |
| `imagosolis.com/hearth-7q4m` | the QR code, full screen | you — hold it up or put it on a screen |
| `imagosolis.com/crm` | the guest book | you — behind a sign-in |

The site is hosted on GitHub Pages, which only serves files. Guest details are
therefore stored in **Supabase**; there is no other backend.

## Connecting Supabase — do this before the gala

Nothing is saved until all four steps are done.

1. **Create the tables.** Supabase → SQL Editor → paste the whole of
   [`supabase.sql`](supabase.sql) → Run.
2. **Create your sign-in.** Supabase → Authentication → Users → Add user.
   Use your own email, a strong password, and tick *Auto Confirm User*.
3. **Make that account an admin.** Back in the SQL Editor, run the three lines
   at the bottom of `supabase.sql` with your email in place of `YOUR-EMAIL`.
4. **Tell the site where the project is.** Supabase → Project Settings → API.
   Copy the **Project URL** and the **anon / publishable** key into
   [`config.js`](config.js), then commit and push.

Then test it for real: open `/fire` on your phone, submit your own details,
and check that you appear in `/crm`. **Until you have seen your own test entry
arrive, assume nothing is being saved.**

### Why the key can be public

`config.js` is published with the site, and this repository is public. That is
fine for the anon / publishable key — it is designed to sit in a web page. The
database rules in `supabase.sql` limit it to exactly one thing: adding a guest.
It cannot read, change or delete a single row. Reading requires your sign-in
**and** your account being in the `fire_admins` table.

Never put the `service_role` / secret key in this repository. It bypasses
every rule.

## The guest book — `/crm`

- New guests appear on their own every 20 seconds while the page is open.
- Tap a guest for their details, **Write invitation** (opens your mail app with
  the greeting started), **Mark invited**, WhatsApp, Call, a status and notes.
- **Copy emails** and **Export CSV** act on whatever the current filter and
  search are showing — so "To invite" + Copy emails gives you Sunday's list.
- **Add guest** is for people you met who never scanned the code.

Sunday's invitation is sent from your own mail app; the CRM tracks who has had
one, it does not send email itself.

## The QR page — `/hearth-7q4m`

Shows the code full screen and keeps the phone awake. Tap the code to hide the
controls. It is linked from nowhere and marked not to be indexed — but the
repository is public, so treat the address as unlisted rather than secret.
Nothing on it is sensitive: the code only leads to the public invitation.

Print-ready files are in [`qr/`](qr/). They encode `https://imagosolis.com/fire`.

## The contact card

`nathan-vaevin.vcf` — edit it in any text editor. The same details are set on
the visible card in `index.html` (`.card__face--back`). Keep the two in step.

## Useful addresses

| | |
| --- | --- |
| `/fire#ch2`, `/fire#ch3` | open on a later chapter |
| `/fire#card` | straight to the business card |

## Files

| | |
| --- | --- |
| `index.html`, `fire.css`, `fire.js` | the invitation |
| `config.js` | the Supabase project URL and public key |
| `supabase.sql` | tables and access rules — run once in Supabase |
| `assets/logo-*.webp` | the logo, separated into arch / figure / flame layers |
| `assets/fire.jpg` | the fire photograph |
| `qr/` | print-ready QR codes |
| `../crm/` | the guest book |
| `../hearth-7q4m/` | the QR page |

The fire is the supplied photograph. The flame region is redrawn each frame
with a rising shimmer, a glow breathes over it, and sparks leave the top — so
it moves without ever looping. The source image is 952px wide; a larger
original would sharpen it noticeably on big phones. Replace `assets/fire.jpg`
with one of the **same framing and proportions** and nothing else needs to
change.
