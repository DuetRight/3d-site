# The bricks page with the Alki Point Lighthouse

Used by https://www.duetright.com/bricks (Webflow embed on that page). The page's first version lives at `duetright-brick-models.netlify.app/v1/`; this folder takes over its script and style and adds the lighthouse.

- `bricks/models.json`: the list of models, in the order of the cards. The five animals have a `base`, so their files still come from the first address, unchanged.
- `bricks/models/lighthouse/`: 160 pieces of 40 kinds (`model.json`) and the small picture. No print files: the card says it is for playing on the page.
- `bricks/page.js`: the first version plus: `base`, models without files, see-through pieces, and a wider light for a bigger model.
- `bricks/page.css`: the first version plus the card rows for six models.

To add a model: put its folder under `bricks/models/` and add an entry to `models.json`.
To go back: point the two addresses in the Webflow embed at `duetright-brick-models.netlify.app/v1/page.css` and `/v1/page.js` again.

The generator is `model.py` in the lighthouse's working files (`bricks-page/`).
