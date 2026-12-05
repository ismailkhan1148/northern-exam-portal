import React, { useMemo } from 'react';
import { CheckCircle, AlertTriangle } from 'lucide-react';
import { Panel, PageIntro, Pill, deptOf, fmtDay, shiftTime, shiftName, shiftOrder } from './ui.jsx';

export function scanClashes(datesheet, rooms, students) {
  const issues = [];
  const counts = {};
  students.forEach((s) => {
    if (s.eligibility === 'Eligible') counts[s.courseCode] = (counts[s.courseCode] || 0) + 1;
  });
  const eligible = (code) => counts[code] || 0;

  datesheet.forEach((ex) => {
    const room = rooms.find((r) => r.id === ex.roomId);
    if (!room) {
      issues.push({ id: `${ex.id}-room`, tone: 'rose', examIds: [ex.id], title: `${ex.courseCode} has no hall`, detail: 'Assign a hall before publishing.' });
      return;
    }
    if (!room.isAvailable) {
      issues.push({ id: `${ex.id}-na`, tone: 'rose', examIds: [ex.id], title: `${ex.courseCode} is booked in a closed hall`, detail: `${room.name}: ${room.unavailableReason || 'marked not usable'}.` });
    }
    const sameSlot = datesheet.filter((o) => o.date === ex.date && o.shift === ex.shift && o.roomId === ex.roomId);
    const slotTotal = sameSlot.reduce((n, o) => n + eligible(o.courseCode), 0);
    if (slotTotal > room.capacity && sameSlot[0].id === ex.id) {
      issues.push({ id: `${ex.id}-cap`, tone: 'amber', examIds: sameSlot.map((o) => o.id), title: `${room.name} is over capacity on ${fmtDay(ex.date)}`, detail: `${slotTotal} candidates for ${room.capacity} seats.` });
    }
  });

  datesheet.forEach((a, i) => {
    datesheet.slice(i + 1).forEach((b) => {
      if (a.date === b.date && a.program === b.program && a.semester === b.semester) {
        const sameSlot = a.shift === b.shift;
        issues.push({
          id: `${a.id}-${b.id}`,
          tone: 'rose',
          examIds: [a.id, b.id],
          title: `Student clash: ${a.courseCode} and ${b.courseCode}`,
          detail: `${a.program} ${a.semester} has two papers on ${fmtDay(a.date)}${sameSlot ? `, both in the ${shiftName(a.shift)} shift` : ''}.`
        });
      }
    });
  });
  return issues;
}

export default function ExamCalendar({ datesheet, rooms, students, compact = false }) {
  const days = useMemo(() => [...new Set(datesheet.map((d) => d.date))].sort(), [datesheet]);
  const issues = useMemo(() => scanClashes(datesheet, rooms, students), [datesheet, rooms, students]);
  const shifts = useMemo(() => [...new Set(datesheet.map((d) => d.shift))].sort((a, b) => shiftOrder(a) - shiftOrder(b)), [datesheet]);

  const grid = (
    <div className="cal-scroll">
      <div className="cal" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(${compact ? 132 : 172}px, 1fr))` }}>
        {days.map((d) => (
          <div className="cal-col" key={d}>
            <div className="cal-day">{fmtDay(d)}</div>
            {shifts.map((sh) => {
              const exams = datesheet.filter((x) => x.date === d && x.shift === sh);
              if (exams.length === 0) return null;
              return (
                <div className="cal-slot" key={sh}>
                  {!compact && <div className="cal-shift">{shiftName(sh)} · {shiftTime(sh)}</div>}
                  {exams.map((ex) => {
                    const dp = deptOf(ex.department);
                    const room = rooms.find((r) => r.id === ex.roomId);
                    const count = students.filter((s) => s.courseCode === ex.courseCode && s.eligibility === 'Eligible').length;
                    return (
                      <div className="cal-chip" key={ex.id} style={{ borderLeftColor: dp.color, background: dp.soft }}>
                        <strong>{ex.courseCode}</strong>
                        {!compact && <span>{ex.courseTitle}</span>}
                        <small>
                          {compact ? shiftName(sh) : `${room ? room.name : 'No hall'} · ${count} candidates`}
                        </small>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );

  if (compact) return grid;

  return (
    <div className="space-y-6">
      <PageIntro title="Exam calendar">Every paper in the session, grouped by day and shift, with an automatic clash scan.</PageIntro>

      <Panel
        title="Clash scan"
        subtitle={`${datesheet.length} papers checked for hall conflicts, capacity and student clashes`}
        action={issues.length === 0 ? <Pill tone="green">No issues</Pill> : <Pill tone="rose">{issues.length} to resolve</Pill>}
        flush={issues.length > 0}
      >
        {issues.length === 0 ? (
          <p className="scan-ok"><CheckCircle size={16} aria-hidden="true" /> No hall conflicts, capacity overruns or student clashes were found.</p>
        ) : (
          <ul className="queue">
            {issues.map((n) => (
              <li key={n.id}>
                <div className="queue-row">
                  <span className={`queue-bar tone-${n.tone}`} aria-hidden="true" />
                  <AlertTriangle size={16} aria-hidden="true" />
                  <span className="queue-text"><strong>{n.title}</strong><small>{n.detail}</small></span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Schedule" action={
        <div className="legend">
          {['Computer Science', 'Electrical Engineering', 'Mechanical Engineering'].map((d) => (
            <span key={d}><i style={{ background: deptOf(d).color }} />{d}</span>
          ))}
        </div>
      }>
        {grid}
      </Panel>
    </div>
  );
}
