import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Panel, PageIntro, Pill, Empty, downloadCsv } from './ui.jsx';

export default function AuditLog({ ctx }) {
  const { activityLog, roles, showToast } = ctx;
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [q, setQ] = useState('');

  const rows = useMemo(
    () =>
      activityLog.filter(
        (a) =>
          (roleFilter === 'ALL' || a.role === roleFilter) &&
          (typeFilter === 'ALL' || a.type === typeFilter) &&
          (!q.trim() || a.message.toLowerCase().includes(q.trim().toLowerCase()))
      ),
    [activityLog, roleFilter, typeFilter, q]
  );

  const toneOf = (t) => (t === 'success' ? 'green' : t === 'warning' ? 'amber' : t === 'error' ? 'rose' : 'slate');
  const labelOf = (t) => (t === 'success' ? 'Completed' : t === 'warning' ? 'Warning' : t === 'error' ? 'Error' : 'Info');

  const exportCsv = () => {
    downloadCsv('audit-log.csv', rows.map((a) => ({ time: a.at, role: roles[a.role]?.label || a.role, severity: labelOf(a.type), event: a.message })));
    showToast(`Exported ${rows.length} audit entries.`, 'success');
  };

  return (
    <div className="space-y-6">
      <PageIntro
        title="Audit log"
        action={<button type="button" className="btn btn-ghost" onClick={exportCsv} disabled={rows.length === 0}><Download size={15} /> Export CSV</button>}
      >
        Every action taken in the portals is recorded here. Anything you do in this demo appears at the top.
      </PageIntro>

      <Panel flush>
        <div className="toolbar">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events" aria-label="Search events" />
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} aria-label="Filter by role">
            <option value="ALL">All roles</option>
            {Object.values(roles).map((r) => <option key={r.key} value={r.key}>{r.shortLabel}</option>)}
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="Filter by severity">
            <option value="ALL">All severities</option>
            <option value="success">Completed</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="error">Error</option>
          </select>
          <span className="toolbar-count">{rows.length} of {activityLog.length}</span>
        </div>
        {rows.length === 0 ? (
          <Empty title="No events match these filters" hint="Clear the search or choose a different role." />
        ) : (
          <div className="table-wrap">
            <table className="nx-table">
              <thead><tr><th>Time</th><th>Role</th><th>Event</th><th>Severity</th></tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td className="nowrap muted">{a.at}</td>
                    <td className="nowrap">{roles[a.role]?.shortLabel || a.role}</td>
                    <td>{a.message}</td>
                    <td><Pill tone={toneOf(a.type)}>{labelOf(a.type)}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
