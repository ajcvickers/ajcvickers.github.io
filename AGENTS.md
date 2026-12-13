# How we work on this blog

No Unicorns (https://blog.oneunicorn.com) is Arthur's blog about building software with AI agents. This file holds the
lasting rules for agents working here. [README.md](README.md) covers previewing, adding a post and running the checks.

## Publishing

- A push to `master` publishes to the live site. Ask before pushing, each time.
- After pushing, watch the "Deploy blog" workflow and check the live pages before calling it done.

## This repository is public

- Unfinished drafts, post notes, specs and plans go in the private `ContentPrep` repo, under `blog/`, not here.
  `blog/HANDOFF.md` there says where things stand: read it before starting, and update it when you finish.
- To preview a draft from there, copy it into `src/content/posts/` with `draft: true`, put its images under
  `public/assets/<slug>/`, and hide both with lines in `.git/info/exclude`. `draft: true` alone does not keep a file out
  of the repository.
- Arthur edits whichever copy is open, the draft or the preview. Compare the two before overwriting either.

## Writing

- The agent drafts, then we edit together.
- Notes about a post (sources, things to check, what was left out) go in a separate file, never in the post.
- Claims go no further than the evidence. Say what was not tested.

## The site

- "Unicorn" stays in the name, but never refers to the author.
- Twitter is called "Twitter", never "X". GitHub is the most prominent link. No LinkedIn.

## Easy mistakes

- `npm test` does not build. Run `npm run build` first.
- Do not run `npm run snapshot`. It replaces the record of the old site's URLs and feed ids, which the tests compare
  against, with the current site's.
- Do not edit the posts in `src/content/archive/`.
- Do not change a published post's date or file name. They make up its URL, which its feed id and comments depend on.
- CI may run a newer npm than yours, and can reject a lock file that yours accepts. Install with `npm ci`, and change
  dependencies with `npx npm@11 install ...`.
- Do not commit `.idea/`.
