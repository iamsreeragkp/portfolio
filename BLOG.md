# Writing a blog post

Posts are plain HTML pages. No build step.

## 1. Create the page

1. Pick a slug: lowercase words joined with dashes, e.g. `offline-first-sync-in-react-native`.
2. Copy `templates/blog-post.html` to `public/blog/<slug>.html`.
3. Search the file for `EDIT` and replace every value: title, description, slug (in 3 URLs), date (in 4 places, as `YYYY-MM-DD` except the visible one), dek, tags.
4. Write the article inside `<div class="prose">`. The comment at the top of that block lists the HTML for headings, code, lists, images and quotes.
   - Every `<h2>` shows up automatically in the "On this page" sidebar.
   - Reading time is calculated automatically.
   - Code blocks get a Copy button automatically. Inside `<pre><code>`, write `<` as `&lt;` and `>` as `&gt;`.
   - Put images in `public/assets/img/blog/<slug>/`.

The page is served at `https://sreeragkp.com/blog/<slug>`.

## 2. List the post

Add this block at the **top** of the `<ol class="posts">` list in **both** files:

- `public/blog/index.html` (all posts)
- `public/index.html` (home page "Writing" section; keep only the latest 3)

```html
<li class="post-item reveal">
  <a class="post-link" href="/blog/SLUG" data-cursor="Read">
    <time class="post-date" datetime="2027-01-15">15 Jan 2027</time>
    <span class="post-title">Article title</span>
    <span class="post-arrow" aria-hidden="true">→</span>
    <span class="post-summary">One-sentence summary.</span>
    <ul class="post-meta"><li>React Native</li><li>Sync</li></ul>
  </a>
</li>
```

The "First articles coming soon" message hides itself as soon as a post is in the list.

## 3. Add it to the sitemap

In `public/sitemap.xml`, add:

```xml
<url>
  <loc>https://sreeragkp.com/blog/SLUG</loc>
  <lastmod>2027-01-15</lastmod>
</url>
```

## 4. Preview and deploy

```sh
firebase serve --only hosting      # preview at http://localhost:5000/blog/SLUG
firebase deploy --only hosting
```
