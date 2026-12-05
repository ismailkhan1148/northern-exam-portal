import React, { useMemo, useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { Panel, PageIntro, Pill, Empty, groupStudents, findSeat, deptOf, fmtDay, shiftTime } from './ui.jsx';

export default function SeatFinder({ ctx }) {
  const { students, datesheet, rooms, seatingPlan, finderPreset, setFinderPreset, role, selectedHodDept } = ctx;
  const people = useMemo(() => groupStudents(students), [students]);
  const [q, setQ] = useState(finderPreset || '');
  const [selected, setSelected] = useState(finderPreset || '');

  useEffect(() => {
    if (finderPreset) {
      setQ(finderPreset);
      setSelected(finderPreset);
      setFinderPreset('');
    }
  }, [finderPreset, setFinderPreset]);

  const scoped = role === 'HOD' ? people.filter((p) => p.department === selectedHodDept) : people;
  const term = q.trim().toLowerCase();
  const matches = term
    ? scoped.filter((p) => p.rollNo.toLowerCase().includes(term) || p.name.toLowerCase().includes(term)).slice(0, 12)
    : [];
  const person = people.find((p) => p.rollNo === selected);

  const papers = person
    ? datesheet
        .filter((d) => person.courses.includes(d.courseCode))
        .sort((a, b) => a.date.localeCompare(b.date))
    : [];

  const seats = person
    ? person.courses.map((code) => findSeat(seatingPlan, person.rollNo, code)).filter(Boolean)
    : [];
  const seat = seats[0];

  const neighbours = (s) => {
    const row = s.alloc.grid[s.row];
    return {
      left: s.col > 0 ? row[s.col - 1] : null,
      right: s.col < row.length - 1 ? row[s.col + 1] : null
    };
  };

  return (
    <div className="space-y-6">
      <PageIntro title="Seat finder">
        {role === 'HOD' ? `Look up any ${selectedHodDept} candidate by roll number or name.` : 'Look up any candidate by roll number or name to see papers, eligibility and seat.'}
      </PageIntro>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <Panel title="Find a candidate">
          <label className="search-field">
            <Search size={16} aria-hidden="true" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Roll no. or name, e.g. NU-23-CS-004" aria-label="Search candidates" />
          </label>
          <ul className="people">
            {matches.map((p) => (
              <li key={p.rollNo}>
                <button type="button" className={p.rollNo === selected ? 'is-active' : ''} onClick={() => setSelected(p.rollNo)}>
                  <strong>{p.name}</strong>
                  <span className="mono">{p.rollNo}</span>
                </button>
              </li>
            ))}
          </ul>
          {term && matches.length === 0 && <Empty title="No candidate found" hint="Check the roll number format: NU-23-CS-004." />}
          {!term && <p className="hint">Start typing to see matching candidates.</p>}
        </Panel>

        {!person ? (
          <Panel><Empty title="Select a candidate" hint="Their papers and seat will appear here." /></Panel>
        ) : (
          <div className="space-y-6">
            <Panel
              title={person.name}
              subtitle={`${person.rollNo} · ${person.program} · ${person.semester}`}
              action={<Pill tone={person.eligibility === 'Eligible' ? 'green' : 'amber'}>{person.eligibility}</Pill>}
            >
              {person.eligibility !== 'Eligible' && (
                <p className="callout callout-amber">Fee status is {person.feeStatus.toLowerCase()}. This candidate is not seated and will not receive an admit card until dues are cleared.</p>
              )}
              <table className="nx-table">
                <thead><tr><th>Date</th><th>Time</th><th>Paper</th><th>Hall</th></tr></thead>
                <tbody>
                  {papers.map((ex) => {
                    const room = rooms.find((r) => r.id === ex.roomId);
                    return (
                      <tr key={ex.id}>
                        <td className="nowrap">{fmtDay(ex.date)}</td>
                        <td className="nowrap">{shiftTime(ex.shift)}</td>
                        <td><span className="dept-dot" style={{ background: deptOf(ex.department).color }} />{ex.courseCode} · {ex.courseTitle}</td>
                        <td>{room ? room.name : 'Not assigned'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Panel>

            <Panel title="Seat on the active plan" subtitle={`${fmtDay(seatingPlan.date)}, ${shiftTime(seatingPlan.shift)}`}>
              {!seat ? (
                <Empty title="No seat on this plan" hint={person.eligibility !== 'Eligible' ? 'The candidate is on fee hold.' : 'This candidate has no paper in the planned slot.'} />
              ) : (
                <div className="seat-view">
                  <div>
                    <p className="seat-room">{seat.alloc.roomName}</p>
                    <p className="hint">Row {seat.row + 1}, seat {seat.col + 1} · {seat.cell.courseCode}</p>
                    {(() => {
                      const n = neighbours(seat);
                      return (
                        <dl className="neighbours">
                          <div><dt>Left</dt><dd>{n.left ? `${n.left.studentName} (${n.left.courseCode})` : 'Aisle'}</dd></div>
                          <div><dt>Right</dt><dd>{n.right ? `${n.right.studentName} (${n.right.courseCode})` : 'Wall'}</dd></div>
                        </dl>
                      );
                    })()}
                    <p className="hint">Neighbours sit different papers, so nobody is next to a candidate with the same question paper.</p>
                  </div>
                  <div className="mini-room" style={{ gridTemplateColumns: `repeat(${seat.alloc.cols}, 1fr)` }} role="img" aria-label={`Seat map for ${seat.alloc.roomName}`}>
                    {seat.alloc.grid.flatMap((row, r) =>
                      row.map((cell, c) => {
                        const mine = r === seat.row && c === seat.col;
                        return (
                          <span
                            key={`${r}-${c}`}
                            className={mine ? 'is-me' : cell ? '' : 'is-empty'}
                            style={!mine && cell ? { background: deptOf(cell.department).soft } : undefined}
                          />
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </Panel>
          </div>
        )}
      </div>
    </div>
  );
}
