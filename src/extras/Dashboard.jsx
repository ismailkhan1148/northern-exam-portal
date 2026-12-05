import React, { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Panel, Pill, Empty, Meter, AnimatedNumber, deptOf, fmtDay, fmtLong, shiftTime, shiftName, shiftOrder } from './ui.jsx';
import ExamCalendar from './ExamCalendar.jsx';
import ExamProgress from './ExamProgress.jsx';

const roleLabel = { ADMIN: 'Admin', CONTROLLER: 'Controller', DEPUTY: 'Deputy', HOD: 'HOD' };

export default function Dashboard({ ctx }) {
  const {
    role,
    examConfig,
    rooms,
    teachers,
    students,
    datesheet: fullDatesheet,
    deptReviews,
    departments,
    datesheetPublished,
    seatingPlan,
    attendanceByExam,
    resultsByExam,
    ufmCases,
    activityLog,
    notifications,
    selectedHodDept,
    setActiveTab,
    switchRole
  } = ctx;

  const scopeDept = role === 'HOD' ? selectedHodDept : null;
  const datesheet = useMemo(
    () => (scopeDept ? fullDatesheet.filter((d) => d.department === scopeDept) : fullDatesheet),
    [fullDatesheet, scopeDept]
  );

  const dates = useMemo(() => [...new Set(datesheet.map((d) => d.date))].sort(), [datesheet]);
  const [day, setDay] = useState(dates[0]);
  const activeDay = dates.includes(day) ? day : dates[0];
  const dayExams = datesheet
    .filter((d) => d.date === activeDay)
    .sort((a, b) => shiftOrder(a.shift) - shiftOrder(b.shift) || a.courseCode.localeCompare(b.courseCode));

  const rosterFor = (code) => students.filter((s) => s.courseCode === code);
  const eligibleFor = (code) => rosterFor(code).filter((s) => s.eligibility === 'Eligible').length;

  const seatingState = (ex) => {
    if (resultsByExam[ex.id]?.published) return { label: 'Result published', tone: 'green' };
    const covered = seatingPlan.date === ex.date && seatingPlan.shift === ex.shift;
    if (!covered) return { label: 'Seating pending', tone: 'slate' };
    if (seatingPlan.published) return { label: 'Seating published', tone: 'green' };
    return { label: 'Seating drafted', tone: 'amber' };
  };

  // Totals for the readiness strip
  const totalCandidates = new Set(students.map((s) => s.rollNo)).size;
  const heldRolls = new Set(students.filter((s) => s.eligibility !== 'Eligible').map((s) => s.rollNo));
  const eligibleCandidates = totalCandidates - heldRolls.size;
  const hallsReady = rooms.filter((r) => r.isAvailable).length;
  const invigAvail = teachers.filter((t) => t.invigilationStatus === 'Available for Invigilation').length;

  const stats = [
    { label: 'Papers scheduled', value: datesheet.length, note: `${dates.length} exam days` },
    { label: 'Eligible students', value: eligibleCandidates, note: `${heldRolls.size} on fee hold` },
    { label: 'Halls ready', value: `${hallsReady}/${rooms.length}`, note: `${rooms.length - hallsReady} not usable` },
    { label: 'Invigilators free', value: `${invigAvail}/${teachers.length}`, note: `${teachers.length - invigAvail} unavailable` },
    { label: 'Needs attention', value: notifications.length, note: notifications.length ? 'See the queue below' : 'All clear' }
  ];

  const deptRows = departments
    .filter((d) => !scopeDept || d === scopeDept)
    .map((d) => {
      const exams = fullDatesheet.filter((x) => x.department === d);
      const candidates = exams.reduce((n, x) => n + eligibleFor(x.courseCode), 0);
      const cases = ufmCases.filter((u) => u.reportedByDept === d || u.studentDept === d).length;
      return { dept: d, papers: exams.length, candidates, review: deptReviews[d]?.status || 'Not Dispatched', cases };
    });

  const reviewTone = (s) => (s === 'Approved' ? 'green' : s === 'Rejected' ? 'rose' : s === 'Not Dispatched' ? 'slate' : 'amber');

  const recent = activityLog.slice(0, 7);

  return (
    <div className="space-y-6">
      <ExamProgress ctx={ctx} />

      <div className="stat-strip" role="list">
        {stats.map((s) => (
          <div className="stat-cell" role="listitem" key={s.label}>
            <span className="stat-label">{s.label}</span>
            <strong className="stat-value"><AnimatedNumber value={s.value} /></strong>
            <span className="stat-note">{s.note}</span>
          </div>
        ))}
      </div>

      {/* The memorable element: the paper board */}
      <section className="board" aria-label="Paper board">
        <header className="board-head">
          <div>
            <h3>Paper board</h3>
            <p>
              {examConfig.configured ? `${examConfig.examType}, ${examConfig.session}` : 'No examination term set yet'}
              {scopeDept ? ` · ${scopeDept}` : ''}
            </p>
          </div>
          <div className="board-days" role="tablist" aria-label="Exam day">
            {dates.map((d) => (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={d === activeDay}
                className={d === activeDay ? 'is-active' : ''}
                onClick={() => setDay(d)}
              >
                {fmtDay(d)}
              </button>
            ))}
          </div>
        </header>

        <div className="board-scroll">
          <table className="board-table">
            <caption className="sr-only">Papers on {activeDay ? fmtLong(activeDay) : ''}</caption>
            <thead className={datesheet.length === 0 ? 'sr-only' : ''}>
              <tr>
                <th>Time</th>
                <th>Paper</th>
                <th>Hall</th>
                <th className="num">Candidates</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {dayExams.length === 0 && (
                <tr>
                  <td colSpan={5} className="board-empty">
                    {datesheet.length === 0
                      ? 'No datesheet yet. Papers appear here as soon as the Deputy Controller generates it.'
                      : 'No papers are scheduled for this day.'}
                  </td>
                </tr>
              )}
              {dayExams.map((ex) => {
                const room = rooms.find((r) => r.id === ex.roomId);
                const st = seatingState(ex);
                const d = deptOf(ex.department);
                return (
                  <tr key={ex.id}>
                    <td className="board-time">
                      <b>{shiftTime(ex.shift)}</b>
                      <small>{shiftName(ex.shift)}</small>
                    </td>
                    <td>
                      <span className="board-code" style={{ borderColor: d.color }}>{ex.courseCode}</span>
                      <span className="board-title">{ex.courseTitle}</span>
                      <small className="board-sub">{ex.program} · {ex.semester}</small>
                    </td>
                    <td>
                      {room ? room.name : 'Not assigned'}
                      {room && !room.isAvailable && <small className="board-warn">Not usable</small>}
                    </td>
                    <td className="num board-mono">
                      {eligibleFor(ex.courseCode)}
                      <small>of {rosterFor(ex.courseCode).length}</small>
                    </td>
                    <td>
                      <span className={`board-status tone-${st.tone}`}>{st.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6">
        <Panel title="Needs your attention" subtitle={notifications.length ? `${notifications.length} open item${notifications.length > 1 ? 's' : ''}` : undefined} flush>
          {notifications.length === 0 ? (
            <Empty title="Nothing is waiting on you" hint="New approvals and alerts will appear here." />
          ) : (
            <ul className="queue">
              {notifications.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => setActiveTab(n.tab)}>
                    <span className={`queue-bar tone-${n.tone}`} aria-hidden="true" />
                    <span className="queue-text">
                      <strong>{n.title}</strong>
                      <small>{n.detail}</small>
                    </span>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {datesheet.length > 0 && (
      <Panel title="Opening exam days" subtitle={`First ${Math.min(7, dates.length)} of ${dates.length} exam days, by department`} action={ctx.hasCalendar ? <button type="button" className="link-btn" onClick={() => setActiveTab('calendar')}>Open full calendar</button> : null}>
        <ExamCalendar datesheet={datesheet.filter((d) => dates.slice(0, 7).includes(d.date))} rooms={rooms} students={students} compact />
      </Panel>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel title="Departments" flush>
          <div className="table-wrap">
            <table className="nx-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th className="num">Papers</th>
                  <th className="num">Candidates</th>
                  <th>Datesheet review</th>
                  <th className="num">UFM cases</th>
                </tr>
              </thead>
              <tbody>
                {deptRows.map((r) => (
                  <tr key={r.dept}>
                    <td>
                      <span className="dept-dot" style={{ background: deptOf(r.dept).color }} />
                      {r.dept}
                    </td>
                    <td className="num">{r.papers}</td>
                    <td className="num">{r.candidates}</td>
                    <td><Pill tone={reviewTone(r.review)}>{r.review}</Pill></td>
                    <td className="num">{r.cases}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {role === 'ADMIN' && (
            <div className="health">
              <div>
                <span>Hall availability</span>
                <Meter value={hallsReady} max={rooms.length} tone="green" />
              </div>
              <div>
                <span>Students cleared for exams</span>
                <Meter value={eligibleCandidates} max={totalCandidates} tone="blue" />
              </div>
            </div>
          )}
        </Panel>

        <Panel title="Recent activity" flush>
          <ul className="feed">
            {recent.map((a) => (
              <li key={a.id}>
                <span className={`feed-dot tone-${a.type === 'success' ? 'green' : a.type === 'warning' ? 'amber' : 'slate'}`} aria-hidden="true" />
                <div>
                  <p>{a.message}</p>
                  <small>{roleLabel[a.role] || a.role} · {a.at}</small>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
