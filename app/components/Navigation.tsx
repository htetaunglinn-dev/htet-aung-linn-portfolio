'use client';

import { useEffect, useState } from 'react';

const LINKS = [
  { id: 'work', label: 'Work' },
  { id: 'projects', label: 'Projects' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

export default function Navigation() {
  const [active, setActive] = useState('');
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    // The section crossing the middle of the screen is the current one.
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setActive(entry.target.id)),
      { rootMargin: '-45% 0px -50% 0px' }
    );
    document.querySelectorAll('main section[id]').forEach((section) => observer.observe(section));

    return () => {
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && setIsMenuOpen(false);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMenuOpen]);

  return (
    <header className={`site-header ${isScrolled || isMenuOpen ? 'is-solid' : ''}`}>
      <nav aria-label="Main" className="shell flex h-[72px] items-center justify-between">
        <a href="#home" className="focus-ring rounded-md text-[17px] font-semibold text-white">
          Htet Aung Linn
        </a>

        <ul className="hidden items-center gap-1 md:flex">
          {LINKS.map(({ id, label }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={active === id ? 'location' : undefined}
                className="focus-ring block rounded-lg px-4 py-2.5 text-[15px] text-soft transition-colors hover:text-white aria-[current]:text-white"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>

        <button
          type="button"
          aria-expanded={isMenuOpen}
          aria-controls="mobile-menu"
          onClick={() => setIsMenuOpen((value) => !value)}
          className="focus-ring -mr-3 h-11 rounded-lg px-3 text-[15px] font-medium text-white md:hidden"
        >
          {isMenuOpen ? 'Close' : 'Menu'}
        </button>
      </nav>

      {isMenuOpen && (
        <ul id="mobile-menu" className="shell pb-6 md:hidden">
          {LINKS.map(({ id, label }) => (
            <li key={id} className="border-t border-white/8">
              <a href={`#${id}`} onClick={() => setIsMenuOpen(false)} className="focus-ring block py-4 text-lg text-white">
                {label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
