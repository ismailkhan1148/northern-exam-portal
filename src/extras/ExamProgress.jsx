import React from 'react';
import { Check } from 'lucide-react';
import { Pill, Meter, AnimatedNumber, fmtDay, shiftName } from './ui.jsx';

const CASE_CLOSED = ['Resolved by Deputy Controller', 'Paper Cancelled', 'Cancellation Rejected (Paper Valid)'];

/**
 * Where the examination term stands, for every portal.
 * Everything is derived from the app state; it only reports status, it never tells anyone what to do.
 */
export function buildProgress(ctx) {
  const {
    examConfig, datesheet, departments, deptReviews, datesheetRequestedForController, datesheetPublished,
    seatingPlan, attendanceByExam, resultsByExam, ufmCases = [], rosterDispatches = {}
  } = ctx;

  const papers = datesheet.length;
  const examDays = new Set(datesheet.map((d) => d.date)).size;
  const deptTotal = departments.length;
  const statusOf = (d) => deptReviews[d]?.status || 'Not Dispatched';
  const approved = departments.filter((d) => statusOf(d) === 'Approved').length;
  const rejected = departments.filter((d) => statusOf(d) === 'Rejected').length;
  const dispatched = departments.filter((d) => statusOf(d) !== 'Not Dispatched').length;
  const withAttendance = datesheet.filter((d) => Object.keys(attendanceByExam[d.id] || {}).length > 0).length;
  const resultsOut = datesheet.filter((d) => resultsByExam[d.id]?.published).length;
  const rostersSent = departments.filter((d) => rosterDispatches[d]).length;
  const casesClosed = ufmCases.filter((u) => CASE_CLOSED.includes(u.status)).length;

  const ratio = (n, t) => (t > 0 ? Math.min(1, n / t) : 0);
  const stateOf = (r) => (r >= 1 ? 'done' : r > 0 ? 'active' : 'pending');

  const seatingRatio = seatingPlan.published ? 1 : seatingPlan.roomAllocations.length > 0 ? 0.5 : 0;
  const publicationRatio = datesheetPublished ? 1 : datesheetRequestedForController ? 0.5 : 0;

  const stages = [
    {
      id: 'term', owner: 'Controller', title: 'Examination term',
      ratio: examConfig.configured ? 1 : 0,
      detail: examConfig.configured ? `${examConfig.examType}, ${examConfig.session}` : 'No term set yet'
    },
    {
      id: 'datesheet', owner: 'Deputy Controller', title: 'Datesheet prepared',
      ratio: papers > 0 ? 1 : 0,
      detail: papers > 0 ? `${papers} papers on ${examDays} exam days` : 'Not generated yet'
    },
    {
      id: 'review', owner: 'HODs', title: 'Department review',
      ratio: ratio(approved, deptTotal),
      detail: dispatched === 0 ? 'Not sent to the HODs yet' : `${approved} of ${deptTotal} departments approved${rejected ? `, ${rejected} rejected` : ''}`,
      forceActive: dispatched > 0 && approved < deptTotal
    },
    {
      id: 'publish', owner: 'Controller', title: 'Datesheet published',
      ratio: publicationRatio,
      detail: datesheetPublished ? 'Final datesheet is published' : datesheetRequestedForController ? 'Awaiting the Controller' : 'Not submitted yet'
    },
    {
      id: 'seating', owner: 'Deputy Controller', title: 'Seating plan',
      ratio: seatingRatio,
      detail: seatingPlan.published ? `Published for ${fmtDay(seatingPlan.date)}, ${shiftName(seatingPlan.shift)}` : seatingPlan.roomAllocations.length > 0 ? 'Drafted, not published yet' : 'No plan yet'
    },
    {
      id: 'attendance', owner: 'Deputy Controller', title: 'Exams conducted',
      ratio: ratio(withAttendance, papers),
      detail: papers === 0 ? 'No papers scheduled' : withAttendance === 0 ? 'No attendance recorded yet' : `${withAttendance} of ${papers} papers have attendance`
    },
    {
      id: 'results', owner: 'Controller', title: 'Results',
      ratio: ratio(resultsOut, papers),
      detail: papers === 0 ? 'No papers scheduled' : resultsOut === 0 ? 'No results published yet' : `${resultsOut} of ${papers} papers published`
    }
  ].map((s, i) => ({ ...s, n: i + 1, state: s.forceActive ? 'active' : stateOf(s.ratio) }));

  const overall = Math.round((stages.reduce((sum, s) => sum + s.ratio, 0) / stages.length) * 100);
  const label = overall >= 100 ? 'Completed' : !examConfig.configured ? 'Not started' : 'In progress';

  const bars = [
    { id: 'approvals', label: 'Departments that approved the datesheet', value: approved, max: deptTotal, tone: 'green' },
    { id: 'rosters', label: 'Duty rosters sent to HODs', value: rostersSent, max: deptTotal, tone: 'blue' },
    { id: 'attendance', label: 'Papers with attendance recorded', value: withAttendance, max: papers, tone: 'blue' },
    { id: 'results', label: 'Papers with results published', value: resultsOut, max: papers, tone: 'green' }
  ];
  // Cheating cases are only visible to the offices that handle them.
  if (ctx.role === 'CONTROLLER' || ctx.role === 'DEPUTY') {
    bars.push({ id: 'cases', label: 'Cheating cases closed', value: casesClosed, max: ufmCases.length, tone: 'amber', empty: 'No cases reported' });
  }

  return { stages, overall, label, papers, examDays, bars };
}

