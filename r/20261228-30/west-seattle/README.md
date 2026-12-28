# Explore West Seattle: the row layout (2026-12-28)

Files for https://www.duetright.com/explore-west-seattle (Webflow page `6b30193da9e39e155efa000b`).
They take the place of `r/20261226-9/west-seattle/page.css` and `page.js`. The pictures of the places stay where they are.

| File | What it is |
| --- | --- |
| `page.css` | The page's stylesheet. Named in the first code block of the page. |
| `page.js` | Opens a landmark's 3D model over the whole window, and shows every landmark as one row beside the painted map. Named in the last code block of the page. |
| `map-west-seattle.webp` | West Seattle cut out of our painted map of Seattle (`r/20261213-1/assets/img/wc-map-wseattle.jpg`, x 70 to 650, y 838 to 1588), 1160 x 1500. |
| `thumbs/<place>.webp` | Small pictures (480 x 270) for the rows of nine places, each made from the picture its place shows on the page. |

## How the page works

- Every place is still a plain `<section class="section ews-lm" id="...">` in the page, and every area of the
  neighborhood a `<section class="section ews-group">` that stands before its places. Nothing in their markup is
  special to this layout.
- The first code block holds the top (our words, the painted map) and opens the list, `<div id="ews-list">`.
  `page.js` brings every area and every place of the page into that list, in page order: an area becomes a heading,
  a place a numbered row that opens in place. Only one row is open at a time, and `#place-id` in the address opens that row.
- A small script at the top of the first block turns the rows on before the first paint. If `page.js` does not run,
  the rows go off again and every place shows in full, one under the other, with the page's own index of places.

## Adding a place

1. Add its section to the page as before: class `ews-lm`, an `id`, its name in an `<h3 class="lm-h">`, and its parts
   in `<div class="wrap">` blocks. It gets its row and its number by itself.
2. For a pin on the map, give the section its spot: `data-at="47.5612,-122.3868"` (latitude, longitude).
   Without one the place still has its row, only no pin. The places known today are listed in `AT` in `page.js`.
3. Its row shows the place's own picture. A `srcset` with an 800 px wide version keeps the row light.

## Rules

- Files in a release folder never change. A change gets a new folder, and the two addresses in the page move to it.
- No element around a model's box (`.ews-box`) may get `transform`, `filter`, `opacity`, `z-index`, `will-change` or
  `contain`: the model that fills the whole window would be caught inside it.
- A small picture in `thumbs/` is used only while its place still shows the picture it was made from (the table
  `SMALL` in `page.js`). A place with a new picture shows that picture in its row.
