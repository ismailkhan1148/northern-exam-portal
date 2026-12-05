import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ArrowRightLeft, User, CornerDownLeft } from 'lucide-react';
import { groupStudents } from './ui.jsx';

export default function CommandPalette({ open, onClose, navItems, roles, currentRole, students, onNavigate, onSwitchRole, onPickStudent }) {
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const people = useMemo(() => (open ? groupStudents(students) : []), [open, students]);

  useEffect(() => {
    if (open) {
      setQ('');
      setIdx(0);
      const t = setTimeout(() => inputRef.current && inputRef.current.focus(), 20);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open]);

  const term = q.trim().toLowerCase();
  const items = useMemo(() => {
    const list = [];
    navItems
      .filter((n) => !term || n.label.toLowerCase().includes(term))
      .forEach((n) => list.push({ key: `nav-${n.id}`, group: 'Go to', label: n.label, hint: n.group, Icon: n.icon, run: () => onNavigate(n.id) }));
    Object.values(roles)
      .filter((r) => r.key !== currentRole && (!term || r.label.toLowerCase().includes(term) || 'switch role'.includes(term)))
      .forEach((r) => list.push({ key: `role-${r.key}`, group: 'Switch role', label: `Switch to ${r.label}`, hint: r.userName, Icon: ArrowRightLeft, run: () => onSwitchRole(r.key) }));
    if (term.length >= 2) {
      people
        .filter((p) => p.rollNo.toLowerCase().includes(term) || p.name.toLowerCase().includes(term))
        .slice(0, 6)
        .forEach((p) => list.push({ key: `st-${p.rollNo}`, group: 'Candidates', label: p.name, hint: `${p.rollNo} · ${p.program} ${p.semester}`, Icon: User, run: () => onPickStudent(p.rollNo) }));
    }
    return list;
  }, [navItems, roles, currentRole, term, people, onNavigate, onSwitchRole, onPickStudent]);

  useEffect(() => { setIdx(0); }, [term]);
  useEffect(() => {
    const el = listRef.current && listRef.current.querySelector('[data-active="true"]');
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }, [idx]);

  if (!open) return null;

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(items.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (items[idx]) items[idx].run(); }
    else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
  };

  let lastGroup = '';
  return (
    <div className="cmdk-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cmdk" role="dialog" aria-modal="true" aria-label="Command palette">
        <label className="cmdk-input">
          <Search size={17} aria-hidden="true" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Jump to a page, switch role, or find a candidate"
            aria-label="Command palette search"
          />
          <kbd>Esc</kbd>
        </label>
        <ul className="cmdk-list" ref={listRef} role="listbox">
          {items.length === 0 && <li className="cmdk-empty">Nothing matches “{q}”.</li>}
          {items.map((item, i) => {
            const heading = item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            const Icon = item.Icon;
            return (
              <React.Fragment key={item.key}>
                {heading && <li className="cmdk-group" role="presentation">{heading}</li>}
                <li role="option" aria-selected={i === idx} data-active={i === idx}>
                  <button type="button" className={i === idx ? 'is-active' : ''} onMouseEnter={() => setIdx(i)} onClick={item.run}>
                    {Icon && <Icon size={17} aria-hidden="true" />}
                    <span className="cmdk-label">{item.label}</span>
                    <span className="cmdk-hint">{item.hint}</span>
                    {i === idx && <CornerDownLeft size={14} aria-hidden="true" />}
                  </button>
                </li>
              </React.Fragment>
            );
          })}
        </ul>
        <footer className="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Ctrl</kbd><kbd>K</kbd> toggle</span></footer>
      </div>
    </div>
  );
}
