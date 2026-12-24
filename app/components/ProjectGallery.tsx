'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { PROJECTS } from '../project-data.const';
import { getSharedTags } from '../lib/project-filter';

const ALL = 'All';

/** Gallery of large project shots with a tag filter. Details slide over the shot on hover or focus. */
export default function ProjectGallery() {
  const [filter, setFilter] = useState(ALL);
  const filters = useMemo(() => [ALL, ...getSharedTags(PROJECTS)], []);
  const visible = PROJECTS.filter(({ tags }) => filter === ALL || (tags as readonly string[]).includes(filter));

  return (
    <div>
      <div role="group" aria-label="Filter projects by technology" className="flex flex-wrap justify-center gap-2 mb-10 md:mb-14">
        {filters.map((name) => {
          const count = name === ALL ? PROJECTS.length : PROJECTS.filter(({ tags }) => (tags as readonly string[]).includes(name)).length;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
              className={`min-h-11 px-5 rounded-full border text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9db2f7] ${
                filter === name
                  ? 'bg-white border-white text-black'
                  : 'bg-[#05070f]/80 border-white/15 text-gray-300 hover:border-white/40 hover:text-white'
              }`}
            >
              {name}
              <span className={`ml-2 tabular-nums ${filter === name ? 'text-black/60' : 'text-gray-400'}`}>{count}</span>
            </button>
          );
        })}
      </div>

      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10 lg:gap-x-8">
        {visible.map((project) => (
          <li key={project.title} className="drift-in">
            <a
              href={project.link}
              target="_blank"
              rel="noopener noreferrer"
              className="shot group block rounded-2xl focus:outline-none"
            >
              <div className="shot-frame relative aspect-[25/16] rounded-2xl overflow-hidden bg-[#0b1024] ring-1 ring-white/10 group-hover:ring-white/30 group-focus-visible:ring-2 group-focus-visible:ring-[#9db2f7]">
                <Image
                  src={project.image}
                  alt={`${project.title} preview`}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div className="shot-details absolute inset-0 flex flex-col justify-end p-6 bg-gradient-to-t from-black/95 via-black/75 to-black/20">
                  <p className="text-[15px] leading-relaxed text-gray-100">{project.description}</p>
                  <p className="mt-4 text-sm font-semibold text-white">Open live site ↗</p>
                </div>
              </div>
              <div className="flex items-baseline justify-between gap-4 mt-4 px-1">
                <h3 className="text-xl font-bold text-white">{project.title}</h3>
                <span className="shrink-0 text-sm text-[#c3d0fb]">{project.impact}</span>
              </div>
              <p className="shot-caption px-1 mt-2 text-[15px] leading-relaxed text-gray-200">{project.description}</p>
              <p className="px-1 mt-1.5 text-sm text-gray-300">{project.tags.join(', ')}</p>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
