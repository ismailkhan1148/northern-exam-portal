import React, { useEffect, useRef, useState } from 'react';

export const DEPT = {
  'Computer Science': { short: 'CS', color: '#2f5fb3', soft: '#e8effb' },
  'Electrical Engineering': { short: 'EE', color: '#b7791f', soft: '#fbf1de' },
  'Mechanical Engineering': { short: 'ME', color: '#2f7d62', soft: '#e3f3ec' }
};

export const deptOf = (d) =>
  DEPT[d] || { short: (d || '?').slice(0, 2).toUpperCase(), color: '#64748b', soft: '#eef1f5' };

export const fmtDay = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short'
  });

export const fmtLong = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

export const shiftTime = (shift = '') => {
  const m = shift.match(/\((.*)\)/);
  return m ? m[1] : shift;
};
/** Morning papers sort before evening papers. */
export const shiftOrder = (shift = '') => (shift.startsWith('Morning') ? 0 : 1);
export const shiftName = (shift = '') => shift.split(' (')[0];

export const initials = (name = '') =>
  name
    .replace(/^(Prof\.|Dr\.|Mr\.|Ms\.|Engr\.)\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

/** Group the per-course student rows into one person per roll number. */
export function groupStudents(students) {
  const map = new Map();
  students.forEach((s) => {
    const existing = map.get(s.rollNo);
    if (!existing) {
      map.set(s.rollNo, {
        rollNo: s.rollNo,
        name: s.name,
        email: s.email,
        department: s.department,
        program: s.program,
        level: s.level,
        semester: s.semester,
        feeStatus: s.feeStatus,
        eligibility: s.eligibility,
        courses: [s.courseCode]
      });
    } else {
      existing.courses.push(s.courseCode);
      if (s.eligibility !== 'Eligible') {
        existing.eligibility = s.eligibility;
        existing.feeStatus = s.feeStatus;
      }
    }
  });
  return [...map.values()];
}

/** Locate a candidate on the active seating plan. */
export function findSeat(seatingPlan, rollNo, courseCode) {
  if (!seatingPlan) return null;
  for (const alloc of seatingPlan.roomAllocations) {
    for (let r = 0; r < alloc.grid.length; r++) {
      for (let c = 0; c < alloc.grid[r].length; c++) {
        const cell = alloc.grid[r][c];
        if (cell && cell.rollNo === rollNo && (!courseCode || cell.courseCode === courseCode)) {
          return { alloc, row: r, col: c, cell };
        }
      }
    }
  }
  return null;
}

export function downloadCsv(filename, rows) {
  if (!rows || rows.length === 0) return false;
  const headers = Object.keys(rows[0]);
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join(
    '\n'
  );
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return true;
}

export function Panel({ title, subtitle, action, children, className = '', flush = false }) {
  return (
    <section className={`panel ${className}`}>
      {(title || action) && (
        <header className="panel-head">
          <div>
            {title && <h3>{title}</h3>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action && <div className="panel-action">{action}</div>}
        </header>
      )}
      <div className={flush ? 'panel-body is-flush' : 'panel-body'}>{children}</div>
    </section>
  );
}

export function PageIntro({ title, children, action }) {
  return (
    <div className="page-intro">
      <div>
        <h2>{title}</h2>
        {children && <p>{children}</p>}
      </div>
      {action && <div className="page-intro-action">{action}</div>}
    </div>
  );
}

export function Pill({ tone = 'slate', children }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

export function Empty({ title, hint }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {hint && <span>{hint}</span>}
    </div>
  );
}

export function Meter({ value, max = 100, tone = 'blue' }) {
  const pct = max === 0 ? 0 : Math.min(100, Math.round((value / max) * 100));
  return (
    <div className="meter" aria-label={`${pct}%`}>
      <span className={`meter-fill meter-${tone}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Deterministic QR-style pattern for admit cards (visual only). */
export function PseudoQr({ value, size = 84 }) {
  const n = 21;
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const rnd = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return (h >>> 0) / 4294967295;
  };
  const inFinder = (x, y) =>
    (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
  const cells = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!inFinder(x, y) && rnd() > 0.52) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
    }
  }
  const finder = (x, y) => (
    <g key={`f-${x}-${y}`} transform={`translate(${x} ${y})`}>
      <rect width="7" height="7" />
      <rect x="1" y="1" width="5" height="5" fill="#fff" />
      <rect x="2" y="2" width="3" height="3" />
    </g>
  );
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} width={size} height={size} fill="#10233f" role="img" aria-label="Verification code">
      <rect x="-1" y="-1" width={n + 2} height={n + 2} fill="#fff" />
      {cells}
      {finder(0, 0)}
      {finder(n - 7, 0)}
      {finder(0, n - 7)}
    </svg>
  );
}

/** Counts up to a number (keeps any suffix such as "/7"). Honors reduced motion. */
export function AnimatedNumber({ value, duration = 650 }) {
  const text = String(value === undefined || value === null ? '' : value);
  const m = text.match(/^(\d+)(.*)$/);
  const target = m ? parseInt(m[1], 10) : 0;
  const suffix = m ? m[2] : '';
  const [n, setN] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    if (!m) return undefined;
    const reduce = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof requestAnimationFrame !== 'function') {
      setN(target);
      prev.current = target;
      return undefined;
    }
    const from = prev.current;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setN(Math.round(from + (target - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
      else prev.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return <>{text}</>;
  return <>{n}{suffix}</>;
}

/** Friendly empty page that tells the user which step has to happen first. */
export function EmptyFlow({ title, children, action }) {
  return (
    <div className="empty-flow">
      <div className="empty-flow-art" aria-hidden="true"><span /><span /><span /></div>
      <h3>{title}</h3>
      <p>{children}</p>
      {action && <button type="button" className="btn btn-primary" onClick={action.onClick}>{action.label}</button>}
    </div>
  );
}
