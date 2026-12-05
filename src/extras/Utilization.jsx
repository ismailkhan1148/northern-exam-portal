import React, { useMemo } from 'react';
import { AnimatedNumber, Panel, PageIntro, Pill, fmtDay, shiftTime, shiftName, shiftOrder } from './ui.jsx';

export default function Utilization({ ctx }) {
  const { rooms, datesheet, students } = ctx;
  const slots = useMemo(
    () => [...new Set(datesheet.map((d) => `${d.date}|${d.shift}`))].sort((a, b) => {
      const [da, sa] = a.split('|');
      const [db, sb] = b.split('|');
      return da.localeCompare(db) || shiftOrder(sa) - shiftOrder(sb);
    }),
    [datesheet]
  );
  const eligible = (code) => students.filter((s) => s.courseCode === code && s.eligibility === 'Eligible').length;

  const cell = (room, slot) => {
    const [date, shift] = slot.split('|');
    const exams = datesheet.filter((d) => d.roomId === room.id && d.date === date && d.shift === shift);
    if (exams.length === 0) return null;
    const used = exams.reduce((n, e) => n + eligible(e.courseCode), 0);
    return { exams, used, pct: Math.round((used / room.capacity) * 100) };
  };

  const used = [];
  rooms.forEach((r) => slots.forEach((s) => { const c = cell(r, s); if (c) used.push({ room: r, ...c }); }));
  const avg = used.length ? Math.round(used.reduce((n, u) => n + u.pct, 0) / used.length) : 0;
  const low = used.filter((u) => u.pct < 60);
  const over = used.filter((u) => u.pct > 100);
  const idle = rooms.filter((r) => r.isAvailable && !used.some((u) => u.room.id === r.id));

  const tone = (pct) => (pct > 100 ? 'over' : pct >= 85 ? 'high' : pct >= 60 ? 'mid' : 'low');

  return (
    <div className="space-y-6">
      <PageIntro title="Hall utilization">How full each hall is for every slot. Low fill means a smaller hall would do; over 100% means candidates cannot all be seated.</PageIntro>

      <div className="stat-strip" role="list">
        <div className="stat-cell" role="listitem"><span className="stat-label">Average fill</span><strong className="stat-value">{avg}%</strong><span className="stat-note">across {used.length} bookings</span></div>
        <div className="stat-cell" role="listitem"><span className="stat-label">Under 60% full</span><strong className="stat-value"><AnimatedNumber value={low.length} /></strong><span className="stat-note">could use a smaller hall</span></div>
        <div className="stat-cell" role="listitem"><span className="stat-label">Over capacity</span><strong className="stat-value"><AnimatedNumber value={over.length} /></strong><span className="stat-note">{over.length ? 'Resolve before publishing' : 'None'}</span></div>
        <div className="stat-cell" role="listitem"><span className="stat-label">Unused halls</span><strong className="stat-value"><AnimatedNumber value={idle.length} /></strong><span className="stat-note">available but unbooked</span></div>
      </div>

      <Panel title="Occupancy by slot" flush>
        <div className="table-wrap">
          <table className="nx-table heat">
            <thead>
              <tr>
                <th>Hall</th>
                <th className="num">Seats</th>
                {slots.map((s) => {
                  const [d, sh] = s.split('|');
                  return <th key={s}>{fmtDay(d)}<small className="block muted">{shiftName(sh)} {shiftTime(sh)}</small></th>;
                })}
              </tr>
            </thead>
            <tbody>
              {rooms.map((r) => (
                <tr key={r.id} className={!r.isAvailable ? 'is-muted' : ''}>
                  <td>
                    <strong>{r.name}</strong>
                    <small className="block muted">{r.block}</small>
                    {!r.isAvailable && <Pill tone="rose">Not usable</Pill>}
                  </td>
                  <td className="num">{r.capacity}</td>
                  {slots.map((s) => {
                    const c = cell(r, s);
                    return (
                      <td key={s}>
                        {c && (
                          <div className={`heat-cell heat-${tone(c.pct)}`}>
                            <b>{c.pct}%</b>
                            <span>{c.exams.map((e) => e.courseCode).join(', ')}</span>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="legend legend-pad">
          <span><i className="heat-low" />Under 60%</span>
          <span><i className="heat-mid" />60–84%</span>
          <span><i className="heat-high" />85–100%</span>
          <span><i className="heat-over" />Over capacity</span>
        </div>
      </Panel>
    </div>
  );
}
