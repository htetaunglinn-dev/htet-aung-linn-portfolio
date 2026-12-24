/**
 * Maps the scroll offset to a position on the flight path, measured in stations.
 * Station `i` is reached when section `i` starts at mid-screen, and the last station
 * is the bottom of the page, so every section gets an equal share of the flight
 * no matter how tall it is.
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

  for (let i = 1; i < stops.length; i++) {
    if (scrollY < stops[i]) {
      const span = stops[i] - stops[i - 1];
      return span > 0 ? i - 1 + (scrollY - stops[i - 1]) / span : i;
    }
  }
  return stops.length - 1;
}

/** Frame-rate independent smoothing: moves `current` towards `target`. */
export function damp(current: number, target: number, rate: number, delta: number): number {
  return target + (current - target) * Math.exp(-rate * delta);
}
