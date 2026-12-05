# Northern University Examination Portal

React + Vite + Tailwind frontend demo for examination scheduling, seating, invigilation, results and role-based access.

**Everyone signs in with their own email and password.** The role comes from the account. Initial demo logins:

| Account | Email | Password |
|---|---|---|
| System Admin | admin@northern.edu.pk | Admin@123 |
| Controller of Examinations | controller@northern.edu.pk | Controller@123 |
| Deputy Controller | deputy@northern.edu.pk | Deputy@123 |
| HOD, Computer Science | hod.cs@northern.edu.pk | HodCS@123 |
| HOD, Electrical Engineering | hod.ee@northern.edu.pk | HodEE@123 |
| HOD, Mechanical Engineering | hod.me@northern.edu.pk | HodME@123 |

Other seeded accounts use `Welcome@123`. New people use Sign Up on the login page and the Admin approves them under Accounts & Passwords. Forgot Password notifies the Admin, who issues a temporary password; the person must choose a new one at the next login. Passwords live in memory only (a real system stores salted hashes on the server).

The sidebar "Quick switch (demo shortcut)" lets one person jump between roles. For a client build set `ENABLE_DEMO_ROLE_SWITCH = false` near the top of `src/App.jsx`; then everyone must sign in with their own account.

**It always starts from scratch.** Master data is pre-loaded (1,000 students, 100 faculty, 14 halls, 66 courses), but no term is set, no datesheet exists and nothing is waiting for anyone. You run the whole cycle yourself. A page refresh, or "Restart from scratch" in the sidebar, begins again.

### The cycle (for reference; the app does not guide you step by step)
1. Controller sets the examination term (session, Mid or Final, date window)
2. Deputy Controller generates the datesheet in one click, then fixes any clash by hand
3. Deputy sends the draft to the HODs
4. HODs approve or reject their papers
5. Deputy sends the final datesheet to the Controller
6. Controller approves and publishes it
7. Deputy generates the seating plan for an exam day and publishes it himself (no Controller approval needed)
8. Exam days: attendance and cheating (UFM) cases. HOD reports to the Deputy. The Deputy closes minor cases himself with remarks, or sends major cases to the Controller with his remarks. The Controller decides with remarks.
9. Controller enters marks (use "Fill demo marks") and publishes results

Also: the Deputy Controller can send each HOD the invigilation duty roster of that department (Invigilation Roster page). The HOD sees it under Duty Roster.

Press Ctrl+K anywhere to jump to a page, switch role or find a candidate.

## Run it

```
npm install
npm run dev
```

Open http://localhost:3000. For a production build run `npm run build` (output in `dist/`).

## What is in `src/`

- `App.jsx` – app shell (left sidebar, top bar, role switching) and the four original portals (Admin, Controller, Deputy, HOD).
- `data/universityData.js` – demo dataset: 1,000 students (BS 750, MS 158, MPhil 40, PhD 52), 100 faculty across 14 designations, 14 halls, 66 courses and a 66-paper datesheet. Edit the cohort and faculty tables at the top of the file to change the data.
- `assets/` – `login-bg.webp` (campus photo behind the login page) and `logo.webp` (university seal). Replace these two files to change the branding.
- `data/scheduler.js` – the one-click datesheet generator (used by the Deputy Controller's "Generate datesheet" button and by the seed data).
- `index.css` – the whole design system (colors, type, sidebar, tables, print styles).
- `extras/` – the new modules, one file each:
  - `Dashboard.jsx` – paper board, exam-cycle tracker, action queue, department status
  - `ExamCalendar.jsx` – weekly calendar and automatic clash scan
  - `Roster.jsx` – fair invigilation duty roster
  - `Utilization.jsx` – hall occupancy heat map
  - `AdmitCards.jsx` – admit cards with print and batch print
  - `SeatFinder.jsx` – candidate lookup with seat map and neighbours
  - `Analytics.jsx` – pass rate, grade spread, attendance, session trend
  - `Revaluation.jsx` – re-check requests (edits the result sheet)
  - `Reports.jsx` – CSV exports and printable datesheet
  - `Notices.jsx` – notice board
  - `AuditLog.jsx` – audit trail of every action
  - `Login.jsx`, `TopbarWidgets.jsx`, `ui.jsx`, `seed.js` – login screen, search and notifications, shared helpers, sample data

Fonts (Newsreader, IBM Plex Sans/Mono) load from Google Fonts, so the first load needs internet.
