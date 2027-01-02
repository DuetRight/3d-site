const EX = 'An example room, drawn';
const A = { fresh: 'A refresh', open: 'A renovation', wet: 'Waterproofing', shower: 'Our smallest project' };
const refresh = { view: 'room', open: ['fresh'], say: ['A refresh.', 'Everything stays where it is, and the walls stay closed.'], tag: A.fresh };
const opened = { view: 'room', open: ['open'], say: ['A renovation.', 'Once demolition starts, hidden issues like mold or rotten framing can show up.'], tag: A.open };
const pan = { view: 'shower', open: ['wet'], say: ['Where the work is.', 'A tiled shower is really a waterproofing system with tile on top of it.'], tag: A.wet };
const done = { view: 'room', open: ['shower'], say: ['Our smallest project.', 'Tub out, waterproofing, a sloped pan, tile to the ceiling, a niche and a glass panel.'], tag: A.shower };
export default {
  c1: { view: 'room', say: ['A tired bathroom.', 'Tap any part to see what it is.'], tag: EX },
  c2: { view: 'shower', say: ['The floor and the surround.', 'They take up most of the room and most of the budget.'], tag: EX },
  c3: { view: 'room', say: ['Which one do you have?', 'A refresh leaves the walls closed. A renovation opens them.'], tag: EX },
  c4: refresh, c5: { view: 'low', open: ['open'], say: ['A refresh covers up.', 'It does not fix what is behind the tile.'], tag: A.open }, c6: done,
  c7: { view: 'room', open: ['fresh'], say: ['Do the cosmetic items now.', 'Leave the tub or shower alone until you can do it properly.'], tag: 'First the refresh' },
  c8: { view: 'shower', open: ['cover'], say: ['A one-day install.', 'Prefab panels go over your existing surfaces.'], tag: EX },
  refresh, opened, pan, done,
  reglaze: { view: 'shower', open: ['fresh'], part: 'glaze', tag: A.fresh }, vanity: { view: 'power', open: ['fresh'], part: 'vanity', tag: A.fresh }, light: { view: 'power', open: ['fresh'], part: 'light', tag: A.fresh }, mirror: { view: 'power', open: ['fresh'], part: 'mirror', tag: A.fresh }, paint: { view: 'room', open: ['fresh'], part: 'paint', tag: A.fresh },
  pipes: { view: 'room', open: ['open', 'plumb'], say: ['Water and wiring.', 'Use licensed pros for any work behind the walls.'], tag: 'Pipe routes are drawn, not measured' },
  frame: { view: 'shower', open: ['open'], part: 'frame', tag: A.open }, rot: { view: 'low', open: ['open'], part: 'rot', tag: A.open },
  band: { view: 'shower', open: ['wet'], part: 'band', tag: A.wet }, slope: { view: 'low', open: ['wet'], part: 'pan', tag: A.wet },
  tile: { view: 'shower', open: ['shower'], part: 'tile', tag: A.shower }, niche: { view: 'shower', open: ['shower'], part: 'niche', tag: A.shower }, tiled: { view: 'low', open: ['shower'], part: 'floor', tag: A.shower }, head: { view: 'shower', open: ['shower'], part: 'head', tag: A.shower }, glass: { view: 'shower', open: ['shower'], part: 'glass', tag: A.shower },
  both: { view: 'room', open: ['fresh', 'shower'], say: ['Then the wet area.', 'It is the part that has to be built right the first time.'], tag: 'Then the shower' },
  oldtub: { view: 'room', part: 'tub', tag: EX }, panel: { view: 'shower', open: ['cover'], part: 'panel', tag: EX },
};
