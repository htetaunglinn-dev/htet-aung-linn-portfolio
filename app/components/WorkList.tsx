'use client';

import Image from 'next/image';
import { useState } from 'react';
import { WORK } from '../work-data.const';
import SecureExternalLink from './SecureExternalLink';

const years = (period: string) => {
  const [from, to] = period.split(' - ').map((part) => part.match(/\d{4}/)?.[0] ?? 'now');
  return `${from} to ${to}`;
};

/** Jobs as a dated list. Each row opens to show the detail behind the one-line summary. */
export default function WorkList() {
  const [open, setOpen] = useState<string | null>(WORK[0].company);

  return (
    <ul className="panel divide-y divide-white/8 px-5 md:px-8">
      {WORK.map((job, index) => {
        const isOpen = open === job.company;
        return (
          <li key={job.company}>
            <h3>
              <button
                type="button"
                id={`job-${index}`}
                aria-expanded={isOpen}
                aria-controls={`job-detail-${index}`}
                onClick={() => setOpen(isOpen ? null : job.company)}
                className="group focus-ring grid w-full cursor-pointer grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 rounded-lg py-6 text-left md:grid-cols-[220px_1fr_auto]"
              >
                <span className="text-lg font-medium text-white">{job.company}</span>
                <span className="col-span-2 row-start-2 text-base text-soft transition-colors group-hover:text-white md:col-span-1 md:col-start-2 md:row-start-1">
                  {job.summary}
                </span>
                <span className="flex items-center gap-4 font-mono text-sm text-soft">
                  {years(job.period)}
                  <span aria-hidden="true" className={`plus ${isOpen ? 'is-open' : ''}`} />
                </span>
              </button>
            </h3>

            <div
              id={`job-detail-${index}`}
              role="region"
              aria-labelledby={`job-${index}`}
              className={`fold ${isOpen ? 'is-open' : ''}`}
              inert={!isOpen}
            >
              <div className="overflow-hidden">
                <div className="grid gap-6 pb-9 md:grid-cols-[220px_1fr]">
                  <div className="flex items-center gap-4 self-start md:block">
                    <Image
                      src={job.logo}
                      alt={`${job.company} logo`}
                      width={56}
                      height={56}
                      className="size-14 rounded-xl bg-white object-contain p-1.5"
                    />
                    <div className="text-[15px] leading-6 text-soft md:mt-4">
                      <p className="text-white">{job.position}</p>
                      <p>{job.location}</p>
                    </div>
                  </div>
                  <div className="max-w-[68ch]">
                    <p className="text-[17px] leading-relaxed text-white">{job.description}</p>
                    <ul className="mt-5 space-y-3 text-base leading-relaxed text-soft">
                      {job.achievements.map((item) => (
                        <li key={item} className="dash">
                          {item}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-6 font-mono text-sm leading-relaxed text-soft">{job.techStack.join(', ')}</p>
                    <SecureExternalLink href={job.companyUrl} className="link focus-ring mt-5 inline-block">
                      Visit {job.company} <span aria-hidden="true">↗</span>
                    </SecureExternalLink>
                  </div>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