const STATE_PILL = { done: ['green', 'Completed'], active: ['amber', 'In progress'], pending: ['slate', 'Not started'] };

export default function ExamProgress({ ctx }) {
  const { examConfig } = ctx;
  const { stages, overall, label, papers, examDays, bars } = buildProgress(ctx);
  const fmtShort = (iso) => fmtDay(iso);
  const windowText = examConfig.configured ? `${fmtShort(examConfig.startDate)} to ${fmtShort(examConfig.endDate)}` : 'Exam window not set';
  const done = stages.filter((s) => s.state === 'done').length;

  return (
    <section className="xp" aria-label="Examination progress">
      <header className="xp-head">
        <div className="xp-title">
          <span className="xp-kicker">Examination progress</span>
          <h3>{examConfig.configured ? `${examConfig.examType}, ${examConfig.session}` : 'No examination term set yet'}</h3>
          <p>
            {windowText}
            {papers > 0 ? ` · ${papers} papers · ${examDays} exam days` : ''}
            {` · ${done} of ${stages.length} stages completed`}
          </p>
        </div>
        <div className={`xp-total is-${label === 'Completed' ? 'done' : label === 'Not started' ? 'idle' : 'live'}`}>
          <div className="xp-total-top">
            <strong><AnimatedNumber value={overall} />%</strong>
            <span>{label}</span>
          </div>
          <div className="xp-total-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={overall} aria-label="Overall examination progress">
            <span style={{ width: `${overall}%` }} />
          </div>
        </div>
      </header>

      <ol className="xp-track" aria-label="Examination stages">
        {stages.map((s, i) => {
          const [tone, text] = STATE_PILL[s.state];
          return (
            <li key={s.id} className={`xp-stage is-${s.state}`} style={{ '--i': i }}>
              <div className="xp-stage-top">
                <span className="xp-dot" aria-hidden="true">{s.state === 'done' ? <Check size={13} strokeWidth={3} /> : s.n}</span>
                <Pill tone={tone}>{text}</Pill>
              </div>
              <strong>{s.title}</strong>
              <span className="xp-detail">{s.detail}</span>
              <em className="xp-owner">{s.owner}</em>
            </li>
          );
        })}
      </ol>

      <div className="xp-bars">
        {bars.map((b) => (
          <div className="xp-bar" key={b.id}>
            <div className="xp-bar-top">
              <span>{b.label}</span>
              <strong>{b.max > 0 ? `${b.value} of ${b.max}` : b.empty || 'Nothing yet'}</strong>
            </div>
            <Meter value={b.value} max={b.max} tone={b.tone} />
          </div>
        ))}
      </div>
    </section>
  );
}
