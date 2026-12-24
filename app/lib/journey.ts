/**
 * Maps the scroll offset to a position on the flight path, measured in stations.
 * Station `i` is reached when section `i` starts at mid-screen, and the last station
 * is the bottom of the page, so every section gets an equal share of the flight
 * no matter how tall it is. Between stations the pace changes gradually and never
 * reverses (monotone cubic interpolation), so the flight doesn't lurch at section edges.
 */
export function getJourneyPosition(
  sectionTops: number[],
  scrollY: number,
  viewportHeight: number,
  pageHeight: number
): number {
  const end = Math.max(0, pageHeight - viewportHeight);
  const stops = [0, ...sectionTops.slice(1).map((top) => Math.min(end, Math.max(0, top - viewportHeight / 2))), end];

  if (scrollY <= 0) return 0;

  // Stations per pixel in each span. An empty span has no pace of its own.
  const pace = stops.slice(1).map((stop, i) => (stop > stops[i] ? 1 / (stop - stops[i]) : 0));
  /** Pace at a station: the harmonic mean of its two sides, which keeps the curve monotone. */
  const paceAt = (i: number) => {
    const before = pace[i - 1] || pace[i] || 0;
    const after = pace[i] || before;
    return before && after ? (2 * before * after) / (before + after) : 0;
  };

  for (let i = 1; i < stops.length; i++) {
    if (scrollY < stops[i]) {
      const span = stops[i] - stops[i - 1];
      const t = (scrollY - stops[i - 1]) / span;
      const start = paceAt(i - 1) * span;
      const finish = paceAt(i) * span;
      return i - 1 + t * (start + t * (3 - 2 * start - finish + t * (start + finish - 2)));
    }
  }
  return stops.length - 1;
}

/** Frame-rate independent smoothing: moves `current` towards `target`. */
export function damp(current: number, target: number, rate: number, delta: number): number {
  return target + (current - target) * Math.exp(-rate * delta);
}
