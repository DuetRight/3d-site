# r/20261225-40: site links (YouTube in the top bar, footer lists)

Two variants of one small script. It only adds; nothing on a page is removed.

- `js/dr-links.js`: with the link to /bricks in the footer.
- `js/dr-links-nobricks.js`: the same without that link, for use until /bricks is live.

What it does on duetright.com:

- Top bar: a YouTube button (youtube.com/@WeDuetRight) next to "Start Your Project" on computers and next to the menu button on phones. It shows its word where the bar has room, otherwise the icon. Pages that already show the "Click to Watch Our Channel!" strip above the menu are left alone.
- Footer: adds links that were missing (3D Models, more service pages, a column "Explore in 3D") and puts YouTube first under Follow.

It handles the three page styles: 3D pages (`.header-right`), service pages (`.header-actions`) and pages with the shared Webflow menu (`.nav_wrap`). Pages with a menu of their own (Studios and game pages) are not touched.

Loaded as one site-wide footer script registered in Webflow. Undo: remove that script from the site and publish.
