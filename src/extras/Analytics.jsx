import React, { useMemo } from 'react';
import { Panel, PageIntro, Pill, Meter, deptOf } from './ui.jsx';
import { PAST_TRENDS } from './seed.js';

const PASS = 50;
const gradeOf = (m) => (m >= 80 ? 'A' : m >= 70 ? 'B' : m >= 60 ? 'C' : m >= PASS ? 'D' : 'F');

function Donut({ pct }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 140 140" width="150" height="150" role="img" aria-label={`${pct}% passed`}>
      <circle cx="70" cy="70" r={r} fill="none" stroke="#e6eaf1" strokeWidth="16" />
      <circle className="donut-arc" cx="70" cy="70" r={r} fill="none" stroke="#1f7a55" strokeWidth="16" strokeLinecap="round" strokeDasharray={c} style={{ '--c': c, '--to': c * (1 - pct / 100) }} transform="rotate(-90 70 70)" />
      <text x="70" y="68" textAnchor="middle" className="donut-num">{pct}%</text>
      <text x="70" y="88" textAnchor="middle" className="donut-cap">passed</text>
    </svg>
  );
}

function Trend({ series, labels }) {
  const w = 520, h = 210, padL = 36, padR = 28, padT = 14, padB = 30;
  const min = 50, max = 90;
  const x = (i) => padL + (i * (w - padL - padR)) / (labels.length - 1);
  const y = (v) => padT + (1 - (v - min) / (max - min)) * (h - padT - padB);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="trend" role="img" aria-label="Pass percentage trend by department">
      {[50, 60, 70, 80, 90].map((t) => (
        <g key={t}>
          <line x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} stroke="#e6eaf1" />
          <text x={padL - 8} y={y(t) + 4} textAnchor="end" className="axis">{t}</text>
        </g>
      ))}
      {labels.map((l, i) => (
        <text key={l} x={x(i)} y={h - 8} textAnchor="middle" className="axis">{l}</text>
      ))}
      {series.map((s) => (
        <g key={s.name}>
          <polyline className="trend-line" pathLength="1" fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
          {s.values.map((v, i) => <circle className="trend-dot" style={{ '--i': i }} key={i} cx={x(i)} cy={y(v)} r={i === s.values.length - 1 ? 4.5 : 3} fill={s.color} />)}
        </g>
      ))}
    </svg>
  );
}

