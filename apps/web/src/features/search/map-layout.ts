export interface PinSpot {
  id: string;
  x: number;
  y: number;
}

const TAG_WIDTH = 76;
const TAG_HEIGHT = 38;

/**
 * Picks which homes get a price on the map. They arrive best first, and a price that would cover
 * a better one becomes a dot.
 */
export function choosePriced(spots: PinSpot[], selected?: string): Set<string> {
  const ordered = [...spots].sort((a, b) => Number(b.id === selected) - Number(a.id === selected));
  const placed: PinSpot[] = [];
  for (const spot of ordered) {
    const overlaps = placed.some(
      (other) => Math.abs(other.x - spot.x) < TAG_WIDTH && Math.abs(other.y - spot.y) < TAG_HEIGHT,
    );
    if (!overlaps) placed.push(spot);
  }
  return new Set(placed.map(({ id }) => id));
}
