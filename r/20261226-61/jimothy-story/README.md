# The raccoon story (Jimothy)

Files for the blog post at duetright.com/blog/jimothy-fan-page-snack-run.

- `story.css`, `story.js`, `img/`: the page itself. The 3D models and the small pictures stay in `r/20261226-60/jimothy-story`.
- `source/`: what `story.js` is built from. `source/build.sh <folder with three.js> <esbuild>` makes it again.
- `source/body.html`: the post's words and layout. `@@` stands for this folder's address.

The post's body in Webflow is `source/body.html` with that address filled in. Never change files in a release that is live; add a new release folder.
