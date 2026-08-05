# LOOM website — deployment

Static HTML, CSS and one small JavaScript file. No build step, no framework,
nothing to install. Whatever is in this folder is the website.

**Domain:** `loomstyleapp.com` (registered through MilesWeb)
**Hosting:** MilesWeb "Premium" shared hosting, cPanel, paid to 5 Oct 2029
**Primary host:** `www.loomstyleapp.com` — the bare domain redirects to it

```
index.html          landing page
privacy.html        privacy policy  (required by Google Play)
terms.html          terms of use
support.html        support / contact
404.html            not-found page
assets/style.css    all styling
assets/site.js      mobile menu, scroll reveal, early-access form
assets/fonts/       Playfair Display + Inter, self-hosted (SIL Open Font License)
img/                app screenshots and artwork
robots.txt, sitemap.xml, .nojekyll
```

All URLs in the pages already point at `https://www.loomstyleapp.com`. There are
no placeholders left to replace.

---

## 0. Blocked first: the domain is not registered yet

Before any of the steps below will work, this has to be resolved.

As of 5 Aug 2026 the MilesWeb domains list shows `loomstyleapp.com` as
**Pending**, and the .com registry agrees — it has no record of the name:

```
$ whois -h whois.verisign-grs.com "domain loomstyleapp.com"
No match for domain "LOOMSTYLEAPP.COM".
```

Nothing resolves, no nameservers exist, and no certificate can be issued.

Everything on the customer side is already done — **KYC is verified** and
**invoice 272989-05082026 is paid**. What remains is MilesWeb submitting the
registration to the registrar, which is normally automatic within minutes to a
couple of hours after KYC clears.

If it is still Pending several hours after that, raise a ticket under **Support**
along these lines:

> KYC is verified and invoice 272989-05082026 is paid, but loomstyleapp.com is
> still showing as Pending and a registry lookup returns "No match". Please
> submit the registration, and assign the domain to my Premium hosting plan —
> the plan currently has no domain attached.

Until the status flips to Active and `whois` returns a record, none of the steps
below can be carried out.

> The domain being unregistered also means the name is not yet yours. If it
> matters to the launch, treat it as urgent rather than assuming it is reserved.

### Interim: GitHub Pages

While the domain is pending, this same site is published at
<https://kayp0911.github.io/loom-site/> from the `main` branch of
`kayp0911/loom-site`. That gives a working privacy-policy URL for Google Play:

```
https://kayp0911.github.io/loom-site/privacy.html
```

Play lets you change the privacy policy URL later, so it is fine to use this now
and swap to `https://www.loomstyleapp.com/privacy.html` once DNS is live.

All internal links are relative, so the pages work both under the
`/loom-site/` subpath and at a domain root. `404.html` is self-contained and
detects which of the two it is running under.

---

## 1. Upload the site (MilesWeb cPanel)

1. Sign in at <https://my.milesweb.com> → **Hosting** → **Control Panel**. That
   opens cPanel for the Premium plan.
2. In cPanel, open **File Manager** → `public_html`.
3. Delete the parking page if there is one (usually `default.html` or
   `index.html` with MilesWeb branding).
4. On your Mac, select the *contents* of `~/Desktop/LOOM_Website` — not the
   folder itself — right-click → **Compress**. You get `Archive.zip`.
5. Upload that zip into `public_html`, then select it and click **Extract**.
6. Confirm the result is `public_html/index.html`, **not**
   `public_html/LOOM_Website/index.html`. If it nested, move the files up a level
   and delete the empty folder.
7. Delete the zip afterwards.

Skip `DEPLOY.md` and the `.git` folder — they do not need to be on the server.
They do no harm if uploaded, but `DEPLOY.md` would be publicly readable.

If you prefer the command line and your plan has SSH enabled:

```bash
cd ~/Desktop/LOOM_Website
rsync -av --delete ./ USER@server.milesweb.com:~/public_html/ \
  --exclude DEPLOY.md --exclude .git --exclude .gitignore --exclude .DS_Store
```

(The exact SSH host and username are in cPanel under **SSH Access**.)

---

## 2. Point the domain at the hosting

Once the domain goes Active, it needs to use MilesWeb's nameservers so the
hosting account answers for it.

1. Client area → **Domains** → **My Domain** → **Manage** → **Nameservers**.
2. Set all three to the nameservers your Premium plan is on (these are shown on
   the client-area dashboard, on the hosting card):

   ```
   odin.mydnsvault.com
   neon.mydnsvault.com
   luna.mydnsvault.com
   ```

3. Attach the domain to the hosting. The Premium plan currently has **no domain
   assigned** — the hosting card shows a dash, and the dashboard says "No active
   domains found". Use the **Add Domain** button on that card, or cPanel →
   **Domains**, and set `loomstyleapp.com` as the primary domain. If neither
   works, a support ticket asking them to assign `loomstyleapp.com` to the
   Premium plan will do it.

