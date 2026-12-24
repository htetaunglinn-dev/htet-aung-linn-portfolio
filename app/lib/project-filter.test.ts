import { describe, it, expect } from 'vitest';
import { getSharedTags } from './project-filter';

describe('getSharedTags', () => {
  it('returns only tags shared by two or more projects, most used first', () => {
    const projects = [{ tags: ['React', 'Redis'] }, { tags: ['Next.js', 'React'] }, { tags: ['Next.js', 'React'] }];
    expect(getSharedTags(projects)).toEqual(['React', 'Next.js']);
  });

  it('returns nothing for no projects', () => {
    expect(getSharedTags([])).toEqual([]);
  });
});
