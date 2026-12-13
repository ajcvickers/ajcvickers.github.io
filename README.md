# No Unicorns

The source of https://blog.oneunicorn.com, built with [Astro](https://astro.build) and published by GitHub Actions on
every push to `master`.

## Preview

    npm install
    npm run dev

## Add a post

Create `src/content/posts/<slug>.md` (or `.mdx` to use components such as `Callout`). It appears at
`/YYYY/MM/DD/<slug>/`.

    ---
    title: The title
    date: 2027-01-31 12:00
    description: One sentence, shown on the home page and in link previews.
    authors: [Arthur Vickers]
    ---

Posts have comments unless they set `comments: false`.

Link previews show the site's card. For a post's own picture, add `image:` (the path to a 1200x630 PNG; social sites do
not show SVG) and `imageAlt:`.

This repository is public, so keep unfinished drafts elsewhere. `draft: true` leaves a post out of the site, not out of
the repository. To see drafts locally, set `SHOW_DRAFTS=1` (PowerShell: `$env:SHOW_DRAFTS=1; npm run dev`).

## Checks

    npm run build
    npm test
    npm run screenshots   # both themes, desktop and phone width, into screenshots/ (uses installed Edge)

`src/content/archive/` holds the posts from before 2026. Their text is not edited, and `tests/` checks that their URLs,
text and feed ids stay as they were.
