import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Search } from 'lucide-react';
import { groupStudents } from './ui.jsx';

function useOutside(ref, onClose) {
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, onClose]);
}

export function GlobalSearch({ students, onPick }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOutside(ref, () => setOpen(false));
  const people = useMemo(() => groupStudents(students), [students]);
  const term = q.trim().toLowerCase();
  const hits = term ? people.filter((p) => p.rollNo.toLowerCase().includes(term) || p.name.toLowerCase().includes(term)).slice(0, 6) : [];
  return (
    <div className="gsearch" ref={ref}>
      <Search size={15} aria-hidden="true" />
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Find a candidate by roll no."
        aria-label="Find a candidate"
      />
      {open && term && (
        <ul className="gsearch-menu">
          {hits.length === 0 && <li className="gsearch-none">No candidate found</li>}
          {hits.map((p) => (
            <li key={p.rollNo}>
              <button type="button" onClick={() => { onPick(p.rollNo); setQ(''); setOpen(false); }}>
                <strong>{p.name}</strong>
                <span>{p.rollNo} · {p.program} {p.semester}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function NotificationBell({ items, onPick }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOutside(ref, () => setOpen(false));
  return (
    <div className="bell" ref={ref}>
      <button type="button" className="icon-btn" aria-label={`Notifications, ${items.length} open`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Bell key={`bell-${items.length}`} size={18} className={items.length ? 'bell-ring' : ''} />
        {items.length > 0 && <span key={`count-${items.length}`} className="bell-count">{items.length}</span>}
      </button>
      {open && (
        <div className="bell-menu" role="menu">
          <header>Notifications</header>
          {items.length === 0 ? (
            <p className="bell-empty">You are all caught up.</p>
          ) : (
            <ul>
              {items.map((n) => (
                <li key={n.id}>
                  <button type="button" role="menuitem" onClick={() => { onPick(n.tab); setOpen(false); }}>
                    <span className={`queue-bar tone-${n.tone}`} aria-hidden="true" />
                    <span><strong>{n.title}</strong><small>{n.detail}</small></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