export default function Analytics({ ctx }) {
  const { role, datesheet: full, resultsByExam, attendanceByExam, students, selectedHodDept, departments } = ctx;
  const showResults = role !== 'HOD';
  const scope = role === 'HOD' ? selectedHodDept : null;
  const datesheet = scope ? full.filter((d) => d.department === scope) : full;

  const perPaper = useMemo(
    () =>
      datesheet.map((ex) => {
        const entries = Object.entries(resultsByExam[ex.id]?.entries || {});
        const marks = entries.map(([, v]) => v.marks).filter((m) => typeof m === 'number');
        const absent = entries.filter(([, v]) => v.marks === 'AB').length;
        const passed = marks.filter((m) => m >= PASS).length;
        const att = Object.values(attendanceByExam[ex.id] || {});
        const present = att.filter((a) => a === 'Present').length;
        return {
          ex,
          appeared: marks.length,
          absent,
          passed,
          passPct: marks.length ? Math.round((passed / marks.length) * 100) : 0,
          avg: marks.length ? Math.round(marks.reduce((a, b) => a + b, 0) / marks.length) : 0,
          high: marks.length ? Math.max(...marks) : 0,
          low: marks.length ? Math.min(...marks) : 0,
          published: Boolean(resultsByExam[ex.id]?.published),
          marks,
          attPct: att.length ? Math.round((present / att.length) * 100) : 0,
          present,
          attTotal: att.length
        };
      }),
    [datesheet, resultsByExam, attendanceByExam]
  );

  const allMarks = perPaper.flatMap((p) => p.marks);
  const overallPass = allMarks.length ? Math.round((allMarks.filter((m) => m >= PASS).length / allMarks.length) * 100) : 0;
  const grades = ['A', 'B', 'C', 'D', 'F'].map((g) => ({ g, n: allMarks.filter((m) => gradeOf(m) === g).length }));
  const gradeMax = Math.max(1, ...grades.map((g) => g.n));
  const totalAtt = perPaper.reduce((n, p) => n + p.attTotal, 0);
  const totalPresent = perPaper.reduce((n, p) => n + p.present, 0);
  const attOverall = totalAtt ? Math.round((totalPresent / totalAtt) * 100) : 0;

  const top = useMemo(() => {
    const rows = [];
    perPaper.forEach((p) => {
      Object.entries(resultsByExam[p.ex.id]?.entries || {}).forEach(([roll, v]) => {
        if (typeof v.marks === 'number') {
          const st = students.find((s) => s.rollNo === roll && s.courseCode === p.ex.courseCode);
          rows.push({ roll, name: st ? st.name : roll, code: p.ex.courseCode, marks: v.marks });
        }
      });
    });
    return rows.sort((a, b) => b.marks - a.marks).slice(0, 5);
  }, [perPaper, resultsByExam, students]);

  const trendDepts = scope ? [scope] : departments;
  const current = (d) => {
    const m = datesheet.filter((x) => x.department === d).flatMap((x) => perPaper.find((p) => p.ex.id === x.id)?.marks || []);
    return m.length ? Math.round((m.filter((v) => v >= PASS).length / m.length) * 100) : 0;
  };
  const trendSeries = trendDepts.map((d) => ({
    name: d,
    color: deptOf(d).color,
    values: [...PAST_TRENDS.map((t) => t[d]), current(d)]
  }));
  const trendLabels = [...PAST_TRENDS.map((t) => t.session), 'Fall 2026'];

  return (
    <div className="space-y-6">
      <PageIntro title={showResults ? 'Result analytics' : 'Attendance insights'}>
        {showResults
          ? `Pass rates, grade spread and attendance for ${scope || 'all departments'}. Pass mark is ${PASS} out of 100.`
          : `Paper-wise attendance for ${scope}. Result figures are restricted to the Controller and Deputy Controller.`}
      </PageIntro>

      {showResults && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.2fr)]">
          <Panel title="Overall pass rate">
            <div className="donut-wrap">
              <Donut pct={overallPass} />
              <p className="hint">{allMarks.length} candidates appeared</p>
            </div>
          </Panel>
          <Panel title="Grade spread" subtitle="A 80+, B 70+, C 60+, D 50+, F below 50">
            <div className="bars" role="img" aria-label="Grade distribution">
              {grades.map((g, gi) => (
                <div key={g.g} className="bar-col">
                  <span className="bar-n">{g.n}</span>
                  <span className={`bar bar-${g.g}`} style={{ height: `${(g.n / gradeMax) * 100}%`, '--i': gi }} />
                  <span className="bar-l">{g.g}</span>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Pass rate by session" subtitle="Percentage of candidates who passed">
            <Trend series={trendSeries} labels={trendLabels} />
            <div className="legend legend-pad">
              {trendSeries.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}
            </div>
          </Panel>
        </div>
      )}

      <Panel title={showResults ? 'Paper-wise results' : 'Paper-wise attendance'} subtitle={`Overall attendance ${attOverall}%`} flush>
        <div className="table-wrap">
          <table className="nx-table">
            <thead>
              <tr>
                <th>Paper</th>
                {showResults && (<><th className="num">Appeared</th><th>Pass rate</th><th className="num">Average</th><th className="num">High / low</th></>)}
                <th>Attendance</th>
                {showResults && <th>Result</th>}
              </tr>
            </thead>
            <tbody>
              {perPaper.map((p) => (
                <tr key={p.ex.id}>
                  <td>
                    <span className="dept-dot" style={{ background: deptOf(p.ex.department).color }} />
                    <strong>{p.ex.courseCode}</strong> {p.ex.courseTitle}
                  </td>
                  {showResults && (
                    <>
                      <td className="num">{p.appeared}</td>
                      <td className="load-cell"><Meter value={p.passPct} tone={p.passPct >= 70 ? 'green' : p.passPct >= 50 ? 'amber' : 'rose'} /><span>{p.passPct}%</span></td>
                      <td className="num">{p.avg}</td>
                      <td className="num">{p.high} / {p.low}</td>
                    </>
                  )}
                  <td className="load-cell"><Meter value={p.attPct} tone="blue" /><span>{p.attPct}% <small className="muted">({p.present}/{p.attTotal})</small></span></td>
                  {showResults && <td>{p.published ? <Pill tone="green">Published</Pill> : <Pill tone="amber">Not published</Pill>}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {showResults && (
        <Panel title="Top scorers" flush>
          <table className="nx-table">
            <thead><tr><th>Candidate</th><th>Roll number</th><th>Paper</th><th className="num">Marks</th></tr></thead>
            <tbody>
              {top.map((t) => (
                <tr key={`${t.roll}-${t.code}`}>
                  <td>{t.name}</td>
                  <td className="mono">{t.roll}</td>
                  <td>{t.code}</td>
                  <td className="num"><strong>{t.marks}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
    </div>
  );
}
