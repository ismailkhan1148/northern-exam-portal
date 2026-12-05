import React, { useMemo, useState } from 'react';
import { RefreshCw, Send } from 'lucide-react';
import { AnimatedNumber, Panel, PageIntro, Pill, Meter, deptOf, fmtDay, shiftName, shiftOrder } from './ui.jsx';

const RANK = ['Rector', 'Pro Rector', 'Dean', 'Associate Dean', 'Head of Department', 'Professor', 'Associate Professor', 'Assistant Professor', 'Senior Lecturer', 'Lecturer', 'Junior Lecturer', 'Visiting Faculty', 'Lab Engineer', 'Teaching Assistant'];
const rankOf = (d) => { const i = RANK.indexOf(d); return i === -1 ? 99 : i; };
const PER_INVIGILATOR = 30; // candidates one invigilator can supervise

/**
 * Fair duty allocation.
 * - one invigilator for every 30 eligible candidates (at least one per paper)
 * - at most one duty per teacher per day
 * - least-loaded teacher first, preferring another department and junior designations
 */
export function buildRoster(datesheet, teachers, rooms, seed = 0, students = null) {
  const pool = teachers.filter((t) => t.invigilationStatus === 'Available for Invigilation');
  const load = Object.fromEntries(teachers.map((t) => [t.id, 0]));
  const busy = {};
  const exams = [...datesheet].sort((a, b) => a.date.localeCompare(b.date) || shiftOrder(a.shift) - shiftOrder(b.shift));
  const duties = [];
  let required = 0;
  exams.forEach((ex, i) => {
    const eligible = students ? students.filter((s) => s.courseCode === ex.courseCode && s.eligibility === 'Eligible').length : 0;
    const needed = students ? Math.max(1, Math.ceil(eligible / PER_INVIGILATOR)) : 1;
    required += needed;
    busy[ex.date] = busy[ex.date] || new Set();
    const room = rooms.find((r) => r.id === ex.roomId);
    for (let n = 0; n < needed; n++) {
      const candidates = pool
        .filter((t) => !busy[ex.date].has(t.id))
        .sort((a, b) => {
          const crossA = a.department === ex.department ? 1 : 0;
          const crossB = b.department === ex.department ? 1 : 0;
          const tie = (t) => (t.id.charCodeAt(t.id.length - 1) + t.id.charCodeAt(t.id.length - 2) + seed + i + n) % 7;
          return load[a.id] - load[b.id] || crossA - crossB || rankOf(b.designation) - rankOf(a.designation) || tie(a) - tie(b);
        });
      const chosen = candidates[0];
      if (!chosen) break;
      busy[ex.date].add(chosen.id);
      load[chosen.id] += 1;
      duties.push({ examId: ex.id, date: ex.date, shift: ex.shift, courseCode: ex.courseCode, department: ex.department, roomName: room ? room.name : 'Hall TBA', teacherId: chosen.id, teacherName: chosen.name, teacherDept: chosen.department });
    }
  });
  return { duties, load, required };
}

