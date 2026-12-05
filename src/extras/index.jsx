import React from 'react';
import Dashboard from './Dashboard.jsx';
import ExamCalendar from './ExamCalendar.jsx';
import Notices from './Notices.jsx';
import AuditLog from './AuditLog.jsx';
import SeatFinder from './SeatFinder.jsx';
import AdmitCards from './AdmitCards.jsx';
import Roster from './Roster.jsx';
import HodRoster from './HodRoster.jsx';
import Utilization from './Utilization.jsx';
import Analytics from './Analytics.jsx';
import Revaluation from './Revaluation.jsx';
import Reports from './Reports.jsx';
import { EmptyFlow } from './ui.jsx';

export const EXTRA_TABS = ['dashboard', 'calendar', 'notices', 'audit', 'finder', 'admit', 'roster', 'utilization', 'analytics', 'revaluation', 'reports'];

const NEEDS_DATESHEET = {
  calendar: 'The exam calendar',
  roster: 'The invigilation roster',
  utilization: 'Hall utilization',
  analytics: 'The analytics page'
};

export default function ExtrasView({ tab, ctx }) {
  if (NEEDS_DATESHEET[tab] && ctx.datesheet.length === 0 && !(tab === 'roster' && ctx.role === 'HOD')) {
    return (
      <EmptyFlow title="Nothing to show yet">
        {NEEDS_DATESHEET[tab]} fills in once the datesheet exists.
      </EmptyFlow>
    );
  }
  switch (tab) {
    case 'dashboard': return <Dashboard ctx={ctx} />;
    case 'calendar': return <ExamCalendar datesheet={ctx.role === 'HOD' ? ctx.datesheet.filter((d) => d.department === ctx.selectedHodDept) : ctx.datesheet} rooms={ctx.rooms} students={ctx.students} />;
    case 'notices': return <Notices ctx={ctx} />;
    case 'audit': return <AuditLog ctx={ctx} />;
    case 'finder': return <SeatFinder ctx={ctx} />;
    case 'admit': return <AdmitCards ctx={ctx} />;
    case 'roster': return ctx.role === 'HOD' ? <HodRoster ctx={ctx} /> : <Roster ctx={ctx} />;
    case 'utilization': return <Utilization ctx={ctx} />;
    case 'analytics': return <Analytics ctx={ctx} />;
    case 'revaluation': return <Revaluation ctx={ctx} />;
    case 'reports': return <Reports ctx={ctx} />;
    default: return null;
  }
}
