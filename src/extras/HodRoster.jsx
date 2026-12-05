import React, { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { AnimatedNumber, Panel, PageIntro, Empty, deptOf, downloadCsv, fmtLong, shiftName } from './ui.jsx';

/**
 * What the HOD sees: the invigilation duty roster the Deputy Controller sent
 * for this department's own teachers.
 */
export default function HodRoster({ ctx }) {
  const { selectedHodDept: dept, rosterDispatches = {}, setRosterDispatches, showToast } = ctx;
  const dispatch = rosterDispatches[dept];
  const [teacherFilter, setTeacherFilter] = useState('ALL');

  // Opening the page marks the roster as read (clears the red dot and the notification).
  useEffect(() => {
    if (dispatch && !dispatch.seen && typeof setRosterDispatches === 'function') {
      setRosterDispatches((prev) => (prev[dept] ? { ...prev, [dept]: { ...prev[dept], seen: true } } : prev));
    }
  }, [dept, dispatch, setRosterDispatches]);

  const duties = dispatch ? dispatch.duties : [];
  const teachersOnDuty = useMemo(() => {
    const map = new Map();
    duties.forEach((d) => map.set(d.teacherId, d.teacherName));
    return [...map.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [duties]);
  const days = useMemo(() => new Set(duties.map((d) => d.date)).size, [duties]);
  const shown = duties.filter((d) => teacherFilter === 'ALL' || d.teacherId === teacherFilter);

  const exportCsv = () => {
    const ok = downloadCsv(`${dept.replace(/\s+/g, '-').toLowerCase()}-duty-roster.csv`, shown.map((d) => ({
      Teacher: d.teacherName, Date: d.date, Shift: shiftName(d.shift), Paper: d.courseCode, 'Paper department': d.department, Hall: d.roomName
    })));
    showToast(ok ? 'Duty roster downloaded.' : 'Nothing to download.', ok ? 'success' : 'info');
  };

  if (!dispatch) {
    return (
      <div className="space-y-6">
        <PageIntro title="Invigilation duty roster">
          The Deputy Controller sends you the duty roster of your department's teachers here.
        </PageIntro>
        <Panel>
          <Empty title="No roster received yet" hint={`The Deputy Controller has not sent the ${dept} duty roster. It appears here as soon as he sends it.`} />
        </Panel>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageIntro
        title={`${dept}: invigilation duty roster`}
        action={<button type="button" className="btn btn-ghost" onClick={exportCsv}><Download size={15} /> Download CSV</button>}
      >
        Sent by the Deputy Controller on {dispatch.sentAt}. These are the invigilation duties of your department's teachers.
      </PageIntro>

      <div className="stat-strip" role="list">
        <div className="stat-cell" role="listitem"><span className="stat-label">Duties</span><strong className="stat-value"><AnimatedNumber value={duties.length} /></strong><span className="stat-note">in total</span></div>
        <div className="stat-cell" role="listitem"><span className="stat-label">Teachers on duty</span><strong className="stat-value"><AnimatedNumber value={teachersOnDuty.length} /></strong><span className="stat-note">from {dept}</span></div>
        <div className="stat-cell" role="listitem"><span className="stat-label">Exam days</span><strong className="stat-value"><AnimatedNumber value={days} /></strong><span className="stat-note">with your teachers on duty</span></div>
      </div>

      <Panel title="Duties" subtitle={`${shown.length} of ${duties.length} shown`} flush>
        <div className="toolbar">
          <select value={teacherFilter} onChange={(e) => setTeacherFilter(e.target.value)} aria-label="Filter by teacher">
            <option value="ALL">All teachers</option>
            {teachersOnDuty.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="table-wrap tall">
          <table className="nx-table">
            <thead>
              <tr><th>Teacher</th><th>Date</th><th>Shift</th><th>Paper</th><th>Hall</th></tr>
            </thead>
            <tbody>
              {shown.map((d) => (
                <tr key={`${d.examId}-${d.teacherId}`}>
                  <td><strong>{d.teacherName}</strong></td>
                  <td>{fmtLong(d.date)}</td>
                  <td>{shiftName(d.shift)}</td>
                  <td><span className="duty" style={{ borderLeftColor: deptOf(d.department).color }}>{d.courseCode}</span></td>
                  <td>{d.roomName}</td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr><td colSpan={5} className="muted">{duties.length === 0 ? `No ${dept} teacher has a duty in this roster.` : 'No duties match this filter.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
