# Rangkai owner guide

A short guide to running the site day to day. You don't need to touch any
code: everything here happens in the admin at `https://<your-domain>/admin`.
Technical setup is in the [README](../README.md).

## Signing in

Go to `/admin` and sign in with the Google or GitHub account whose email is
on the allowlist. Keep two-factor authentication on for that account. To give
someone else access, a developer adds their email to `ADMIN_EMAILS` in Vercel.

The sidebar has: **Dashboard**, **Articles**, **Products**, **Pages**,
**Ad slots**, **AdSense readiness** and **Brand and settings**, plus a theme
switch and **View site ↗**.

## First week: set up the brand

1. **Brand and settings**
   - Upload the logo; set the site name and the tagline in both languages.
   - Pick the brand colour. The contrast check must say **Pass**: white
     button text on your colour needs at least 4.5:1 to stay readable.
   - Choose the default language for new visitors (Detect, ID or EN) and the
     default theme (System, Light or Dark).
   - Add your contact email, social links and GA4 measurement ID (`G-…`).
   - Paste the Search Console verification tag.
2. **Pages:** write and publish About, Contact, Privacy, Terms, Disclaimer and
   Affiliate disclosure, in Indonesian and English. They start as drafts, and
   the links in the footer only work once they're published.

## Writing an article

**Articles → New article.**

- **Indonesian comes first.** A draft only needs the Indonesian title. English
  is optional: fill the EN tab to publish in both languages, or leave it empty
  for an Indonesian-only article.
- **Headings:** use H2 for sections and H3 for sub-sections. They build the
  table of contents beside the article.
- **Images need alt text,** a short description for people who can't see the
  image. Publishing is blocked until every image, and the cover, has one.
- **Category, tags, author:** related articles are picked by shared tags.
- **Related products:** choose up to two products to show under the article.
- **SEO title and description:** optional. They default to the title and the
  short intro (dek).
- **Publish** makes it live now; set a future date to **schedule** it.
- **Ads in articles are automatic.** One goes after the 2nd paragraph, a
  mid-article ad appears only above 1,200 words, and one goes at the end. You
  can switch ads off for a single article.

Saving updates the live page within seconds; no redeploy needed.

**What Google looks for:** original, useful articles. Our own guardrail for
AdSense is 20+ articles of at least 800 words, and no page under 300 words.

## Adding a product

**Products → + New product** opens a panel on the right.

- **Type:** template, app, ebook or SaaS.
- **Name** (Indonesian required) and a one-line **short description**.
- **Price:** numbers only, e.g. `79000`. Use `0` for free.
- **Checkout platform and URL:** where the buy button sends people (Lynk.id,
  Gumroad, Whop, an affiliate link or other). The link must start with
  `https://`.
- **Affiliate:** tick it for affiliate links (choosing "Affiliate link" ticks
  it for you). The page then shows the affiliate disclosure and marks the link
  as sponsored, as Google requires.
- **Images** (with alt text), **What's included**, **features**, **FAQ** and
  **testimonials**.
- **SaaS:** add pricing tiers and mark one as recommended; add a demo video
  link if you have one.

Buttons:

- **Preview** shows the product card exactly as visitors will see it.
- **Save draft** keeps it hidden. It needs only the Indonesian name.
- **Publish** checks the required fields and marks problems in red.

To change a product, click **Edit** on its row. The buy button names the
platform ("Buy on Lynk.id") and opens it in a new tab. Every click is counted
on the dashboard before the visitor is sent on.

## Reading the dashboard

- **Range:** 7, 30 or 90 days; **Compare to previous** shows the change.
- **Visitors:** unique people per day. To protect privacy, the same person on
  three different days counts three times, and no IP addresses are stored.
- **Article → product CTR:** the share of article readers who went on to look
  at or click a product. This is the number that shows the guides are selling.
- **Funnel:** visitors → read an article → viewed a product → clicked buy.
- **Top content:** your best articles and products, with 14-day trends.
- **AdSense progress bar and to-do list:** what's left before you can apply.
- **Export CSV** downloads daily numbers. **Subscribers CSV** downloads your
  newsletter list (email, language, consent, date), for example to import into
  an email tool. Keep the file private.
- Search Console and GA4 panels appear once a developer connects them.

## Getting approved for AdSense

Open **AdSense readiness**. The score ring shows how many of the 11 checks
pass, and each row has a **Fix** link that takes you to the right page.

1. Publish enough real content (see "What Google looks for" above) and all six
   pages in both languages.
2. Create your AdSense account at adsense.google.com with your domain, copy
   your **publisher ID** (`ca-pub-` and 16 digits) and paste it on the
   readiness page. The site then adds Google's code and `ads.txt` for you.
3. If you get visitors from Europe, the UK or Switzerland, turn **consent** on
   and publish a GDPR message in AdSense → Privacy & messaging.
4. Click **Run check again**. When every blocking check passes, **Request
   AdSense review** becomes clickable and opens AdSense; request the review
   there, then set **AdSense status** to _Pending_.
5. Approval usually takes days to a few weeks. When it arrives, set the
   status to _Approved_. Then create ad units in AdSense and paste their IDs in
   **Ad slots**.

The check also runs automatically every night.

## Managing ad slots

**Ad slots** has a tab per page type (Homepage, Article, Product, Category).
Each slot has an on/off switch, a fixed size and an **Ad unit ID** field; the
live preview shows which slots are on.

- Changes apply within seconds, without a redeploy.
- A slot shows a real ad only after approval, when it's on and has an ad unit
  ID.
- The red **Locked rules** box lists places where ads can never go, such as
  above the headline or between the price and the buy button. Those positions
  don't exist, so nothing can put an ad there by mistake. This protects your
  AdSense account.

## Good habits

- Publish regularly, in both languages when you can.
- Check the dashboard weekly: which articles bring readers, and which lead to
  product clicks.
- Keep checkout links current; a broken link loses the sale.
- Download the subscriber list now and then as a backup.
- Look at the readiness page after big changes; the nightly check catches
  problems too.
- Never share your admin account. Ask a developer to add a person's email
  instead.
