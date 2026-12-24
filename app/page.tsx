'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useState } from 'react';
import Navigation from './components/Navigation';
import Reveal from './components/Reveal';
import SecureExternalLink from './components/SecureExternalLink';
import SmoothScroll from './components/SmoothScroll';
import WorkList from './components/WorkList';
import { useScrollProgress } from './hooks/useScrollProgress';
import { PROJECTS } from './project-data.const';

// Three.js is large and browser-only, so it loads after the page itself.
const Universe = dynamic(() => import('./components/universe/Universe'), { ssr: false });

const EMAIL = 'htaunglin@gmail.com';
const LINKEDIN = 'https://www.linkedin.com/in/htet-aung-linn-51146923b/';
const GITHUB = 'https://github.com/htetaunglinn-dev';
const FACEBOOK = 'https://www.facebook.com/profile.php?id=100064075331112';

const TOOLS = [
  { group: 'Frontend', items: 'React, Next.js, Angular, TypeScript, Redux, RxJS, Tailwind CSS, Sass' },
  { group: 'Backend', items: 'Node.js, Express, NestJS, GraphQL, REST APIs, Socket.io' },
  { group: 'Data', items: 'MongoDB, PostgreSQL, MySQL, Redis, Prisma, Firebase' },
  { group: 'Mobile', items: 'Flutter, Dart' },
  { group: 'Cloud and tools', items: 'AWS, Docker, Vercel, Nginx, Linux, GitHub Actions, Storybook, Vitest, Figma' },
];