export default function Roster({ ctx }) {
  const { teachers, datesheet, rooms, students, showToast, departments = [], hodNames = {}, rosterDispatches = {}, setRosterDispatches } = ctx;
  const [seed, setSeed] = useState(0);
  const [published, setPublished] = useState(false);
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('ALL');
  const [desig, setDesig] = useState('ALL');
  const [onlyRostered, setOnlyRostered] = useState(false);

  const { duties, load, required } = useMemo(() => buildRoster(datesheet, teachers, rooms, seed, students), [datesheet, teachers, rooms, seed, students]);
  const days = useMemo(() => [...new Set(datesheet.map((d) => d.date))].sort(), [datesheet]);

  const active = teachers.filter((t) => t.invigilationStatus === 'Available for Invigilation');
  const activeCounts = active.map((t) => load[t.id] || 0);
  const max = Math.max(1, ...teachers.map((t) => load[t.id] || 0));
  const spread = activeCounts.length ? Math.max(...activeCounts) - Math.min(...activeCounts) : 0;
  const unfilled = required - duties.length;
  const used = active.filter((t) => (load[t.id] || 0) > 0).length;

  // Duty roster for one department = the duties of that department's own teachers.
  const dutiesOfDept = (d) => duties
    .filter((x) => x.teacherDept === d)
    .sort((a, b) => a.date.localeCompare(b.date) || shiftOrder(a.shift) - shiftOrder(b.shift) || a.teacherName.localeCompare(b.teacherName));
  const signatureOf = (list) => list.map((x) => `${x.teacherId}:${x.examId}`).sort().join('|');
  const canSend = ctx.role === 'DEPUTY' && typeof setRosterDispatches === 'function';

  const stamp = () => {
    const now = new Date();
    return `${now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}, ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
  };
  const sendToHods = (depts) => {
    const sentAt = stamp();
    const batch = {};
    depts.forEach((d) => { batch[d] = { sentAt, seen: false, duties: dutiesOfDept(d) }; });
    setRosterDispatches((prev) => ({ ...prev, ...batch }));
    showToast(depts.length === 1 ? `${depts[0]} duty roster sent to the HOD.` : `Duty rosters sent to the HODs of ${depts.length} departments.`, 'success');
  };
  const deptRows = departments.map((d) => {
    const list = dutiesOfDept(d);
    const sent = rosterDispatches[d];
    const outdated = Boolean(sent) && signatureOf(sent.duties) !== signatureOf(list);
    return { dept: d, list, teachers: new Set(list.map((x) => x.teacherId)).size, sent, outdated };
  });
  const pendingSend = deptRows.filter((r) => r.list.length > 0 && (!r.sent || r.outdated)).map((r) => r.dept);

  const rows = teachers
    .filter((t) => (dept === 'ALL' || t.department === dept) && (desig === 'ALL' || t.designation === desig) && (!onlyRostered || (load[t.id] || 0) > 0)
      && (!q.trim() || t.name.toLowerCase().includes(q.trim().toLowerCase()) || t.empId.toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => Number(a.invigilationStatus !== 'Available for Invigilation') - Number(b.invigilationStatus !== 'Available for Invigilation') || rankOf(a.designation) - rankOf(b.designation) || a.name.localeCompare(b.name));

  return (
    <div className="space-y-6">
      <PageIntro
        title="Invigilation roster"
        action={
          <div className="flex gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => { setSeed((s) => s + 1); setPublished(false); showToast('Roster regenerated with a fresh rotation.', 'info'); }}>
              <RefreshCw size={15} /> Regenerate
            </button>
            <button type="button" className="btn btn-primary" disabled={published || unfilled > 0} onClick={() => { setPublished(true); showToast('Duty roster sent to all invigilators.', 'success'); }}>
              {published ? 'Roster sent' : 'Send to invigilators'}
            </button>
          </div>
        }
      >
        One invigilator for every {PER_INVIGILATOR} candidates, at most one duty per teacher per day. Senior management and teachers marked unavailable are never rostered.
      </PageIntro>

      <div className="stat-strip" role="list">
        <div className="stat-cell" role="listitem"><span className="stat-label">Duties allotted</span><strong className="stat-value"><AnimatedNumber value={duties.length} /></strong><span className="stat-note">of {required} needed</span></div>
        <div className="stat-cell" role="listitem"><span className="stat-label">Available faculty</span><strong className="stat-value"><AnimatedNumber value={active.length} /></strong><span className="stat-note">{teachers.length - active.length} unavailable or exempt</span></div>
        <div className="stat-cell" role="listitem"><span className="stat-label">Faculty rostered</span><strong className="stat-value"><AnimatedNumber value={used} /></strong><span className="stat-note">of {active.length} available</span></div>
        <div className="stat-cell" role="listitem"><span className="stat-label">Load spread</span><strong className="stat-value"><AnimatedNumber value={spread} /></strong><span className="stat-note">{spread <= 1 ? 'Evenly balanced' : 'Between busiest and lightest'}</span></div>
        <div className="stat-cell" role="listitem"><span className="stat-label">Duties unfilled</span><strong className="stat-value"><AnimatedNumber value={unfilled} /></strong><span className="stat-note">{unfilled ? 'Not enough free staff' : 'Fully covered'}</span></div>
      </div>

      {canSend && (
        <Panel
          title="Send duty roster to HODs"
          subtitle="Each HOD gets the invigilation duties of his own department's teachers, so he knows their schedule."
          action={
            <button type="button" className="btn btn-primary" disabled={pendingSend.length === 0} onClick={() => sendToHods(pendingSend)}>
              <Send size={15} /> {pendingSend.length === 0 ? 'All HODs up to date' : `Send to all HODs (${pendingSend.length})`}
            </button>
          }
          flush
        >
          <div className="table-wrap">
            <table className="nx-table">
              <thead>
                <tr><th>Department</th><th>HOD</th><th>Teachers on duty</th><th>Duties</th><th>Status</th><th /></tr>
              </thead>
              <tbody>
                {deptRows.map((r) => (
                  <tr key={r.dept}>
                    <td><strong>{r.dept}</strong></td>
                    <td>{hodNames[r.dept] || 'HOD'}</td>
                    <td>{r.teachers}</td>
                    <td>{r.list.length}</td>
                    <td>
                      {!r.sent && <Pill tone="slate">Not sent</Pill>}
                      {r.sent && !r.outdated && <Pill tone="green">Sent {r.sent.sentAt}</Pill>}
                      {r.sent && r.outdated && <Pill tone="amber">Roster changed, send again</Pill>}
                    </td>
                    <td>
                      <button type="button" className="btn btn-ghost" disabled={r.list.length === 0 || (r.sent && !r.outdated)} onClick={() => sendToHods([r.dept])}>
                        <Send size={14} /> {r.sent && r.outdated ? 'Resend' : 'Send to HOD'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel title="Duty matrix" subtitle={`${rows.length} of ${teachers.length} faculty shown`} flush>
        <div className="toolbar">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or employee ID" aria-label="Search faculty" />
          <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Filter by department">
            <option value="ALL">All departments</option>
            {[...new Set(teachers.map((t) => t.department))].map((d) => <option key={d}>{d}</option>)}
          </select>
          <select value={desig} onChange={(e) => setDesig(e.target.value)} aria-label="Filter by designation">
            <option value="ALL">All designations</option>
            {RANK.filter((r) => teachers.some((t) => t.designation === r)).map((d) => <option key={d}>{d}</option>)}
          </select>
          <label className="check"><input type="checkbox" checked={onlyRostered} onChange={(e) => setOnlyRostered(e.target.checked)} /><span>Only rostered</span></label>
        </div>
        <div className="table-wrap tall">
          <table className="nx-table matrix">
            <thead>
              <tr>
                <th>Teacher</th>
                {days.map((d) => <th key={d}>{fmtDay(d)}</th>)}
                <th>Load</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => {
                const unavailable = t.invigilationStatus !== 'Available for Invigilation';
                return (
                  <tr key={t.id} className={unavailable ? 'is-muted' : ''}>
                    <td>
                      <strong>{t.name}</strong>
                      <small className="block muted">{t.designation} · {t.department}</small>
                    </td>
                    {days.map((d) => {
                      const mine = duties.filter((x) => x.teacherId === t.id && x.date === d);
                      return (
                        <td key={d}>
                          {mine.map((x) => (
                            <span key={x.examId} className="duty" style={{ borderLeftColor: deptOf(x.department).color }} title={`${x.roomName}, ${shiftName(x.shift)}`}>
                              {x.courseCode}
                            </span>
                          ))}
                        </td>
                      );
                    })}
                    <td className="load-cell">
                      {unavailable ? (
                        <><Pill tone="slate">Unavailable</Pill>{t.invigilationNote && <small className="block muted">{t.invigilationNote}</small>}</>
                      ) : (<><Meter value={load[t.id] || 0} max={max} tone="blue" /><span>{load[t.id] || 0}</span></>)}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={days.length + 2} className="muted">No faculty match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
