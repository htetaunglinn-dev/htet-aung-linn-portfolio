import { describe, it, expect } from 'vitest';
import { damp, getJourneyPosition } from './journey';

// Three sections in a 5000px page, seen through a 1000px viewport.
const position = (scrollY: number) => getJourneyPosition([0, 1000, 3500], scrollY, 1000, 5000);

describe('getJourneyPosition', () => {
  it('starts at station 0 and ends at the last station', () => {
    expect(position(0)).toBe(0);
    expect(position(4000)).toBe(3);
  });

  it('clamps overscroll at both ends', () => {
    expect(position(-80)).toBe(0);
    expect(position(9999)).toBe(3);
  });

  it('reaches a station when its section starts at mid-screen', () => {
    expect(position(500)).toBe(1);
    expect(position(3000)).toBe(2);
  });

  it('interpolates between stations', () => {
    expect(position(1750)).toBeGreaterThan(1.4);
    expect(position(1750)).toBeLessThan(1.6);
  });

  it('changes pace gradually, even next to a much shorter section', () => {
    const uneven = (y: number) => getJourneyPosition([0, 1500, 2700, 2900], y, 1000, 6000);
    const pace = (y: number) => uneven(y + 1) - uneven(y);
    for (let y = 10; y < 4980; y++) {
      expect(pace(y)).toBeGreaterThanOrEqual(0);
      expect(Math.abs(pace(y + 1) - pace(y))).toBeLessThan(0.0006);
    }
  });

  it('never goes backwards while scrolling down', () => {
    let last = 0;
    for (let y = 0; y <= 4000; y += 50) {
      expect(position(y)).toBeGreaterThanOrEqual(last);
      last = position(y);
    }
  });
});

describe('damp', () => {
  it('gives the same result for one long frame as for several short ones', () => {
    const once = damp(0, 10, 4, 0.1);
    let split = 0;
    for (let i = 0; i < 5; i++) split = damp(split, 10, 4, 0.02);
    expect(split).toBeCloseTo(once);
  });
});
