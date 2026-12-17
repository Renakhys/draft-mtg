/**
 * Where each player's panel sits on the phone and which way it faces.
 * Seats are listed clockwise around the table (seen from above, phone bottom = south),
 * so the first-player roulette can go around in turn order.
 *
 *  2 players: bottom ↑ · top (180°)
 *  3 players: bottom-left (90°) · top (180°) · bottom-right (−90°)
 *  4 players: bottom-left · top-left (90°) · top-right · bottom-right (−90°)
 */
export interface Seat {
  left: number;
  top: number;
  width: number;
  height: number;
  /** Rotation of the panel content, degrees. */
  rotate: 0 | 90 | 180 | -90;
  /** Panel size as the player reads it (swapped when rotated 90°). */
  innerWidth: number;
  innerHeight: number;
}

function seat(left: number, top: number, width: number, height: number, rotate: Seat['rotate']): Seat {
  const sideways = rotate === 90 || rotate === -90;
  return { left, top, width, height, rotate, innerWidth: sideways ? height : width, innerHeight: sideways ? width : height };
}

export function seatLayout(players: number, w: number, h: number): Seat[] {
  const hw = w / 2;
  const hh = h / 2;
  switch (players) {
    case 3:
      return [seat(0, hh, hw, hh, 90), seat(0, 0, w, hh, 180), seat(hw, hh, hw, hh, -90)];
    case 4:
      return [seat(0, hh, hw, hh, 90), seat(0, 0, hw, hh, 90), seat(hw, 0, hw, hh, -90), seat(hw, hh, hw, hh, -90)];
    default:
      return [seat(0, hh, w, hh, 0), seat(0, 0, w, hh, 180)];
  }
}

/** Panels smaller than this (as the player reads them) use the compact layouts. */
export const COMPACT_HEIGHT = 320;
