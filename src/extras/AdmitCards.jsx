import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { Panel, PageIntro, Pill, PseudoQr, Empty, groupStudents, findSeat, initials, fmtDay, shiftTime } from './ui.jsx';

export function AdmitCard({ person, datesheet, rooms, seatingPlan, examConfig, controllerName }) {
  const papers = datesheet.filter((d) => person.courses.includes(d.courseCode)).sort((a, b) => a.date.localeCompare(b.date));
  const withheld = person.eligibility !== 'Eligible';
  return (
    <article className={`admit ${withheld ? 'is-withheld' : ''}`}>
      <header>
        <div className="seal" aria-hidden="true">NU</div>
        <div>
          <h3>Northern University</h3>
          <p>Admit card · {examConfig.examType}, {examConfig.session}</p>
        </div>
        <PseudoQr value={`${person.rollNo}|${examConfig.session}`} size={72} />
      </header>
      <div className="admit-id">
        <div className="admit-photo" aria-hidden="true">{initials(person.name)}</div>
        <dl>
          <div><dt>Candidate</dt><dd>{person.name}</dd></div>
          <div><dt>Roll number</dt><dd className="mono">{person.rollNo}</dd></div>
          <div><dt>Programme</dt><dd>{person.program}, {person.semester}</dd></div>
          <div><dt>Department</dt><dd>{person.department}</dd></div>
        </dl>
      </div>
      {withheld ? (
        <p className="admit-hold">Withheld. Fee clearance is pending. Contact the accounts office to release this card.</p>
      ) : (
        <table>
          <thead><tr><th>Date</th><th>Time</th><th>Paper</th><th>Hall</th><th>Seat</th></tr></thead>
          <tbody>
            {papers.map((ex) => {
              const room = rooms.find((r) => r.id === ex.roomId);
              const planned = seatingPlan.date === ex.date && seatingPlan.shift === ex.shift ? findSeat(seatingPlan, person.rollNo, ex.courseCode) : null;
              return (
                <tr key={ex.id}>
                  <td>{fmtDay(ex.date)}</td>
                  <td>{shiftTime(ex.shift)}</td>
                  <td>{ex.courseCode} {ex.courseTitle}</td>
                  <td>{planned ? planned.alloc.roomName : room ? room.name : 'To be notified'}</td>
                  <td className="mono">{planned ? `R${planned.row + 1}-S${planned.col + 1}` : 'On the day'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <ul className="admit-rules">
        <li>Bring this card and your university ID to every paper.</li>
        <li>Reach the hall 20 minutes before the paper starts.</li>
        <li>Mobile phones and smart watches are not allowed in the hall.</li>
      </ul>
      <footer>
        <span>Issued by the Examination Office</span>
        <span className="sign">{controllerName}<small>Controller of Examinations</small></span>
      </footer>
    </article>
  );
}

export default function AdmitCards({ ctx }) {
  const { students, datesheet, rooms, seatingPlan, examConfig, roles, showToast, datesheetPublished } = ctx;
  const people = useMemo(() => groupStudents(students), [students]);
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('ALL');
  const [selected, setSelected] = useState(people[0]?.rollNo);
  const [batch, setBatch] = useState(false);

  const list = people.filter(
    (p) => (dept === 'ALL' || p.department === dept) && (!q.trim() || p.rollNo.toLowerCase().includes(q.trim().toLowerCase()) || p.name.toLowerCase().includes(q.trim().toLowerCase()))
  );
  const person = people.find((p) => p.rollNo === selected) || list[0];
  const eligibleList = list.filter((p) => p.eligibility === 'Eligible');
  const controllerName = roles.CONTROLLER.userName;

  const print = (asBatch) => {
    setBatch(asBatch);
    showToast(asBatch ? `Preparing ${Math.min(eligibleList.length, 30)} admit cards for printing.` : 'Preparing the admit card for printing.', 'info');
    setTimeout(() => {
      window.print();
      setBatch(false);
    }, 120);
  };

  const departments = [...new Set(people.map((p) => p.department))];

  return (
    <div className={`space-y-6 ${batch ? 'print-batch' : ''}`}>
      <div className="no-print space-y-6">
        <PageIntro title="Admit cards">
          Preview and print admit cards. Candidates on fee hold get a withheld notice instead of a schedule.
        </PageIntro>
        {!datesheetPublished && <p className="callout callout-amber">The datesheet is not published yet. Cards printed now show the draft schedule.</p>}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <Panel title="Candidates" subtitle={`${list.length} shown · ${eligibleList.length} eligible`} className="no-print" flush>
          <div className="toolbar toolbar-stack">
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search roll no. or name" aria-label="Search candidates" />
            <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Filter by department">
              <option value="ALL">All departments</option>
              {departments.map((d) => <option key={d}>{d}</option>)}
            </select>
            <button type="button" className="btn btn-ghost" onClick={() => print(true)} disabled={eligibleList.length === 0}>
              <Printer size={15} /> Print {Math.min(eligibleList.length, 30)} eligible cards
            </button>
          </div>
          <ul className="people people-scroll">
            {list.map((p) => (
              <li key={p.rollNo}>
                <button type="button" className={p.rollNo === (person && person.rollNo) ? 'is-active' : ''} onClick={() => setSelected(p.rollNo)}>
                  <strong>{p.name}</strong>
                  <span className="mono">{p.rollNo}</span>
                  {p.eligibility !== 'Eligible' && <Pill tone="amber">{p.eligibility}</Pill>}
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="preview-wrap space-y-4">
          {person ? (
            <>
              <div className="no-print preview-actions">
                <span className="hint">Preview</span>
                <button type="button" className="btn btn-primary" onClick={() => print(false)}><Printer size={15} /> Print this card</button>
              </div>
              <AdmitCard person={person} datesheet={datesheet} rooms={rooms} seatingPlan={seatingPlan} examConfig={examConfig} controllerName={controllerName} />
            </>
          ) : (
            <Panel><Empty title="No candidate selected" hint="Choose someone from the list." /></Panel>
          )}
        </div>
      </div>

      {batch && (
        <div className="print-only">
          {eligibleList.slice(0, 30).map((p) => (
            <div className="print-sheet" key={p.rollNo}>
              <AdmitCard person={p} datesheet={datesheet} rooms={rooms} seatingPlan={seatingPlan} examConfig={examConfig} controllerName={controllerName} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
