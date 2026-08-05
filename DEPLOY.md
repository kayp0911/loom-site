# LOOM website — deployment

Static HTML, CSS and one small JavaScript file. No build step, no framework, no
dependencies to install. Whatever is in this folder is the website.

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

---

## 1. Before you upload: replace the domain placeholder

Every page carries `https://www.YOUR-DOMAIN.in` in its canonical URL, its
Open Graph tags, `robots.txt` and `sitemap.xml`. Nothing breaks if you forget,
but search results and link previews will point at a domain that does not exist.

From this folder, with your real domain:

```bash
grep -rl 'YOUR-DOMAIN.in' . --include='*.html' --include='*.txt' --include='*.xml' | xargs sed -i '' 's/YOUR-DOMAIN\.in/yourdomain.in/g'
```

Then check nothing was missed:

```bash
grep -rn 'YOUR-DOMAIN' . || echo "all replaced"
```

Keep the `www.` — see section 3.

---

## 2. Upload

You have not told me which host you bought, so here are the three that fit this
kind of site. Pick the one that matches.

### cPanel (most Indian shared hosting: Hostinger, BigRock, Bluehost India)

1. Log in to cPanel → **File Manager** → open `public_html`.
2. Delete anything already there that you do not want (usually a `default.html`
   or a parking page).
3. Zip this whole folder on your Mac (select the contents, not the folder
   itself → right-click → Compress), upload the zip into `public_html`, then
   **Extract** it there.
4. Confirm `public_html/index.html` exists — not `public_html/LOOM_Website/index.html`.
   If you get the nested version, move the files up one level.
5. In cPanel → **SSL/TLS Status**, run AutoSSL so both `yourdomain.in` and
   `www.yourdomain.in` get certificates.

### VPS with nginx

```bash
sudo mkdir -p /var/www/loom
sudo rsync -av --delete ./ /var/www/loom/ --exclude DEPLOY.md --exclude .git
sudo chown -R www-data:www-data /var/www/loom
```

Server block:

```nginx
server {
    listen 80;
    server_name yourdomain.in www.yourdomain.in;
    root /var/www/loom;
    index index.html;
    error_page 404 /404.html;

    location ~* \.(woff2|jpg|png|svg)$ { expires 1y; add_header Cache-Control "public, immutable"; }
    location ~* \.(css|js)$           { expires 7d; }
    location /                        { try_files $uri $uri/ =404; }
}
```

Then `sudo nginx -t && sudo systemctl reload nginx`, and issue certificates for
**both** names:

```bash
sudo certbot --nginx -d yourdomain.in -d www.yourdomain.in
```

### Netlify

Drag this folder onto the Netlify dashboard, or:

```bash
npx netlify-cli deploy --prod --dir .
```

Then **Site settings → Domain management → Add custom domain**, and add both
`yourdomain.in` and `www.yourdomain.in`. Netlify issues the certificate itself.
`404.html` is picked up automatically.

### GitHub Pages (where the old single-page version lives)

This folder is already a git repo pointing at `kayp0911/loom-site`. Pushing
replaces the current site at `kayp0911.github.io/loom-site`:

```bash
git add -A && git commit -m "Rebuild the LOOM site" && git push
```

`.nojekyll` is present so the `assets/` folder is served as-is. If you point a
custom domain at Pages, add a `CNAME` file containing `www.yourdomain.in` —
but note the caveat in section 3.

---

## 3. DNS, and the `www` requirement

BillDesk hard-codes a `www.` prefix, so **`www.yourdomain.in` must resolve**.
The safe arrangement is: `www` is the real host, the bare domain redirects to it.
That way both work and the BillDesk form always lands somewhere valid.

At your registrar's DNS panel:

| Type    | Name   | Value                          | Notes |
| ------- | ------ | ------------------------------ | ----- |
| `A`     | `@`    | your server's IPv4             | shared hosting / VPS |
| `CNAME` | `www`  | `yourdomain.in`                | shared hosting / VPS |

For Netlify, use their values instead:

| Type    | Name   | Value                          |
| ------- | ------ | ------------------------------ |
| `A`     | `@`    | `75.2.60.5`                    |
| `CNAME` | `www`  | `your-site.netlify.app`        |

For GitHub Pages:

| Type    | Name   | Value                          |
| ------- | ------ | ------------------------------ |
| `CNAME` | `www`  | `kayp0911.github.io`           |
| `A`     | `@`    | `185.199.108.153` (and .109, .110, .111) |

Notes:

- A `CNAME` cannot sit on the bare domain (`@`) under normal DNS rules. If your
  registrar offers "ALIAS", "ANAME" or "CNAME flattening", that is the exception
  and you can use it for `@`.
- DNS changes take anywhere from a few minutes to a few hours. Check with
  `dig www.yourdomain.in +short`.
- **Get the certificate for both names.** A site that loads on the bare domain
  but throws a certificate warning on `www` will still break the BillDesk flow.

Verify when it is live:

```bash
curl -sI https://www.yourdomain.in/ | head -1
curl -sI https://yourdomain.in/ | head -1
curl -sI https://www.yourdomain.in/privacy.html | head -1
```

All three should return `200` (or a `301` to the `www` version for the second).

---

## 4. The privacy policy URL for Google Play

Play Console wants a stable, publicly reachable URL. Use:

```
https://www.yourdomain.in/privacy.html
```

Paste it into **Play Console → Policy → App content → Privacy policy**, and also
into the Data safety form where it asks for a deletion URL — the policy page has
an account-deletion section with the support address.

The page is reachable without JavaScript and has no redirect in front of it,
which is what Play's checker wants.

---

## 5. The early-access form

There is no backend, so the form does not silently swallow addresses. On submit
it opens the visitor's email client with a message to `beamazestudio@gmail.com`
and tells them plainly that nothing is sent until they send it.

To collect sign-ups automatically instead, create a form on
[Formspree](https://formspree.io) (or similar) and paste the endpoint into the
`data-endpoint` attribute — in `index.html` and `support.html`:

```html
<form class="signup" data-signup data-endpoint="https://formspree.io/f/xxxxxxxx" ...>
```

The JavaScript switches to POSTing the address as soon as that attribute is not
empty, shows a success state, and falls back to the email address if the request
fails. Nothing else needs changing.

---

## 6. Things worth revisiting

- **`terms.html` has not been reviewed by a lawyer.** I wrote it to describe what
  LOOM actually does and to avoid promising anything untrue, but it deliberately
  contains no governing-law or dispute-resolution clause, because I do not know
  which jurisdiction you want to name. Add one with proper advice before you go
  public, especially if you are taking payments.
- **The site says LOOM is in closed testing** and does not claim it is on Google
  Play. Once the app is publicly published, update the hero note, the FAQ answer
  "Can I download LOOM right now?", and the early-access section.
- **The person in the screenshots is an AI-generated model.** The footer says so
  on every page. Keep that line if you keep those images.
- **`img/hero-model.jpg`** is the source photograph used for the app screenshots.
  If you later shoot a real campaign image, it is the one file to swap.

---

## Running it locally

```bash
cd ~/Desktop/LOOM_Website && python3 -m http.server 4321
```

Then open <http://localhost:4321>. Opening `index.html` by double-clicking works
too, but the fonts load more reliably over HTTP.
