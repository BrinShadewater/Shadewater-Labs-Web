export const board = {
  title: 'All four rotations',
  src: '/brinespace-desalination-rotations.webp',
  alt: 'Development board with a north, east, south and west intake. Each room has doors on its other three sides.',
  width: 1600,
  height: 900,
};

// The board is an atlas of four separately authored rooms. Coordinates below
// are in original image pixels. The filter positions are relative to each room.
export const layouts = [
  { side: 'North', left: 49, filterX: 297, filterY: 137, placement: 'in the upper right corner' },
  { side: 'East', left: 434, filterX: 297, filterY: 241, placement: 'halfway down the right wall' },
  { side: 'South', left: 819, filterX: 296, filterY: 336, placement: 'in the lower right corner' },
  { side: 'West', left: 1204, filterX: 66, filterY: 249, placement: 'halfway down the left wall' },
] as const;
export type IntakeLayout = (typeof layouts)[number];
export const roomFrame = { top: 252, width: 352, height: 412 };

export function rotationBoard(layout: IntakeLayout) {
  const { top, width, height } = roomFrame;
  const x = (layout.left + width / 2) / board.width;
  const y = (top + height / 2) / board.height;
  return { ...board, focus: { x, y } };
}
