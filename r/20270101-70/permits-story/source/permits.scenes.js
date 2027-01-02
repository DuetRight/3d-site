const EX = 'An example room, drawn';
const A = { look: 'Usually no permit', pipes: 'Plumbing permit', wires: 'Electrical permit', walls: 'Construction permit' };
const look = { view: 'room', open: ['look'], say: ['Usually no permit.', 'Paint, cabinets, trim, and new tile on the floor or walls.'], tag: A.look };
const pipes = { view: 'room', open: ['pipes', 'plumb'], say: ['Plumbing permit.', 'Moving a sink, toilet or shower means a plumbing permit, from Public Health – Seattle & King County.'], tag: A.pipes };
const wires = { view: 'power', open: ['wires'], say: ['Electrical permit.', 'New outlets and extended circuits need an electrical permit.'], tag: A.wires };
const walls = { view: 'room', open: ['walls'], say: ['Construction permit.', 'Moving or removing a wall needs a construction permit, even when the wall holds nothing up.'], tag: A.walls };
export default {
  c1: { view: 'room', open: ['look'], say: ['One small bathroom.', 'Tap any part to see what it is.'], tag: EX },
  c2: { view: 'room', say: ['The room as it was.', 'Changing the look is one thing. Changing pipes, wires or walls is another.'], tag: EX },
  c3: { ...look, say: ['Which codes apply.', 'Bathroom outlets must be GFCI-protected, permit or not.'], tag: EX }, c4: walls, c5: { ...look, tag: EX }, c6: pipes,
  c7: { ...walls, say: ['Behind finished walls.', 'Inspections can require opening finished walls and floors.'] }, c8: { ...look, tag: EX }, c9: { ...look, tag: EX }, c10: { view: 'room', open: ['look'], say: ['The finished room.', 'Tap any part to see what it is.'], tag: EX },
  look, pipes, wires, walls,
  convert: { view: 'shower', open: ['pipes'], say: ['Tub to walk-in shower.', 'A shower needs a 2-inch drain. Many older tubs have 1½ inches.'], tag: A.pipes },
  toilet: { view: 'room', open: ['look'], part: 'toilet', tag: A.look }, tile: { view: 'room', open: ['look'], part: 'tile' }, paint: { view: 'room', open: ['look'], part: 'paint' }, vanity: { view: 'power', open: ['look'], part: 'vanity' }, light: { view: 'power', open: ['look'], part: 'light' },
  fan: { view: 'room', open: ['wires'], part: 'fan', tag: A.wires }, outlet: { view: 'power', open: ['wires'], part: 'outlet', tag: A.wires }, cable: { view: 'power', open: ['wires'], part: 'cable', tag: A.wires }, duct: { view: 'room', open: ['wires'], part: 'duct', tag: A.wires },
  frame: { view: 'room', open: ['walls'], part: 'frame', tag: A.walls }, window: { view: 'window', open: ['walls'], part: 'window', tag: A.walls }, shower: { view: 'shower', open: ['pipes'], part: 'shower', tag: A.pipes }, glass: { view: 'shower', open: ['pipes'], part: 'glass', tag: A.pipes },
  water: { view: 'shower', open: ['pipes', 'plumb'], part: 'p-water', tag: A.pipes }, valve: { view: 'shower', open: ['pipes', 'plumb'], part: 'p-valve', tag: A.pipes }, drain: { view: 'shower', open: ['pipes', 'plumb'], part: 'p-drain', tag: A.pipes },
  old: { view: 'room', part: 'tub', tag: EX }, oldtile: { view: 'room', part: 'oldtile', tag: EX }, oldvanity: { view: 'power', part: 'oldvanity', tag: EX }, oldtoilet: { view: 'room', part: 'oldtoilet', tag: EX }, oldlight: { view: 'power', part: 'oldlight', tag: EX },
};
