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

Every page and post must set its own `title` and `description` in front matter. `jekyll-seo-tag` turns them into the meta description, Open Graph, and Twitter tags, so search results and link previews don't fall back to scraped body text. Write the description as one plain sentence (roughly 70 to 160 characters) about that page. `scripts/check_page_meta.rb` enforces this in CI; redirect stubs are skipped. If a page is missing one, `site.description` is the fallback, which is generic and not what search should show.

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
bundle exec jekyll build --trace
```

The page is archived (Dec 2026): the note form was removed, and the header day counter derives from `settings.surgery_date`.