Because the domain and hosting are with the same provider, you should not need
to create A records by hand. If you ever move hosting, the record set is:

| Type    | Name  | Value               |
| ------- | ----- | ------------------- |
| `A`     | `@`   | your server's IPv4  |
| `CNAME` | `www` | `loomstyleapp.com`  |

---

## 3. The `www` requirement

BillDesk hard-codes a `www.` prefix, so **`www.loomstyleapp.com` must resolve and
must have a valid certificate**. A certificate warning on `www` breaks that flow
just as surely as a missing DNS record.

cPanel creates `www` as an alias of the primary domain automatically, so this
usually works out of the box. Confirm it rather than assuming:

```bash
dig +short A www.loomstyleapp.com
curl -sI https://www.loomstyleapp.com/ | head -1
```

Then make the bare domain redirect to `www`, so there is one canonical host and
both spellings work. In cPanel → **Domains** → toggle **Force HTTPS Redirect**,
then add a redirect: **Domains → Redirects**, permanent (301), from
`loomstyleapp.com` to `https://www.loomstyleapp.com`, with "Only redirect with
www" **unchecked** and "Wild Card Redirect" checked.

If you would rather do it in `.htaccess`, put this at the top of
`public_html/.htaccess`:

```apache
RewriteEngine On
RewriteCond %{HTTPS} off [OR]
RewriteCond %{HTTP_HOST} !^www\. [NC]
RewriteRule ^(.*)$ https://www.loomstyleapp.com/$1 [R=301,L]

ErrorDocument 404 /404.html
```

---

## 4. SSL

MilesWeb shared plans include a free Let's Encrypt certificate.

cPanel → **SSL/TLS Status** → tick both `loomstyleapp.com` and
`www.loomstyleapp.com` → **Run AutoSSL**.

Issuance needs the domain to already resolve to the server, so do this *after*
DNS has propagated, not before. Check with:

```bash
curl -sI https://www.loomstyleapp.com/ | head -1
curl -sI https://loomstyleapp.com/ | head -1
```

The first should be `200`, the second a `301` to the www version.

---

## 5. Verify

```bash
for u in / /privacy.html /terms.html /support.html /nope; do
  printf "%-16s %s\n" "$u" "$(curl -s -o /dev/null -w '%{http_code}' https://www.loomstyleapp.com$u)"
done
```

Expect `200` for the first four and `404` for the last. Then open the site on a
phone and check the menu button, and confirm the FAQ items expand.

---

## 6. The privacy policy URL for Google Play

Once the site is live, use:

```
https://www.loomstyleapp.com/privacy.html
```

Paste it into **Play Console → Policy → App content → Privacy policy**, and into
the Data safety form where it asks for an account-deletion URL — the policy page
has a deletion section with the support address.

The page needs no JavaScript and sits behind no redirect, which is what Play's
checker wants. Note that the bare-domain redirect from section 3 means you should
give Play the `www` form, not `loomstyleapp.com/privacy.html`.

---

## 7. The early-access form

There is no backend, so the form does not silently swallow addresses. On submit
it opens the visitor's mail client with a message to `beamazestudio@gmail.com`
and says plainly that nothing is sent until they send it.

To collect sign-ups automatically, create a form on
[Formspree](https://formspree.io) (or similar) and paste the endpoint into the
`data-endpoint` attribute in `index.html` and `support.html`:

```html
<form class="signup" data-signup data-endpoint="https://formspree.io/f/xxxxxxxx" ...>
```

The JavaScript switches to POSTing as soon as that attribute is non-empty, shows
a success state, and falls back to the email address if the request fails.

MilesWeb shared hosting can also send mail via PHP, if you would rather have a
small `contact.php` handler. Say the word and I will write one — it is about
thirty lines with a honeypot field for spam.

---

## 8. Things worth revisiting

- **`terms.html` has not been reviewed by a lawyer.** It describes what LOOM
  actually does and avoids promising anything untrue, but it deliberately
  contains no governing-law or dispute-resolution clause, because I do not know
  which jurisdiction you want to name. Add one with proper advice before launch,
  especially with payments involved.
- **The site says LOOM is in closed testing** and never claims it is on Google
  Play. When the app is publicly published, update the hero note, the FAQ answer
  "Can I download LOOM right now?", and the early-access section.
- **The person in the screenshots is an AI-generated model.** Every page's footer
  says so. Keep that line while those images are in use.
- **`img/hero-model.jpg`** is the source photograph behind the app screenshots.
  If you shoot a real campaign image later, that is the one file to swap.

---

## Running it locally

```bash
cd ~/Desktop/LOOM_Website && python3 -m http.server 4321
```

Then open <http://localhost:4321>.
