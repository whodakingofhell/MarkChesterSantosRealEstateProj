'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { ThemeToggle } from './ThemeToggle';
import LanguageSwitcher from './LanguageSwitcher';
import { useState, useEffect, FormEvent } from 'react';

const links = [
  { href: '/properties', label: 'Properties' },
  { href: '/properties?type=HOUSE_AND_LOT', label: 'House and Lot' },
  { href: '/properties?type=CONDOMINIUM', label: 'Condominiums' },
  { href: '/properties?type=BEACHFRONT', label: 'Beachfront' },
  { href: '/#appraisal', label: 'Appraisal' },
  { href: '/blog', label: 'Journal' },
  { href: '/faq', label: 'FAQ' },
];

function SearchField({ id, onDone }: { id: string; onDone?: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  function submit(e: FormEvent) {
    e.preventDefault();
    const query = q.trim();
    router.push(query ? `/properties?query=${encodeURIComponent(query)}` : '/properties');
    onDone?.();
  }
  return (
    <form role="search" onSubmit={submit} className="flex items-center gap-2 border-b border-secondary-300 focus-within:border-ink dark:border-secondary-700 dark:focus-within:border-primary-300">
      <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-secondary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z" />
      </svg>
      <label htmlFor={id} className="sr-only">Search properties</label>
      <input
        id={id}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search a city, province or property"
        className="w-full bg-transparent py-2 text-sm text-ink placeholder-secondary-500 focus:outline-none dark:text-white"
      />
    </form>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setShowUserMenu(false);
  }, [pathname]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setShowUserMenu(false);
        setMobileOpen(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isLoggedIn = mounted && status === 'authenticated' && session;
  const isLoading = status === 'loading';

  const linkActive = (href: string) => href === '/properties' ? pathname === '/properties' : pathname === href;

  const account = (
    <>
      {!isLoading && isLoggedIn && (
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            aria-expanded={showUserMenu}
            aria-haspopup="menu"
            className="flex min-h-[44px] items-center gap-2 px-2 text-sm text-secondary-700 hover:text-ink dark:text-secondary-300 dark:hover:text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-secondary-300 font-serif text-base text-ink dark:border-secondary-600 dark:text-white">
              {(session.user?.name || 'U').charAt(0).toUpperCase()}
            </span>
            <span className="hidden max-w-[110px] truncate lg:inline">{session.user?.name || 'Account'}</span>
          </button>

          {showUserMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)} />
              <div role="menu" className="absolute right-0 z-50 mt-2 w-60 border border-secondary-200 bg-white py-1 shadow-xl dark:border-secondary-700 dark:bg-secondary-800">
                <div className="border-b border-secondary-200 px-4 py-3 dark:border-secondary-700">
                  <p className="text-sm font-medium text-ink dark:text-white">{session.user?.name}</p>
                  <p className="truncate text-xs text-secondary-500 dark:text-secondary-400">{session.user?.email}</p>
                  <p className="mt-1 text-xs text-primary-700 dark:text-primary-300">{(session.user as any)?.role || 'User'}</p>
                </div>
                <Link role="menuitem" href="/dashboard" className="block px-4 py-2.5 text-sm text-secondary-700 hover:bg-secondary-50 dark:text-secondary-300 dark:hover:bg-secondary-700">Dashboard</Link>
                <Link role="menuitem" href="/dashboard/profile" className="block px-4 py-2.5 text-sm text-secondary-700 hover:bg-secondary-50 dark:text-secondary-300 dark:hover:bg-secondary-700">Edit profile</Link>
                <hr className="my-1 border-secondary-200 dark:border-secondary-700" />
                <button
                  role="menuitem"
                  onClick={() => {
                    setShowUserMenu(false);
                    signOut({ callbackUrl: '/' });
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                >
                  Sign out
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {!isLoading && !isLoggedIn && (
        <Link href="/auth/login" className="flex min-h-[44px] items-center whitespace-nowrap px-2 text-sm text-secondary-700 hover:text-ink dark:text-secondary-300 dark:hover:text-white">
          Sign in
        </Link>
      )}

      {isLoading && <div className="h-8 w-8 rounded-full bg-secondary-200 dark:bg-secondary-700" aria-hidden="true" />}
    </>
  );

  return (
    <header className="relative z-50 bg-white dark:bg-secondary-900">
      <div className="bg-ink text-ivory dark:bg-black">
        <p className="wrap py-2 text-center text-xs tracking-wide">
          <span className="hidden sm:inline">PRC-licensed real estate broker and appraiser. </span>
          <span className="sm:hidden">PRC-licensed broker. </span>
          <a href="tel:+639174722107" className="whitespace-nowrap underline underline-offset-2 hover:text-primary-200">Call +63 917 472 2107</a>
        </p>
      </div>

      <div className="wrap grid h-20 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4">
        <div className="hidden max-w-xs md:block">
          <SearchField id="header-search" />
        </div>
        <button
          className="flex h-11 w-11 items-center justify-center text-ink md:hidden dark:text-white"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          <svg aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {mobileOpen ? (
              <path strokeLinecap="round" strokeWidth={1.5} d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path strokeLinecap="round" strokeWidth={1.5} d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>

        <Link href="/" className="text-center leading-none" aria-label="Philippine Skyland home">
          <span className="block whitespace-nowrap font-serif text-xl text-ink min-[400px]:text-2xl sm:text-[1.9rem] dark:text-white">Philippine Skyland</span>
          <span className="mt-1 hidden text-[10px] uppercase tracking-luxe text-secondary-500 sm:block">Brokerage and Appraisal</span>
        </Link>

        <div className="flex items-center justify-end gap-1">
          <div className="hidden md:block"><LanguageSwitcher /></div>
          <ThemeToggle />
          {account}
        </div>
      </div>

      <nav aria-label="Main" className="hidden border-b border-secondary-200 md:block dark:border-secondary-750">
        <ul className="wrap flex flex-wrap items-center justify-center gap-x-8 pb-3">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={linkActive(link.href) ? 'page' : undefined}
                className={`inline-flex min-h-[40px] items-center text-sm transition-colors ${
                  linkActive(link.href)
                    ? 'text-ink underline decoration-primary-500 underline-offset-8 dark:text-white'
                    : 'text-secondary-700 hover:text-ink dark:text-secondary-300 dark:hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            </li>
          ))}
          {isLoggedIn && (
            <li>
              <Link
                href="/dashboard"
                aria-current={pathname.startsWith('/dashboard') ? 'page' : undefined}
                className="inline-flex min-h-[40px] items-center text-sm text-primary-700 hover:text-ink dark:text-primary-300 dark:hover:text-white"
              >
                Dashboard
              </Link>
            </li>
          )}
        </ul>
      </nav>

      {mobileOpen && (
        <div id="mobile-menu" className="border-y border-secondary-200 bg-white md:hidden dark:border-secondary-750 dark:bg-secondary-900">
          <div className="wrap py-4">
            <SearchField id="mobile-search" onDone={() => setMobileOpen(false)} />
            <ul className="mt-4 divide-y divide-secondary-200 dark:divide-secondary-750">
              {links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} onClick={() => setMobileOpen(false)} className="flex min-h-[48px] items-center font-serif text-xl text-ink dark:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
              {isLoggedIn && (
                <li>
                  <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="flex min-h-[48px] items-center font-serif text-xl text-primary-700 dark:text-primary-300">
                    Dashboard
                  </Link>
                </li>
              )}
            </ul>
            <div className="mt-4"><LanguageSwitcher /></div>
          </div>
        </div>
      )}
    </header>
  );
}
