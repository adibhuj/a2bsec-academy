# a2bsec Academy (Sentinel)

Static AI-security learning portal. Deploy to **GitHub Pages** — no build step.

## Deploy to github.io

1. Create a GitHub repository (for example `a2bsec-academy` or `username.github.io`).
2. Upload this folder so `index.html` is at the **repository root** (or the `docs/` / Pages branch root).
3. In the repo: **Settings → Pages → Deploy from a branch** → choose `main` (or `gh-pages`) and `/` (root).
4. Open `https://<user>.github.io/<repo>/` (or `https://<user>.github.io/` for a user site).

The `.nojekyll` file is required so GitHub does not ignore the `data/` folder.

## Learner accounts (recommended for production)

Without Supabase, accounts stay **only in that browser** (`localStorage`). Clearing site data or switching devices loses login.

1. Create a free [Supabase](https://supabase.com) project.
2. Run the SQL from **Admin → Settings → Learner accounts** (and the Users & access SQL if you need per-user unlocks).
3. Paste **Project URL** + **anon key** there and **Save**.
4. **Push** curriculum to GitHub so `__auth` is published with the site.
5. In Supabase → **Authentication → URL configuration**, set **Site URL** to your github.io URL.
6. Optional but recommended: **Authentication → Providers → Email** → turn **off Confirm email** so learners can sign in immediately after signup.

Admin content editing still uses your **GitHub username + personal access token** (repo write access).

## Admin visibility

**Admin → Visibility** hides tracks, modules, and topics from learners. Hidden items no longer appear in curriculum/lab lists for normal users. Grant exceptions per learner under **Admin → Users & access** (requires Supabase admin setup).

## Content and media storage

Admin edits are saved in the browser first. **Push to GitHub** publishes them as separate small files:

```
index.html                         app (no built-in images)
data/
  index.json                       settings, visibility and the list of content files
  topics/module-01/topic-01.json   one file per topic (text, subtopics, quiz, resource list)
  modules/module-01.json           module descriptions
  labs/L002.json                   one file per lab
  custom/curriculum-additions.json topics and labs added in the curriculum manager
  assets/
    site/                          hero and module artwork (never removed by Push)
    topics/module-01/topic-01/
      images/  diagrams/  videos/  files/
    labs/L002/
      images/  diagrams/  videos/  files/
    modules/module-01/             media attached to a module page (same subfolders)
```

- Images (uploads, pasted or inserted into the editors) are converted to WebP and resized to at most 1920px before saving. Inline images must be under 1.5 MB after that.
- SVG diagrams are minified.
- Images pasted into topic, subtopic and lab text are pulled out into `images/img-<hash>.webp` files when you push, so lesson JSON stays small.
- Push only deletes asset files that no content links to any more.
- Videos over 25 MB trigger a warning. For long videos, use an unlisted YouTube or Vimeo link instead; GitHub rejects files over 100 MB.

## Guest access

Home, outcomes, and contact stay public. **Curriculum**, **topics/modules**, and **labs** require sign-in.

## Limits of content protection

The sign-in wall and Visibility settings only hide content inside the app. On GitHub Pages the repository is public, so lesson files in `data/` and the lesson text inside `index.html` can still be read directly. To truly protect premium content, store it in Supabase behind row-level security and keep only free content in this repository.
