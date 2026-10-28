'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';

/* ─── Types ─────────────────────────────────────────────────────────── */
interface NavItem {
  href: string;
  label: string;
  description?: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

/* ─── Dropdown component ─────────────────────────────────────────────── */
function DropdownMenu({
  group,
  onClose,
}: {
  group: NavGroup;
  onClose: () => void;
}) {
  return (
    <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 w-52 bg-white/95 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-200/60 py-2 z-50 animate-fadeIn">
      {group.items.map(({ href, label, description }) => (
        <Link
          key={href}
          href={href}
          onClick={onClose}
          className="flex flex-col px-4 py-2.5 hover:bg-[#f5f5f7] transition-colors rounded-lg mx-1"
        >
          <span className="text-[13px] font-medium text-gray-800">{label}</span>
          {description && (
            <span className="text-[11px] text-gray-400 mt-0.5">{description}</span>
          )}
        </Link>
      ))}
    </div>
  );
}

/* ─── NavGroup button ────────────────────────────────────────────────── */
function NavGroupButton({
  group,
  isActive,
  onClick,
}: {
  group: NavGroup;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative flex items-center gap-0.5 px-3 py-1 text-[13px] rounded-md transition-colors duration-150 font-normal tracking-tight select-none ${
        isActive
          ? 'text-gray-900 bg-black/[0.06]'
          : 'text-gray-600 hover:text-gray-900 hover:bg-black/[0.04]'
      }`}
    >
      {group.label}
      <svg
        className={`w-3 h-3 ml-0.5 transition-transform duration-200 ${isActive ? 'rotate-180' : ''}`}
        fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
    </button>
  );
}

/* ─── Main Navbar ────────────────────────────────────────────────────── */
export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [username, setUsername] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/me')
      .then((r) => r.json())
      .then((d) => { setUsername(d.username); setRole(d.role); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveGroup(null);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Close dropdown on route change
  useEffect(() => {
    setActiveGroup(null);
    setMenuOpen(false);
  }, [pathname]);

  const handleLogout = useCallback(async () => {
    await fetch('/api/logout', { method: 'POST' });
    setUsername(null);
    setRole(null);
    router.push('/login');
  }, [router]);

  const isAdmin = role === 'admin' || username === 'wdadmin';

  /* ── Nav groups definition ── */
  const groups: NavGroup[] = [
    {
      label: 'Jobs',
      items: [
        { href: '/checking', label: 'Serial Check', description: 'Verify a serial number' },
        { href: '/create-job', label: 'Add Job', description: 'Create a new job record' },
        { href: '/job-report', label: 'Report', description: 'Search & export job records' },
      ],
    },
    {
      label: 'Products',
      items: [
        { href: '/product-search', label: 'Product Search', description: 'Look up product info' },
        { href: '/supplier-serial', label: 'Supplier Serial', description: 'Look up supplier data' },
        { href: '/email-tracking', label: 'Email Tracking', description: 'Send tracking emails' },
      ],
    },
    ...(isAdmin
      ? [
          {
            label: 'Admin',
            items: [
              { href: '/import-jobs', label: 'Import Jobs', description: 'Bulk upload via CSV/XLSX' },
              { href: '/product-master', label: 'Product Master', description: 'Upload product list' },
              { href: '/signup', label: 'Create User', description: 'Add a new user account' },
            ],
          },
        ]
      : []),
  ];

  const toggleGroup = (label: string) => {
    setActiveGroup((prev) => (prev === label ? null : label));
  };

  return (
    <>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateX(-50%) translateY(-4px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
        .animate-fadeIn { animation: fadeIn 0.15s ease; }
      `}</style>

      <nav
        style={{ WebkitBackdropFilter: 'saturate(180%) blur(20px)' }}
        className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-white/80 backdrop-blur-xl border-b border-gray-200/60'
            : 'bg-white/72 backdrop-blur-lg border-b border-transparent'
        }`}
      >
        <div ref={navRef} className="max-w-[980px] mx-auto px-4 h-12 flex items-center justify-between gap-6">

          {/* Logo */}
          <Link href="/" className="flex-shrink-0 flex items-center">
            <Image
              src="/shokzserial_icon.svg"
              alt="Shokz Serial"
              width={68}
              height={22}
              className="h-6 w-auto object-contain"
              priority
            />
          </Link>

          {/* Desktop — grouped dropdowns, centered */}
          <div className="hidden md:flex items-center gap-1 flex-1 justify-center">
            {groups.map((group) => (
              <div key={group.label} className="relative">
                <NavGroupButton
                  group={group}
                  isActive={activeGroup === group.label}
                  onClick={() => toggleGroup(group.label)}
                />
                {activeGroup === group.label && (
                  <DropdownMenu group={group} onClose={() => setActiveGroup(null)} />
                )}
              </div>
            ))}
          </div>

          {/* Right — username + sign out */}
          <div className="flex items-center gap-3 flex-shrink-0">
            {username && (
              <span className="hidden sm:block text-[12px] text-gray-500">
                {username}
              </span>
            )}
            <button
              onClick={handleLogout}
              className="text-[13px] text-gray-600 hover:text-gray-900 transition-colors px-3 py-1 rounded-md hover:bg-black/[0.05]"
            >
              Sign out
            </button>

            {/* Mobile hamburger */}
            <button
              className="md:hidden p-1.5 rounded-md text-gray-600 hover:bg-black/[0.06] transition"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round"
                  d={menuOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu — grouped with section headers */}
        {menuOpen && (
          <div className="md:hidden bg-white/97 backdrop-blur-xl border-t border-gray-200/60 pb-4">
            {groups.map((group, gi) => (
              <div key={group.label}>
                <p className="px-6 pt-4 pb-1 text-[11px] font-semibold text-gray-400 uppercase tracking-widest">
                  {group.label}
                </p>
                {group.items.map(({ href, label }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    className="block px-6 py-2.5 text-[14px] text-gray-700 hover:text-gray-900 hover:bg-black/[0.04] transition"
                  >
                    {label}
                  </Link>
                ))}
                {gi < groups.length - 1 && (
                  <div className="mx-6 mt-3 border-t border-gray-100" />
                )}
              </div>
            ))}
            {username && (
              <div className="px-6 pt-3 mt-1 border-t border-gray-100">
                <span className="text-[12px] text-gray-400">{username} · {role}</span>
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Spacer */}
      <div className="h-12" />
    </>
  );
}