export default function Home() {
  const heroRef = useScrollProgress<HTMLElement>('exit');
  const [isPhoneShown, setIsPhoneShown] = useState(false);

  return (
    <>
      <SmoothScroll />
      <Universe />
      <Navigation />

      <main className="overflow-x-clip">
        <section id="home" ref={heroRef} className="relative flex min-h-svh items-end lg:items-center">
          <div className="hero-content shell pt-64 pb-16 lg:py-32">
            <Reveal>
              <h1 className="max-w-[11ch] text-[clamp(2.75rem,6.2vw,5.25rem)] leading-[1.03] font-semibold tracking-[-0.04em] text-balance text-white sm:max-w-[13ch]">
                I build web products, front to back.
              </h1>
            </Reveal>
            <Reveal delay={150}>
              <p className="mt-7 max-w-[30rem] text-lg leading-relaxed text-soft md:text-xl">
                I&apos;m <b>Htet Aung Linn</b>, a full-stack engineer in Bangkok working with <b>Next.js</b>,{' '}
                <b>Node.js</b> and <b>TypeScript</b>. Right now I&apos;m building <b>Famoulee</b>, a private platform
                for families.
              </p>
            </Reveal>
            <Reveal delay={300} className="mt-9 flex flex-wrap gap-3">
              <a href="#projects" className="button focus-ring">
                See projects
              </a>
              <a href={`mailto:${EMAIL}`} className="button button-quiet focus-ring">
                Email me
              </a>
            </Reveal>
          </div>
        </section>

        <section id="work" className="section vista shell">
          <h2 className="drift-in">Work</h2>
          <WorkList />
        </section>

        <section id="projects" className="section shell">
          <h2 className="drift-in">Projects</h2>
          <ul className="grid gap-x-6 gap-y-12 md:grid-cols-2 lg:gap-x-8 lg:gap-y-16">
            {PROJECTS.map((project, index) => (
              <li key={project.title} className="drift-in">
                <SecureExternalLink href={project.link} className="project group block">
                  <div className="project-shot relative aspect-[25/16] overflow-hidden rounded-2xl">
                    <Image
                      src={project.image}
                      alt={`${project.title} screens`}
                      fill
                      sizes="(min-width: 768px) 50vw, 100vw"
                      loading={index < 2 ? 'eager' : 'lazy'}
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                  <h3 className="mt-5 flex items-baseline justify-between text-xl font-medium text-white">
                    {project.title}
                    <span aria-hidden="true" className="project-arrow">
                      ↗
                    </span>
                  </h3>
                  <p className="mt-1.5 text-[17px] leading-relaxed text-soft">{project.description}</p>
                  <p className="mt-2 font-mono text-sm text-soft">{project.tags.join(', ')}</p>
                </SecureExternalLink>
              </li>
            ))}
          </ul>
        </section>

        <section id="about" className="section vista shell">
          <h2 className="drift-in">About</h2>
          <div className="drift-in panel grid gap-8 p-5 md:grid-cols-[minmax(0,320px)_1fr] md:gap-12 md:p-8">
            <Image
              src="/profile.jpg"
              alt="Htet Aung Linn"
              width={640}
              height={800}
              className="aspect-square w-full rounded-xl object-cover md:aspect-[4/5]"
            />
            <div className="max-w-[60ch] space-y-5 self-center text-lg leading-relaxed text-soft">
              <p className="text-xl leading-relaxed text-white md:text-2xl md:leading-snug">
                I take products from architecture to production, and I care most about speed, clean code and interfaces
                that feel obvious.
              </p>
              <p>
                I&apos;ve spent the last four years building enterprise CRM, fintech and consumer products, mostly in
                the React and Node.js world. At <b>GoFive</b> I led a CRM platform from concept to production and mentored
                other developers.
              </p>
              <p>
                Today I work remotely on <b>Famoulee</b>, across its web app, API and Flutter mobile app.
              </p>
              <a href="/Htet_Aung_Linn_Resume.pdf" download className="link focus-ring inline-block">
                Download resume <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>
        </section>

        <section id="tools" className="pb-10">
          <h2 className="sr-only">Tools</h2>
          <div className="shell">
            <dl className="drift-in panel divide-y divide-white/8 px-5 md:px-8">
              {TOOLS.map(({ group, items }) => (
                <div key={group} className="grid gap-1 py-5 md:grid-cols-[220px_1fr]">
                  <dt className="font-medium text-white">{group}</dt>
                  <dd className="leading-relaxed text-soft">{items}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="contact" className="section shell">
          <div className="drift-in">
            <h2 className="!mb-4">Have something to build?</h2>
            <p className="max-w-[34rem] text-lg leading-relaxed text-soft md:text-xl">
              Email is the quickest way to reach me. I&apos;m in Bangkok, GMT+7.
            </p>
            <a href={`mailto:${EMAIL}`} className="contact-email focus-ring">
              {EMAIL}
            </a>
            <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-4 text-[17px]">
              <li>
                <SecureExternalLink href={LINKEDIN} className="link focus-ring">
                  LinkedIn <span aria-hidden="true">↗</span>
                </SecureExternalLink>
              </li>
              <li>
                <SecureExternalLink href={GITHUB} className="link focus-ring">
                  GitHub <span aria-hidden="true">↗</span>
                </SecureExternalLink>
              </li>
              <li>
                {isPhoneShown ? (
                  <a href="tel:+66620911336" className="link focus-ring">
                    +66 620911336
                  </a>
                ) : (
                  <button type="button" onClick={() => setIsPhoneShown(true)} className="link focus-ring cursor-pointer">
                    Show phone number
                  </button>
                )}
              </li>
            </ul>
          </div>
        </section>

        <footer className="relative overflow-hidden pt-[62svh] pb-10 md:pt-[80svh]">
          {/* Where the 3D crystal planet's horizon sits (see universe/crystal-planet.ts) */}
          <div data-horizon aria-hidden="true" className="absolute top-[26svh] left-0 h-px w-px" />
          {/* Flat planet for browsers without WebGL */}
          <div aria-hidden="true" className="horizon-frame pointer-events-none absolute inset-0 overflow-hidden">
            <div data-page-progress className="horizon absolute top-40 left-1/2" />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/85 via-black/55 to-transparent"
          />
          <div className="shell relative flex flex-wrap items-center justify-between gap-x-8 gap-y-4 text-[15px] text-soft">
            <p>&copy; {new Date().getFullYear()} Htet Aung Linn</p>
            <ul className="flex gap-6">
              {[
                ['LinkedIn', LINKEDIN],
                ['GitHub', GITHUB],
                ['Facebook', FACEBOOK],
              ].map(([label, href]) => (
                <li key={label}>
                  <SecureExternalLink href={href} className="focus-ring rounded-md py-2 transition-colors hover:text-white">
                    {label}
                  </SecureExternalLink>
                </li>
              ))}
            </ul>
          </div>
        </footer>
      </main>
    </>
  );
}
