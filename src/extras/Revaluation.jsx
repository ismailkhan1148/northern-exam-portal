import React, { useState } from 'react';
import { AnimatedNumber, Panel, PageIntro, Pill } from './ui.jsx';

const FILTERS = ['All', 'Pending', 'Under Review', 'Marks Revised', 'Unchanged'];
const tone = { Pending: 'amber', 'Under Review': 'blue', 'Marks Revised': 'green', Unchanged: 'slate' };

export default function Revaluation({ ctx }) {
  const { reval, setReval, students, datesheet, resultsByExam, setResultsByExam, showToast, role } = ctx;
  const canAct = role === 'CONTROLLER';
  const [filter, setFilter] = useState('All');
  const [draft, setDraft] = useState({});

  const examOf = (code) => datesheet.find((d) => d.courseCode === code);
  const marksOf = (r) => {
    const ex = examOf(r.courseCode);
    return ex ? resultsByExam[ex.id]?.entries?.[r.rollNo]?.marks : undefined;
  };
  const nameOf = (r) => students.find((s) => s.rollNo === r.rollNo && s.courseCode === r.courseCode)?.name || r.rollNo;
  const titleOf = (r) => examOf(r.courseCode)?.courseTitle || r.courseCode;

  const update = (id, patch) => setReval((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const startReview = (r) => {
    if (r.fee !== 'Paid') { showToast('Fee is pending. Review cannot start until it is paid.', 'warning'); return; }
    update(r.id, { status: 'Under Review' });
    showToast(`${r.id} moved to review.`, 'info');
  };

  const finalize = (r) => {
    const value = draft[r.id];
    const current = marksOf(r);
    if (value === undefined || value === '' || value === String(current)) {
      update(r.id, { status: 'Unchanged', originalMarks: current });
      showToast(`${r.id} closed. Marks remain ${current}.`, 'info');
      return;
    }
    const n = Number(value);
    if (Number.isNaN(n) || n < 0 || n > 100) { showToast('Enter marks between 0 and 100.', 'error'); return; }
    const ex = examOf(r.courseCode);
    if (ex) {
      setResultsByExam((prev) => ({
        ...prev,
        [ex.id]: { ...prev[ex.id], entries: { ...prev[ex.id].entries, [r.rollNo]: { ...prev[ex.id].entries[r.rollNo], marks: n } } }
      }));
    }
    update(r.id, { status: 'Marks Revised', originalMarks: current, revisedMarks: n });
    showToast(`${r.id}: marks changed from ${current} to ${n} on the result sheet.`, 'success');
  };

  const rows = reval.filter((r) => filter === 'All' || r.status === filter);
  const count = (s) => reval.filter((r) => r.status === s).length;

  return (
    <div className="space-y-6">
      <PageIntro title="Re-check requests">
        {canAct
          ? 'Review re-totalling requests, and correct the marks on the result sheet when the paper warrants it.'
          : 'Re-totalling requests from students. Only the Controller can revise marks.'}
      </PageIntro>

      <div className="stat-strip" role="list">
        {['Pending', 'Under Review', 'Marks Revised', 'Unchanged'].map((s) => (
          <div key={s} className="stat-cell" role="listitem"><span className="stat-label">{s}</span><strong className="stat-value"><AnimatedNumber value={count(s)} /></strong><span className="stat-note">requests</span></div>
        ))}
      </div>

      <div className="chips" role="tablist" aria-label="Request status">
        {FILTERS.map((f) => <button key={f} type="button" role="tab" aria-selected={filter === f} className={filter === f ? 'is-active' : ''} onClick={() => setFilter(f)}>{f}</button>)}
      </div>

      <div className="space-y-3">
        {rows.map((r) => {
          const current = marksOf(r);
          const closed = r.status === 'Marks Revised' || r.status === 'Unchanged';
          const numeric = typeof current === 'number' || closed;
          return (
            <article className="reval" key={r.id}>
              <header>
                <div>
                  <strong>{nameOf(r)}</strong>
                  <span className="mono">{r.rollNo}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Pill tone={r.fee === 'Paid' ? 'green' : 'amber'}>Fee {r.fee.toLowerCase()}</Pill>
                  <Pill tone={tone[r.status]}>{r.status}</Pill>
                </div>
              </header>
              <p className="reval-paper">{r.courseCode} · {titleOf(r)} · requested {r.requestedAt} · {r.id}</p>
              <p className="reval-reason">“{r.reason}”</p>
              <footer>
                <div className="reval-marks">
                  <span>{closed && r.originalMarks !== undefined ? 'Original' : 'Current'}</span>
                  <b>{closed && r.originalMarks !== undefined ? r.originalMarks : (current === '' || current === undefined ? '–' : current)}</b>
                  {r.status === 'Marks Revised' && (<><span>Revised</span><b className="up">{r.revisedMarks}</b></>)}
                </div>
                {canAct && r.status === 'Pending' && <button type="button" className="btn btn-ghost" onClick={() => startReview(r)}>Start review</button>}
                {canAct && r.status === 'Under Review' && numeric && (
                  <div className="reval-act">
                    <input type="number" min="0" max="100" placeholder="New marks" aria-label={`Revised marks for ${r.rollNo}`} value={draft[r.id] ?? ''} onChange={(e) => setDraft({ ...draft, [r.id]: e.target.value })} />
                    <button type="button" className="btn btn-primary" onClick={() => finalize(r)}>Save outcome</button>
                  </div>
                )}
              </footer>
            </article>
          );
        })}
        {rows.length === 0 && <Panel><p className="hint">{reval.length === 0 ? 'No re-check requests yet. Students can ask for a re-check after their results are published.' : 'No requests with this status.'}</p></Panel>}
      </div>
    </div>
  );
}
