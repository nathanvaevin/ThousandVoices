# Imago Solis — the digital fire invitation

A standalone experience for the gala, reached by QR code, plus the two pages
that support it. None of it touches the main landing page.

| Address | What it is | Who it is for |
| --- | --- | --- |
| `imagosolis.com/fire` | the invitation | guests |
| `imagosolis.com/hearth-7q4m` | the QR code, full screen | you — hold it up or put it on a screen |
| `imagosolis.com/door` | the guest book and everything private | you — behind Google sign-in |
| `imagosolis.com/crm` | leads to the door | you |

The site is hosted on GitHub Pages, which only serves files. Guest details are
therefore stored in **Supabase**; there is no other backend.

## Where guests are kept

Two places, and a guest counts as saved when either accepts them:

- **Supabase**, once the publishable key is in [`config.js`](config.js). The
  form calls one database function, `leave_details`, which adds the guest and
  answers nothing back.
- **Your inbox**, through FormSubmit, to the address in `config.js`.

The database rules, the guest book itself and the setup steps live in a
separate, private repository. This one is public, so nothing private belongs
in it: no database rules, no screens, no keys.

### Why the key can be public

The publishable key is designed to sit in a web page. Without a sign-in, all
it can do is leave a guest's details. It cannot read, change or delete a
single row.

Never put the `sb_secret_` / `service_role` key in this repository. It
bypasses every rule.

## The door — `/door`

A mark and a Google button. After signing in it asks the server for what is
inside. The server answers only one account; everyone else is told the door is
not theirs to open, and receives nothing.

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
| `assets/logo-*.webp` | the logo, separated into arch / figure / flame layers |
| `assets/fire.jpg` | the fire photograph |
| `qr/` | print-ready QR codes |
| `../door/` | the sign-in page |
| `../crm/` | sends you on to the door |
| `../hearth-7q4m/` | the QR page |

The fire is the supplied photograph. The flame region is redrawn each frame
with a rising shimmer, a glow breathes over it, and sparks leave the top — so
it moves without ever looping. The source image is 952px wide; a larger
original would sharpen it noticeably on big phones. Replace `assets/fire.jpg`
with one of the **same framing and proportions** and nothing else needs to
change.

## The card as a picture

Under "Save contact" a guest can keep the card as a moving picture
(`assets/card.gif`): two seconds of the front with the flame alive in the
mark, a turn, two seconds of the details, a turn back. On a phone the share
sheet opens with "Save Image", elsewhere it downloads. The picture is made
from the real card on the page, so make it again when the details change.
