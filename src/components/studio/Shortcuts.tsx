'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

const KEYS: [string, string][] = [
  ['/', 'Open or close this panel'],
  ['S', 'Search properties'],
  ['L', 'All listings'],
  ['A', 'Appraisal'],
  ['Esc', 'Close'],
];
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export function Shortcuts() {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(true);
  const dlg = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  useEffect(() => { try { setOn(localStorage.getItem('sk-keys') !== 'off'); } catch {} }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!on || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === '/' || k === '?') { e.preventDefault(); setOpen((o) => !o); return; }
      if (k === 's') { e.preventDefault(); setOpen(false); const el = document.getElementById('header-search') ?? document.querySelector<HTMLInputElement>('input[type=search]'); el?.focus(); }
      if (k === 'l') { setOpen(false); router.push('/properties'); }
      if (k === 'a') { setOpen(false); router.push('/#appraisal'); }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('sk:shortcuts', onOpen);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('sk:shortcuts', onOpen); };
  }, [router, on]);
  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const toggle = () => { const v = !on; setOn(v); try { localStorage.setItem('sk-keys', v ? 'on' : 'off'); } catch {} };
  return (
    <dialog ref={dlg} className="keys-panel" aria-label="Keyboard shortcuts" onClose={() => setOpen(false)} onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="p-6">
        <p className="font-serif text-2xl">Shortcuts</p>
        <ul className="mt-3 divide-y divide-secondary-200 dark:divide-secondary-750">
          {KEYS.map(([k, d]) => (
            <li key={k} className="flex items-center justify-between gap-6 py-2.5 text-sm"><span>{d}</span><kbd className="kbd">{k}</kbd></li>
          ))}
        </ul>
        <label className="mt-4 flex min-h-[44px] cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-primary-600" checked={on} onChange={toggle} /> Single-key shortcuts on
        </label>
        <button type="button" className="btn-secondary mt-3 w-full" onClick={() => setOpen(false)}>Close</button>
      </div>
    </dialog>
  );
}

export function ShortcutHint({ className = '' }: { className?: string }) {
  return (
    <button type="button" className={`keys-hint ${className}`} onClick={() => window.dispatchEvent(new Event('sk:shortcuts'))}>
      Press <kbd className="kbd">/</kbd> for shortcuts
    </button>
  );
}
