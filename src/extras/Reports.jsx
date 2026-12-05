import React, { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Panel, PageIntro, Pill, downloadCsv, fmtDay, shiftTime } from './ui.jsx';
import { buildRoster } from './Roster.jsx';

export default function Reports({ ctx }) {
  const { datesheet, rooms, teachers, students, seatingPlan, attendanceByExam, resultsByExam, ufmCases, roles, showToast } = ctx;
  const [history, setHistory] = useState([
    { id: 'h1', name: 'Datesheet', at: '20 Nov 2026, 05:50 PM', by: roles.DEPUTY.shortLabel },
    { id: 'h2', name: 'Student eligibility', at: '19 Nov 2026, 11:20 AM', by: roles.ADMIN.shortLabel }
  ]);

  const roomName = (id) => rooms.find((r) => r.id === id)?.name || 'Not assigned';

  const reports = [
    {
      id: 'datesheet', title: 'Datesheet', file: 'datesheet.csv', count: datesheet.length, unit: 'papers',
      desc: 'Every paper with date, shift, programme and hall.',
      rows: () => datesheet.map((d) => ({ Date: d.date, Shift: d.shift, Code: d.courseCode, Paper: d.courseTitle, Department: d.department, Programme: d.program, Semester: d.semester, Hall: roomName(d.roomId) }))
    },
    {
      id: 'eligibility', title: 'Student eligibility', file: 'student-eligibility.csv', count: students.length, unit: 'paper enrollments',
      desc: 'Enrollment with fee status and exam eligibility.',
      rows: () => students.map((s) => ({ Roll: s.rollNo, Name: s.name, Department: s.department, Programme: s.program, Semester: s.semester, Course: s.courseCode, Fee: s.feeStatus, Eligibility: s.eligibility }))
    },
    {
      id: 'seating', title: 'Seating plan', file: 'seating-plan.csv', count: seatingPlan.totalCandidatesToSeat, unit: 'seats',
      desc: `Seat-by-seat allocation for ${seatingPlan.date}.`,
      rows: () => seatingPlan.roomAllocations.flatMap((a) => a.grid.flatMap((row, r) => row.map((cell, c) => cell && { Date: seatingPlan.date, Hall: a.roomName, Row: r + 1, Seat: c + 1, Roll: cell.rollNo, Name: cell.studentName, Course: cell.courseCode }).filter(Boolean)))
    },
    {
      id: 'roster', title: 'Invigilation roster', file: 'invigilation-roster.csv', count: buildRoster(datesheet, teachers, rooms, 0, students).duties.length, unit: 'duties',
      desc: 'Balanced duty allocation across available faculty.',
      rows: () => buildRoster(datesheet, teachers, rooms, 0, students).duties.map((d) => ({ Date: d.date, Shift: d.shift, Paper: d.courseCode, Hall: d.roomName, Invigilator: d.teacherName, Department: d.teacherDept }))
    },
    {
      id: 'attendance', title: 'Attendance summary', file: 'attendance-summary.csv', count: datesheet.length, unit: 'papers',
      desc: 'Present and absent counts for each paper.',
      rows: () => datesheet.map((d) => { const v = Object.values(attendanceByExam[d.id] || {}); const p = v.filter((x) => x === 'Present').length; return { Date: d.date, Paper: d.courseCode, Title: d.courseTitle, Present: p, Absent: v.length - p, 'Attendance %': v.length ? Math.round((p / v.length) * 100) : 0 }; })
    },
    {
      id: 'results', title: 'Result gazette', file: 'result-gazette.csv', count: Object.values(resultsByExam).filter((r) => r.published).length, unit: 'published papers',
      desc: 'Marks for papers whose results are published.',
      rows: () => datesheet.filter((d) => resultsByExam[d.id]?.published).flatMap((d) => Object.entries(resultsByExam[d.id].entries).map(([roll, v]) => ({ Paper: d.courseCode, Roll: roll, Name: students.find((s) => s.rollNo === roll && s.courseCode === d.courseCode)?.name || '', Marks: v.marks === '' ? 'Withheld' : v.marks, Outcome: v.marks === 'AB' ? 'Absent' : v.marks === '' ? 'Withheld' : v.marks >= 50 ? 'Pass' : 'Fail' })))
    },
    {
      id: 'ufm', title: 'UFM register', file: 'ufm-register.csv', count: ufmCases.length, unit: 'cases',
      desc: 'Unfair-means cases with status and paper decision.',
      rows: () => ufmCases.map((u) => ({ Case: u.id, Student: u.studentName, Roll: u.regNo, Paper: u.courseCode, 'Reported by': u.reportedByDept, Status: u.status, Decision: u.paperDecision, 'Handled by': u.handledBy === 'DEPUTY' ? 'Deputy Controller' : u.handledBy === 'CONTROLLER' ? 'Controller' : '', 'Evidence photos': (u.evidence || []).length, 'Deputy remarks': u.deputyRemarks || '', 'Controller remarks': u.controllerRemarks || '' }))
    },
    {
      id: 'faculty', title: 'Faculty register', file: 'faculty-register.csv', count: teachers.length, unit: 'faculty members',
      desc: 'Every faculty member with designation and invigilation status.',
      rows: () => teachers.map((t) => ({ 'Employee ID': t.empId, Name: t.name, Designation: t.designation, Department: t.department, Email: t.email, 'Invigilation status': t.invigilationStatus, Note: t.invigilationNote || '' }))
    },
    {
      id: 'halls', title: 'Hall register', file: 'halls.csv', count: rooms.length, unit: 'halls',
      desc: 'Capacity and usability of every examination hall.',
      rows: () => rooms.map((r) => ({ Hall: r.name, Block: r.block, Rows: r.rows, Columns: r.cols, Capacity: r.capacity, Status: r.isAvailable ? 'Available' : 'Not usable', Reason: r.unavailableReason }))
    }
  ];

  const run = (rep) => {
    const rows = rep.rows();
    if (!rows.length) { showToast(`${rep.title} has no rows to export yet.`, 'warning'); return; }
    downloadCsv(rep.file, rows);
    setHistory((h) => [{ id: `h-${Date.now()}`, name: rep.title, at: new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }), by: roles[ctx.role].shortLabel }, ...h].slice(0, 8));
    showToast(`${rep.title} exported as ${rep.file}.`, 'success');
  };

  return (
    <div className="space-y-6">
      <PageIntro title="Reports and exports">Download any register as a CSV that opens in Excel, or print the datesheet for the notice board.</PageIntro>

      <div className="report-grid">
        {reports.map((rep) => (
          <article key={rep.id} className="report">
            <div>
              <h3>{rep.title}</h3>
              <p>{rep.desc}</p>
              <span className="report-count">{rep.count} {rep.unit}</span>
            </div>
            <div className="report-actions">
              <button type="button" className="btn btn-ghost" onClick={() => run(rep)}><Download size={15} /> Download CSV</button>
              {rep.id === 'datesheet' && (
                <button type="button" className="btn btn-ghost" onClick={() => window.print()}><Printer size={15} /> Print</button>
              )}
            </div>
          </article>
        ))}
      </div>

      <Panel title="Recent exports" flush>
        <table className="nx-table">
          <thead><tr><th>Report</th><th>Exported by</th><th>When</th></tr></thead>
          <tbody>{history.map((h) => <tr key={h.id}><td>{h.name}</td><td>{h.by}</td><td className="muted">{h.at}</td></tr>)}</tbody>
        </table>
      </Panel>

      <div className="print-only">
        <h2 style={{ fontFamily: 'Newsreader, serif', marginBottom: 8 }}>Northern University · Datesheet</h2>
        <table className="print-table">
          <thead><tr><th>Date</th><th>Time</th><th>Paper</th><th>Programme</th><th>Hall</th></tr></thead>
          <tbody>
            {[...datesheet].sort((a, b) => a.date.localeCompare(b.date)).map((d) => (
              <tr key={d.id}><td>{fmtDay(d.date)}</td><td>{shiftTime(d.shift)}</td><td>{d.courseCode} {d.courseTitle}</td><td>{d.program} {d.semester}</td><td>{roomName(d.roomId)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
