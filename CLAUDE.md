# Repository handoff

This is Grace Woods's existing Jekyll site. Preserve the root site, blog, résumé, contact page, and `CNAME`.

## Recovery page contract

- Public route: `/projects/recovery/` (old `/recovery/` redirects via `redirect_from`, keeping `#tab` hashes)
- Editable copy: `_data/recovery.yml`
- Template: `recovery/index.html`
- Styles: `assets/css/recovery.css`
- Paired-mode include: `_includes/recovery/mood.html`
- Content validator: `scripts/validate_recovery.rb`

For copy, dates, milestones, journal entries, help requests, or mood-specific wording, edit `_data/recovery.yml` only. Do not duplicate content back into the template.

The `healing` and `hate` values deliberately render in the same grid cell so switching modes produces no layout shift. Preserve that invariant when changing markup or CSS.

## Page metadata

Every page and post must set its own `title` and `description` in front matter. `jekyll-seo-tag` turns them into the meta description, Open Graph, and Twitter tags, so search results and link previews don't fall back to scraped body text. Write the description as one plain sentence (roughly 70 to 160 characters) about that page. `scripts/check_page_meta.rb` enforces this in CI; redirect stubs and unpublished posts (`published: false`) are skipped. If a page is missing one, `site.description` is the fallback, which is generic and not what search should show.

## Design changes

One change should reach every page and post, so nobody has to restyle old content.

- Colors and fonts are the `:root` tokens at the top of `assets/css/site.css`. Change them there and nowhere else.
- Posts and pages hold content only: no `style` attributes, `<style>` blocks, or colors. If a post needs a look that doesn't exist, add it to `.prose` in `site.css` and to `_drafts/style-sample.md`.
- On screens 1240px and wider, pictures in posts and project pages sit beside the text to avoid long vertical pages. This is automatic (`.prose` in `site.css`); put each picture before the paragraph it goes with. An italic paragraph right after a picture becomes its caption (`_includes/site/prose.html`).
- `_drafts/style-sample.md` uses every element a post can contain. It is never published; the checks build it.
- `scripts/check_design.rb` fails on styling outside the shared stylesheet, and on favicon colors that no longer match the tokens.
- `scripts/check_pages.js` opens every built page at desktop and phone width and fails on low-contrast text or icons, sideways scrolling, and broken images. It saves screenshots and an all-pages overview (the `page-screenshots` artifact in CI).
- Still manual on a recolor: `assets/images/favicon.svg`, the link-preview image (`assets/images/share-v3.png`), and the About portrait (`assets/images/about-portrait.webp`), whose sweater is tinted toward `--bg` where it fades out. Its rings (`_includes/site/portrait.svg`) follow the tokens.
- The recovery page has its own look on purpose, and both checks skip it. The résumé's print colors are also separate.

## Local setup

Use Ruby 3.2 or newer. On a Mac with only the obsolete system Ruby, install a current Ruby with Homebrew or `mise`, then:

```sh
bundle install
ruby scripts/validate_recovery.rb
bundle exec jekyll serve
```

Open <http://127.0.0.1:4000/projects/recovery/>.

Before proposing a change:

```sh
ruby scripts/validate_recovery.rb
ruby scripts/check_page_meta.rb
ruby scripts/check_design.rb
bundle exec jekyll build --trace
bundle exec jekyll build --drafts --destination /tmp/site-check
node scripts/check_pages.js /tmp/site-check /tmp/page-screenshots   # needs Playwright
```

The page is archived (Dec 2026): the note form was removed, and the header day counter derives from `settings.surgery_date`.
