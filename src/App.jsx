import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Shield,
  ShieldAlert,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Users,
  Calendar,
  Grid,
  DoorOpen,
  BookOpen,
  KeyRound,
  Database,
  Send,
  Bell,
  Building2,
  UserCheck,
  UserX,
  FileText,
  Award,
  Ban,
  Lock,
  RefreshCw,
  Plus,
  Edit3,
  Trash2,
  LogOut,
  Clock,
  GraduationCap,
  RotateCcw,
  Check,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Ticket,
  MapPin,
  Download,
  Megaphone,
  ScrollText,
  CalendarDays,
  TrendingUp,
  ClipboardList,
  FileSearch,
  Activity,
  Search
} from 'lucide-react';
import { EvidenceUploader, EvidenceGallery } from './extras/Evidence.jsx';
import ExtrasView, { EXTRA_TABS } from './extras/index.jsx';
import Login from './extras/Login.jsx';
import { NotificationBell } from './extras/TopbarWidgets.jsx';
import CommandPalette from './extras/CommandPalette.jsx';
import { initials } from './extras/ui.jsx';
import { scanClashes } from './extras/ExamCalendar.jsx';
import { generateDatesheet } from './data/scheduler.js';
import { NOTICES_SEED, ACTIVITY_SEED, REVAL_SEED } from './extras/seed.js';
import {
  DESIGNATIONS,
  UNIVERSITY_ROOMS as INITIAL_ROOMS,
  UNIVERSITY_TEACHERS as INITIAL_TEACHERS,
  UNIVERSITY_COURSES as INITIAL_COURSES,
  UNIVERSITY_STUDENTS as INITIAL_STUDENTS,
  UNIVERSITY_EXAM_WINDOW
} from './data/universityData.js';

// ============================================================================
// 1. SYSTEM CONSTANTS & INITIAL SEED DATA (NORTHERN UNIVERSITY)
// ============================================================================

const ROLES = {
  ADMIN: {
    key: 'ADMIN',
    label: 'System Admin',
    shortLabel: 'Admin',
    userName: 'Mr. Zeeshan Malik',
    defaultDepartment: 'IT & Examination Systems',
    designation: 'IT & Examination Systems Administrator',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    accentBg: 'bg-purple-600',
    description:
      'Manages exam rooms, faculty, courses, student enrollment and exam eligibility, staff accounts, password resets, and database RBAC permissions.'
  },
  CONTROLLER: {
    key: 'CONTROLLER',
    label: 'Controller of Examinations',
    shortLabel: 'Controller',
    userName: 'Prof. Dr. Naveed Akhtar',
    defaultDepartment: 'Examination Secretariat',
    designation: 'Controller of Examinations, Northern University',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    accentBg: 'bg-emerald-600',
    description:
      'Sets Mid/Final exam dates, approves and publishes datesheets, manages marks and results, and decides the major cheating cases that the Deputy Controller sends up (always with remarks).'
  },
  DEPUTY: {
    key: 'DEPUTY',
    label: 'Deputy Controller',
    shortLabel: 'Deputy Controller',
    userName: 'Mr. Bilal Ahmed',
    defaultDepartment: 'Conduct & Seating Branch',
    designation: 'Deputy Controller (Conduct & Seating)',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
    accentBg: 'bg-blue-600',
    description:
      'Builds clash-checked datesheets, resolves HOD feedback, generates and publishes seating plans, sends duty rosters to HODs, records exam attendance, handles minor cheating cases and sends major ones to the Controller with remarks.'
  },
  HOD: {
    key: 'HOD',
    label: 'Head of Department (HOD)',
    shortLabel: 'HOD Portal',
    userName: 'Departmental HOD',
    defaultDepartment: 'Computer Science',
    designation: 'Departmental Review & Invigilation Authority',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    accentBg: 'bg-amber-600',
    description:
      'Reviews department datesheets (Approve/Reject with feedback), updates teacher invigilation availability/absences, and reports cheating cases.'
  }
};

const DEPARTMENTS = [
  'Computer Science',
  'Electrical Engineering',
  'Mechanical Engineering'
];

const HOD_PROFILES = {
  'Computer Science': {
    name: 'Dr. Tariq Mahmood',
    title: 'HOD Computer Science',
    email: 'hod.cs@northern.edu.pk'
  },
  'Electrical Engineering': {
    name: 'Engr. Kamran Shah',
    title: 'HOD Electrical Engineering',
    email: 'hod.ee@northern.edu.pk'
  },
  'Mechanical Engineering': {
    name: 'Engr. Bilal Afridi',
    title: 'HOD Mechanical Engineering',
    email: 'hod.me@northern.edu.pk'
  }
};

const DB_TABLES = [
  {
    id: 'exam_rooms',
    name: 'exam_rooms',
    description: 'Examination halls, seating capacities, and usability flags'
  },
  {
    id: 'faculty_teachers',
    name: 'faculty_teachers',
    description: 'University teachers and live invigilation availability status'
  },
  {
    id: 'courses_catalog',
    name: 'courses_catalog',
    description: 'Departmental courses, programs, semesters, and candidate counts'
  },
  {
    id: 'exam_datesheet',
    name: 'exam_datesheet',
    description: 'Exam schedules, HOD review statuses, and Controller publication'
  },
  {
    id: 'daily_seating_plans',
    name: 'daily_seating_plans',
    description: '2D roll-number seating grids and room invigilator assignments'
  },
  {
    id: 'ufm_cheating_cases',
    name: 'ufm_cheating_cases',
    description: 'Cheating reports, Deputy and Controller remarks, escalation logs, and paper decisions'
  },
  {
    id: 'user_accounts_rbac',
    name: 'user_accounts_rbac',
    description: 'Staff portal accounts, active status, passwords, and permissions'
  },
  {
    id: 'students_registry', name: 'students_registry',
    description: 'Student course enrollment, fee clearance, and examination eligibility'
  },
  {
    id: 'exam_attendance', name: 'exam_attendance',
    description: 'Paper-wise student attendance and absent candidate records'
  },
  {
    id: 'exam_results', name: 'exam_results',
    description: 'Course marks, pass/fail outcomes, and published result sheets'
  }
];

const INITIAL_PERMISSIONS = {
  ADMIN: {
    exam_rooms: ['READ', 'WRITE'],
    faculty_teachers: ['READ', 'WRITE'],
    courses_catalog: ['READ', 'WRITE'],
    exam_datesheet: ['READ'],
    daily_seating_plans: ['READ'],
    ufm_cheating_cases: [],
    user_accounts_rbac: ['READ', 'WRITE', 'APPROVE'],
    students_registry: ['READ', 'WRITE'],
    exam_attendance: ['READ'],
    exam_results: ['READ']
  },
  CONTROLLER: {
    exam_rooms: ['READ'],
    faculty_teachers: ['READ'],
    courses_catalog: ['READ'],
    exam_datesheet: ['READ', 'WRITE', 'APPROVE'],
    daily_seating_plans: ['READ'],
    ufm_cheating_cases: ['READ', 'APPROVE'],
    user_accounts_rbac: [],
    students_registry: ['READ'],
    exam_attendance: ['READ'],
    exam_results: ['READ', 'WRITE', 'APPROVE']
  },
  DEPUTY: {
    exam_rooms: ['READ'],
    faculty_teachers: ['READ'],
    courses_catalog: ['READ'],
    exam_datesheet: ['READ', 'WRITE'],
    daily_seating_plans: ['READ', 'WRITE', 'APPROVE'],
    ufm_cheating_cases: ['READ', 'WRITE'],
    user_accounts_rbac: [],
    students_registry: ['READ'],
    exam_attendance: ['READ', 'WRITE'],
    exam_results: ['READ']
  },
  HOD: {
    exam_rooms: ['READ'],
    faculty_teachers: ['READ', 'WRITE'],
    courses_catalog: ['READ'],
    exam_datesheet: ['READ', 'APPROVE'],
    daily_seating_plans: ['READ'],
    ufm_cheating_cases: ['READ', 'WRITE'],
    user_accounts_rbac: [],
    students_registry: ['READ'],
    exam_attendance: ['READ'],
    exam_results: []
  }
};

const RAW_ACCOUNTS = [
  {
    id: 'ACC-01',
    name: 'Mr. Zeeshan Malik',
    email: 'admin@northern.edu.pk',
    role: 'ADMIN',
    department: 'IT & Examination Systems',
    isActive: true,
    lastReset: '12 Nov 2026'
  },
  {
    id: 'ACC-02',
    name: 'Prof. Dr. Naveed Akhtar',
    email: 'controller@northern.edu.pk',
    role: 'CONTROLLER',
    department: 'Examination Secretariat',
    isActive: true,
    lastReset: '05 Nov 2026'
  },
  {
    id: 'ACC-03',
    name: 'Mr. Bilal Ahmed',
    email: 'deputy@northern.edu.pk',
    role: 'DEPUTY',
    department: 'Conduct & Seating Branch',
    isActive: true,
    lastReset: '10 Nov 2026'
  },
  {
    id: 'ACC-04',
    name: 'Dr. Tariq Mahmood',
    email: 'hod.cs@northern.edu.pk',
    role: 'HOD',
    department: 'Computer Science',
    isActive: true,
    lastReset: 'Never'
  },
  {
    id: 'ACC-05',
    name: 'Engr. Kamran Shah',
    email: 'hod.ee@northern.edu.pk',
    role: 'HOD',
    department: 'Electrical Engineering',
    isActive: true,
    lastReset: 'Never'
  },
  {
    id: 'ACC-06',
    name: 'Engr. Bilal Afridi',
    email: 'hod.me@northern.edu.pk',
    role: 'HOD',
    department: 'Mechanical Engineering',
    isActive: true,
    lastReset: 'Never'
  },
  {
    id: 'ACC-07',
    name: 'Mr. Haris Qadir',
    email: 'haris.clerk@northern.edu.pk',
    role: 'DEPUTY',
    department: 'Conduct & Seating Branch',
    isActive: false,
    lastReset: '01 Oct 2026'
  },
  {
    id: 'ACC-08', name: 'Dr. Mariam Khalid', email: 'mariam.cs@northern.edu.pk',
    role: 'HOD', department: 'Computer Science', isActive: true, lastReset: '14 Nov 2026'
  },
  {
    id: 'ACC-09', name: 'Ms. Ayesha Siddiqui', email: 'ayesha.cs@northern.edu.pk',
    role: 'HOD', department: 'Computer Science', isActive: true, lastReset: '18 Nov 2026'
  },
  {
    id: 'ACC-10', name: 'Dr. Noman Aziz', email: 'noman.ee@northern.edu.pk',
    role: 'HOD', department: 'Electrical Engineering', isActive: true, lastReset: '08 Nov 2026'
  },
  {
    id: 'ACC-11', name: 'Dr. Farhan Yousaf', email: 'farhan.me@northern.edu.pk',
    role: 'HOD', department: 'Mechanical Engineering', isActive: true, lastReset: '16 Nov 2026'
  },
  {
    id: 'ACC-12', name: 'Ms. Sana Rauf', email: 'sana.ee@northern.edu.pk',
    role: 'DEPUTY', department: 'Conduct & Seating Branch', isActive: false, lastReset: '22 Oct 2026'
  }
];

// Demo passwords (kept in memory only; a real system stores salted hashes on the server)
const DEMO_PASSWORDS = {
  'admin@northern.edu.pk': 'Admin@123',
  'controller@northern.edu.pk': 'Controller@123',
  'deputy@northern.edu.pk': 'Deputy@123',
  'hod.cs@northern.edu.pk': 'HodCS@123',
  'hod.ee@northern.edu.pk': 'HodEE@123',
  'hod.me@northern.edu.pk': 'HodME@123'
};
const INITIAL_ACCOUNTS = RAW_ACCOUNTS.map((acc) => ({
  ...acc,
  password: DEMO_PASSWORDS[acc.email] || 'Welcome@123'
}));

// Credentials shown on the login page so a presenter can sign in quickly
const DEMO_LOGINS = [
  { label: 'System Admin', email: 'admin@northern.edu.pk', password: 'Admin@123' },
  { label: 'Controller of Examinations', email: 'controller@northern.edu.pk', password: 'Controller@123' },
  { label: 'Deputy Controller', email: 'deputy@northern.edu.pk', password: 'Deputy@123' },
  { label: 'HOD, Computer Science', email: 'hod.cs@northern.edu.pk', password: 'HodCS@123' },
  { label: 'HOD, Electrical Engineering', email: 'hod.ee@northern.edu.pk', password: 'HodEE@123' },
  { label: 'HOD, Mechanical Engineering', email: 'hod.me@northern.edu.pk', password: 'HodME@123' }
];

// While true, the sidebar and several buttons let one person jump between roles without signing in again.
// Set it to false for a client build where every person must sign in with their own account.
const ENABLE_DEMO_ROLE_SWITCH = true;

// The datesheet starts empty: the Deputy Controller generates it once the term is set.
const INITIAL_DATESHEET = [];

const NOT_DISPATCHED_REVIEW = {
  status: 'Not Dispatched',
  feedback: 'Waiting for the Deputy Controller to send the datesheet.',
  updatedBy: '',
  updatedAt: ''
};
const INITIAL_DEPT_REVIEWS = Object.fromEntries(
  DEPARTMENTS.map((dept) => [dept, { ...NOT_DISPATCHED_REVIEW }])
);

const STUDENT_NAMES = [
  'Ali Raza',
  'Fatima Noor',
  'Usman Tariq',
  'Ayesha Khan',
  'Hamza Siddiqui',
  'Zainab Bibi',
  'Bilal Hassan',
  'Sana Ullah',
  'Mahnoor Javed',
  'Daniyal Shah',
  'Hira Khalid',
  'Saad Mahmood',
  'Noor Ul Ain',
  'Taimoor Khan',
  'Anum Zahra',
  'Faisal Iqbal',
  'Khadija Bibi',
  'Waqas Ahmad'
];

// Attendance and results start empty and fill in as the exam cycle runs.
const INITIAL_ATTENDANCE = {};
const INITIAL_RESULTS = {};

// Helper: Generate anti-cheating interleaved 2D seating plan for a given date & shift
function buildDailySeatingPlan({
  date,
  shift,
  datesheet,
  rooms,
  courses,
  teachers,
  students = INITIAL_STUDENTS,
  seedOffset = 0,
  existingAssignments = {},
  published = false,
  publishedAt = ''
}) {
  const slotExams = datesheet.filter((d) => d.date === date && d.shift === shift);
  const availableRooms = rooms.filter((r) => r.isAvailable);
  const availableTeachers = teachers.filter(
    (t) => t.invigilationStatus === 'Available for Invigilation'
  );

  const examQueues = slotExams.map((ex, idx) => {
    const courseObj = courses.find((c) => c.code === ex.courseCode);
    const courseRoster = students.filter((student) => student.courseCode === ex.courseCode);
    const eligibleStudents = courseRoster.filter((student) => student.eligibility === 'Eligible');
    const total = courseRoster.length ? eligibleStudents.length : courseObj ? courseObj.studentsCount : 15;
    const prefix = courseObj ? courseObj.rollPrefix : 'NU-23-GEN';
    const candidates = [];
    for (let i = 1; i <= total; i++) {
      const shiftedNum = ((i - 1 + seedOffset * 3) % total) + 1;
      const enrolledStudent = eligibleStudents[shiftedNum - 1];
      const roll = enrolledStudent?.rollNo || `${prefix}-${String(shiftedNum).padStart(3, '0')}`;
      const name = enrolledStudent?.name || STUDENT_NAMES[(shiftedNum + idx * 5) % STUDENT_NAMES.length];
      candidates.push({
        rollNo: roll,
        studentName: name,
        courseCode: ex.courseCode,
        department: ex.department,
        colorTheme:
          ex.department === 'Computer Science'
            ? 'bg-blue-50 border-blue-300 text-blue-900'
            : ex.department === 'Electrical Engineering'
            ? 'bg-amber-50 border-amber-300 text-amber-900'
            : 'bg-emerald-50 border-emerald-300 text-emerald-900'
      });
    }
    return {
      courseCode: ex.courseCode,
      department: ex.department,
      queue: candidates
    };
  });

  const totalCandidatesToSeat = examQueues.reduce((sum, q) => sum + q.queue.length, 0);
  const roomAllocations = [];
  let remaining = totalCandidatesToSeat;

  availableRooms.forEach((room, rIdx) => {
    if (remaining <= 0) return;
    const grid = [];
    let seatedInRoom = 0;

    for (let r = 0; r < room.rows; r++) {
      const rowCells = [];
      for (let c = 0; c < room.cols; c++) {
        if (examQueues.length === 0) {
          rowCells.push(null);
          continue;
        }
        // Interleave courses across adjacent columns so same-paper candidates never sit side-by-side
        let chosenStudent = null;
        for (let attempt = 0; attempt < examQueues.length; attempt++) {
          const qIdx = (c + r + attempt) % examQueues.length;
          if (examQueues[qIdx].queue.length > 0) {
            chosenStudent = examQueues[qIdx].queue.shift();
            seatedInRoom++;
            remaining--;
            break;
          }
        }
        rowCells.push(chosenStudent);
      }
      grid.push(rowCells);
    }

    const preservedTeacherId = existingAssignments[room.id];
    const fallbackTeacher =
      availableTeachers.length > 0
        ? availableTeachers[(rIdx + seedOffset) % availableTeachers.length]
        : null;

    roomAllocations.push({
      roomId: room.id,
      roomName: room.name,
      block: room.block,
      rows: room.rows,
      cols: room.cols,
      capacity: room.capacity,
      seatedCount: seatedInRoom,
      invigilatorId: preservedTeacherId || (fallbackTeacher ? fallbackTeacher.id : ''),
      grid
    });
  });

  return {
    date,
    shift,
    slotExams,
    roomAllocations,
    totalCandidatesToSeat,
    published,
    publishedAt
  };
}

const EMPTY_SEATING_PLAN = {
  date: '',
  shift: '',
  slotExams: [],
  roomAllocations: [],
  totalCandidatesToSeat: 0,
  published: false,
  publishedAt: ''
};

// The portal always starts with no term chosen: the Controller sets it first.
const FRESH_EXAM_CONFIG = {
  session: '',
  examType: 'Mid-Term Examination',
  startDate: '',
  endDate: '',
  configured: false
};

const INITIAL_UFM_CASES = [];

// ============================================================================
// 2. REUSABLE UI BADGES & MODAL
// ============================================================================

function StatusBadge({ status }) {
  const styles = {
    Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Approved & Published': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Available for Exam': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Available for Invigilation': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Cancellation Rejected (Paper Valid)': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Paper Valid (Cancellation Rejected)': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Eligible: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Pending Review': 'bg-amber-50 text-amber-700 border-amber-200',
    'Reported to Deputy Controller': 'bg-amber-50 text-amber-800 border-amber-200',
    'Pending Controller Decision': 'bg-amber-50 text-amber-800 border-amber-200',
    'Resolved by Deputy Controller': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Fee Hold': 'bg-amber-50 text-amber-800 border-amber-200',
    'Not Marked': 'bg-amber-50 text-amber-800 border-amber-200',
    Draft: 'bg-blue-50 text-blue-700 border-blue-200',
    'Not Dispatched': 'bg-slate-100 text-slate-600 border-slate-200',
    'Pending approval': 'bg-amber-50 text-amber-700 border-amber-200',
    'Not Set': 'bg-slate-100 text-slate-600 border-slate-200',
    'Awaiting Controller Approval': 'bg-rose-50 text-rose-700 border-rose-200',
    'Cancellation Requested (Sent to Controller)':
      'bg-rose-50 text-rose-700 border-rose-200 font-semibold',
    Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    'Returned for Revision': 'bg-rose-50 text-rose-700 border-rose-200',
    'Not Usable': 'bg-rose-50 text-rose-700 border-rose-200',
    'Absent (Alert Deputy Controller)':
      'bg-rose-50 text-rose-700 border-rose-200 font-semibold',
    'Paper Cancelled': 'bg-rose-100 text-rose-800 border-rose-300 font-bold',
    Unavailable: 'bg-slate-100 text-slate-700 border-slate-200',
    Inactive: 'bg-slate-100 text-slate-600 border-slate-200'
  };

  const cls = styles[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  const isPositive =
    status.includes('Approved') ||
    status.includes('Published') ||
    (status.includes('Available') && !status.includes('Unavailable')) ||
    status === 'Active' ||
    status.includes('Resolved') ||
    status.includes('Paper Valid');
  const isNegative =
    status.includes('Rejected') ||
    status.includes('Returned') ||
    status.includes('Not Usable') ||
    status.includes('Absent') ||
    status.includes('Cancelled') ||
    status.includes('Cancellation Requested') ||
    status.includes('Awaiting Controller');

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          isPositive ? 'bg-emerald-500' : isNegative ? 'bg-rose-500' : 'bg-amber-500'
        }`}
      />
      <span>{status}</span>
    </span>
  );
}

const levelOfStudent = (student) =>
  student.level ||
  (student.program.startsWith('MPhil') ? 'MPhil' : student.program.startsWith('PhD') ? 'PhD' : student.program.startsWith('MS') ? 'MS' : 'BS');

function StudentRegistry({ students, setStudents, courses, setCourses, showToast }) {
  const PAGE_SIZE = 40;
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('All Departments');
  const [level, setLevel] = useState('All Levels');
  const [page, setPage] = useState(0);
  const [form, setForm] = useState({ name: '', courseCode: courses[0]?.code || '', feeStatus: 'Cleared' });

  // One row per student (a student sits several papers, so the raw list has one row per enrollment)
  const people = useMemo(() => {
    const map = new Map();
    students.forEach((student) => {
      const existing = map.get(student.rollNo);
      if (!existing) {
        map.set(student.rollNo, { ...student, level: levelOfStudent(student), courses: [student.courseCode] });
      } else {
        existing.courses.push(student.courseCode);
        if (student.eligibility !== 'Eligible') {
          existing.eligibility = student.eligibility;
          existing.feeStatus = student.feeStatus;
        }
      }
    });
    return [...map.values()];
  }, [students]);

  const levels = ['BS', 'MS', 'MPhil', 'PhD'];
  const levelCounts = Object.fromEntries(levels.map((item) => [item, people.filter((p) => p.level === item).length]));

  const visibleStudents = people.filter((student) => {
    const matchesDepartment = department === 'All Departments' || student.department === department;
    const matchesLevel = level === 'All Levels' || student.level === level;
    const needle = query.trim().toLowerCase();
    const matchesSearch = !needle || [student.name, student.rollNo, student.courses.join(' '), student.email, student.program]
      .some((value) => value.toLowerCase().includes(needle));
    return matchesDepartment && matchesLevel && matchesSearch;
  });
  const pageCount = Math.max(1, Math.ceil(visibleStudents.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = visibleStudents.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const addStudent = (event) => {
    event.preventDefault();
    const course = courses.find((item) => item.code === form.courseCode);
    if (!course || !form.name.trim()) return;
    const courseStudents = students.filter((item) => item.courseCode === course.code);
    const nextNumber = Math.max(course.studentsCount, courseStudents.length) + 1;
    const rollNo = `${course.rollPrefix}-${String(nextNumber).padStart(3, '0')}`;
    const student = {
      id: `ST-${Date.now()}`,
      rollNo,
      name: form.name.trim(),
      email: `${rollNo.toLowerCase().replaceAll('-', '.')}@student.northern.edu.pk`,
      department: course.department,
      program: course.program,
      level: course.level || levelOfStudent({ program: course.program }),
      semester: course.semester,
      courseCode: course.code,
      feeStatus: form.feeStatus,
      eligibility: form.feeStatus === 'Cleared' ? 'Eligible' : 'Fee Hold'
    };
    setStudents((previous) => [...previous, student]);
    setCourses((previous) => previous.map((item) => item.code === course.code
      ? { ...item, studentsCount: item.studentsCount + 1 }
      : item));
    setForm({ ...form, name: '' });
    showToast(`${student.name} registered in ${course.code}.`, 'success');
  };

  const toggleFeeStatus = (person) => {
    const feeStatus = person.feeStatus === 'Cleared' ? 'Pending' : 'Cleared';
    setStudents((previous) => previous.map((item) => item.rollNo === person.rollNo
      ? { ...item, feeStatus, eligibility: feeStatus === 'Cleared' ? 'Eligible' : 'Fee Hold' }
      : item));
    showToast(`${person.rollNo} exam eligibility updated for all ${person.courses.length} paper${person.courses.length > 1 ? 's' : ''}.`, 'info');
  };

  const eligibleCount = people.filter((student) => student.eligibility === 'Eligible').length;
  const holdCount = people.length - eligibleCount;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Registered Students', value: people.length, color: 'text-slate-900' },
          { label: 'Exam Eligible', value: eligibleCount, color: 'text-emerald-700' },
          { label: 'On Fee Hold', value: holdCount, color: 'text-amber-700' }
        ].map((metric) => (
          <div key={metric.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">{metric.label}</p>
            <p className={`mt-2 text-2xl font-extrabold ${metric.color}`}>{metric.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by study level">
        {['All Levels', ...levels].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => { setLevel(item); setPage(0); }}
            aria-pressed={level === item}
            className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold ${level === item ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
          >
            {item === 'All Levels' ? `All levels (${people.length})` : `${item} (${levelCounts[item]})`}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[320px_1fr] gap-5">
        <form onSubmit={addStudent} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 h-fit">
          <div>
            <h2 className="text-base font-bold text-slate-900">Register Student</h2>
            <p className="mt-1 text-xs text-slate-500">Enroll a student into a course roster and set exam eligibility.</p>
          </div>
          <label className="block text-xs font-semibold text-slate-700">Student name
            <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-1.5 w-full px-3 py-2.5 border text-xs" placeholder="e.g. Amina Shah" />
          </label>
          <label className="block text-xs font-semibold text-slate-700">Course enrollment
            <select value={form.courseCode} onChange={(event) => setForm({ ...form, courseCode: event.target.value })} className="mt-1.5 w-full px-3 py-2.5 border text-xs">
              {courses.map((course) => <option key={course.id} value={course.code}>{course.code} · {course.title} ({course.program})</option>)}
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-700">Fee clearance
            <select value={form.feeStatus} onChange={(event) => setForm({ ...form, feeStatus: event.target.value })} className="mt-1.5 w-full px-3 py-2.5 border text-xs">
              <option value="Cleared">Cleared — eligible</option>
              <option value="Pending">Pending — hold exam access</option>
            </select>
          </label>
          <button type="submit" className="w-full px-4 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold">Add to roster</button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden min-w-0">
          <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-base font-bold text-slate-900">Student Registry</h2><p className="mt-1 text-xs text-slate-500">Search enrollment, papers and exam holds. Fee holds apply to every paper of the student.</p></div>
            <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-bold">{visibleStudents.length} students</span>
          </div>
          <div className="p-4 flex flex-col sm:flex-row gap-2">
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="Search name, roll number, course, programme..." className="flex-1 px-3 py-2 border text-xs" />
            <select value={department} onChange={(event) => { setDepartment(event.target.value); setPage(0); }} className="px-3 py-2 border text-xs">
              <option>All Departments</option>{DEPARTMENTS.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          <div className="overflow-auto max-h-[640px]">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="sticky top-0"><tr><th className="px-4 py-3">Student</th><th className="px-4 py-3">Roll No.</th><th className="px-4 py-3">Level</th><th className="px-4 py-3">Papers</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Exam Eligibility</th><th className="px-4 py-3 text-right">Action</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.map((student) => (
                  <tr key={student.rollNo}>
                    <td className="px-4 py-3"><div className="font-semibold text-slate-900">{student.name}</div><div className="text-[10px] text-slate-500">{student.program} · {student.semester}</div></td>
                    <td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">{student.rollNo}</td>
                    <td className="px-4 py-3 text-slate-700">{student.level}</td>
                    <td className="px-4 py-3 font-bold text-indigo-700">{student.courses.join(', ')}</td>
                    <td className="px-4 py-3 text-slate-600">{student.department}</td>
                    <td className="px-4 py-3"><StatusBadge status={student.eligibility} /></td>
                    <td className="px-4 py-3 text-right"><button type="button" onClick={() => toggleFeeStatus(student)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold">{student.feeStatus === 'Cleared' ? 'Place on hold' : 'Clear hold'}</button></td>
                  </tr>
                ))}
                {visibleStudents.length === 0 && <tr><td colSpan="7" className="p-10 text-center text-slate-500">No students match the current filters.</td></tr>}
              </tbody>
            </table>
          </div>
          {visibleStudents.length > PAGE_SIZE && (
            <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>Showing {safePage * PAGE_SIZE + 1}–{Math.min(visibleStudents.length, (safePage + 1) * PAGE_SIZE)} of {visibleStudents.length}</span>
              <div className="flex gap-2">
                <button type="button" disabled={safePage === 0} onClick={() => setPage(safePage - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold disabled:opacity-40">Previous</button>
                <button type="button" disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold disabled:opacity-40">Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AttendancePortal({ datesheet, students, attendanceByExam, setAttendanceByExam, showToast }) {
  const [examId, setExamId] = useState(datesheet[0]?.id || '');
  const exam = datesheet.find((item) => item.id === examId) || datesheet[0];
  const roster = students.filter((student) => student.courseCode === exam?.courseCode);
  const eligible = roster.filter((student) => student.eligibility === 'Eligible');
  const attendance = attendanceByExam[exam?.id] || {};
  const present = eligible.filter((student) => attendance[student.rollNo] === 'Present').length;
  const absent = eligible.filter((student) => attendance[student.rollNo] === 'Absent').length;
  const unmarked = eligible.length - present - absent;

  const markStudent = (rollNo, status) => setAttendanceByExam((previous) => ({
    ...previous,
    [exam.id]: { ...(previous[exam.id] || {}), [rollNo]: status }
  }));
  const markAllPresent = () => {
    setAttendanceByExam((previous) => ({
      ...previous,
      [exam.id]: { ...(previous[exam.id] || {}), ...Object.fromEntries(eligible.map((student) => [student.rollNo, 'Present'])) }
    }));
    showToast(`All ${eligible.length} eligible students marked present for ${exam.courseCode}.`, 'success');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-[250px]"><h2 className="text-base font-bold text-slate-900">Exam Day Attendance</h2><p className="mt-1 text-xs text-slate-500">Record roll-call for each scheduled paper. Students on fee hold are excluded.</p></div>
        <label className="block min-w-[280px] text-xs font-semibold text-slate-600">Scheduled examination
          <select value={exam?.id || ''} onChange={(event) => setExamId(event.target.value)} className="mt-1.5 w-full px-3 py-2.5 border text-xs">
            {datesheet.map((item) => <option key={item.id} value={item.id}>{item.date} · {item.courseCode} · {item.shift}</option>)}
          </select>
        </label>
        <button type="button" onClick={markAllPresent} disabled={!exam || !eligible.length} className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold">Mark all present</button>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[['Eligible', eligible.length, 'text-slate-900'], ['Present', present, 'text-emerald-700'], ['Absent', absent, 'text-rose-700'], ['Not Marked', unmarked, 'text-amber-700']].map(([label, value, color]) => <div key={label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs"><p className="text-xs text-slate-500">{label}</p><p className={`mt-1 text-xl font-extrabold ${color}`}>{value}</p></div>)}
      </div>
      {exam && <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap justify-between gap-2"><div><h3 className="text-sm font-bold text-slate-900">{exam.courseCode} · {exam.courseTitle}</h3><p className="text-xs text-slate-500">{exam.department} · {exam.program} · {exam.date} · {exam.shift}</p></div><span className="text-xs text-slate-500">{roster.length - eligible.length} student(s) withheld from this exam</span></div>
        <div className="overflow-auto max-h-[600px]"><table className="w-full min-w-[660px] text-left text-xs"><thead className="sticky top-0"><tr><th className="px-4 py-3">Roll No.</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Attendance</th></tr></thead><tbody className="divide-y divide-slate-100">
          {roster.map((student) => {
            const status = student.eligibility === 'Eligible' ? attendance[student.rollNo] || 'Not Marked' : 'Fee Hold';
            return <tr key={student.id}><td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">{student.rollNo}</td><td className="px-4 py-3 font-semibold text-slate-900">{student.name}</td><td className="px-4 py-3"><StatusBadge status={student.eligibility} /></td><td className="px-4 py-3 text-right"><div className="inline-flex gap-1"><button type="button" disabled={student.eligibility !== 'Eligible'} onClick={() => markStudent(student.rollNo, 'Present')} className={`px-3 py-1.5 rounded-lg border font-bold ${status === 'Present' ? 'bg-emerald-700 border-emerald-700 text-white' : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'} disabled:opacity-40`}>Present</button><button type="button" disabled={student.eligibility !== 'Eligible'} onClick={() => markStudent(student.rollNo, 'Absent')} className={`px-3 py-1.5 rounded-lg border font-bold ${status === 'Absent' ? 'bg-rose-700 border-rose-700 text-white' : 'border-rose-200 text-rose-700 hover:bg-rose-50'} disabled:opacity-40`}>Absent</button></div></td></tr>;
          })}
        </tbody></table></div>
      </div>}
    </div>
  );
}

function ResultsPortal({ datesheet, students, resultsByExam, setResultsByExam, attendanceByExam, showToast }) {
  const [examId, setExamId] = useState(datesheet[0]?.id || '');
  const exam = datesheet.find((item) => item.id === examId) || datesheet[0];
  const roster = students.filter((student) => student.courseCode === exam?.courseCode);
  const result = resultsByExam[exam?.id] || { published: false, entries: {} };
  const eligible = roster.filter((student) => student.eligibility === 'Eligible');
  const hasNumericScore = (student) => {
    const score = result.entries[student.rollNo]?.marks;
    return score !== '' && score !== undefined && score !== null && Number.isFinite(Number(score)) && Number(score) >= 0 && Number(score) <= 100;
  };
  const passCount = eligible.filter((student) => {
    const score = result.entries[student.rollNo]?.marks;
    return hasNumericScore(student) && Number(score) >= 50;
  }).length;
  const failCount = eligible.filter((student) => {
    const score = result.entries[student.rollNo]?.marks;
    return hasNumericScore(student) && Number(score) < 50;
  }).length;

  const updateMarks = (student, marks) => setResultsByExam((previous) => ({
    ...previous,
    [exam.id]: {
      ...(previous[exam.id] || { published: false, entries: {} }),
      entries: { ...(previous[exam.id]?.entries || {}), [student.rollNo]: { marks } }
    }
  }));
  const togglePublished = () => {
    const published = !result.published;
    if (published) {
      const incomplete = eligible.filter((student) => {
        if (attendanceByExam[exam.id]?.[student.rollNo] === 'Absent') return false;
        return !hasNumericScore(student);
      });
      if (incomplete.length) {
        showToast(`Enter valid marks for ${incomplete.length} eligible student(s) before publishing.`, 'warning');
        return;
      }
    }
    setResultsByExam((previous) => ({ ...previous, [exam.id]: { ...result, published } }));
    showToast(`${exam.courseCode} results ${published ? 'published' : 'returned to draft'}.`, published ? 'success' : 'info');
  };

  const fillDemoMarks = () => {
    if (!exam || result.published) return;
    const entries = { ...result.entries };
    let filled = 0;
    eligible.forEach((student, index) => {
      if (attendanceByExam[exam.id]?.[student.rollNo] === 'Absent') return;
      entries[student.rollNo] = { marks: 38 + ((index * 13 + exam.courseCode.charCodeAt(exam.courseCode.length - 1) * 7) % 60) };
      filled += 1;
    });
    setResultsByExam((previous) => ({ ...previous, [exam.id]: { ...result, entries } }));
    showToast(`Demo marks filled for ${filled} students of ${exam.courseCode}. Review them, then publish.`, 'info');
  };

  if (!exam) {
    return (
      <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500">
        <strong className="block text-sm text-slate-700">No exams to enter marks for yet</strong>
        Marks are entered paper by paper once the datesheet exists and the papers have been sat.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-end justify-between gap-4">
        <div><h2 className="text-base font-bold text-slate-900">Marks & Result Management</h2><p className="mt-1 text-xs text-slate-500">Enter marks, review outcomes and publish results for a scheduled exam.</p></div>
        <label className="block min-w-[280px] text-xs font-semibold text-slate-600">Examination
          <select value={exam?.id || ''} onChange={(event) => setExamId(event.target.value)} className="mt-1.5 w-full px-3 py-2.5 border text-xs">{[...datesheet].sort((x, y) => x.date.localeCompare(y.date)).map((item) => <option key={item.id} value={item.id}>{item.date} · {item.courseCode} · {item.shift}</option>)}</select>
        </label>
        {exam && !result.published && <button type="button" onClick={fillDemoMarks} className="px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-300 bg-white hover:bg-slate-50 text-slate-700" title="Demo helper: fills sample marks for every eligible student">Fill demo marks</button>}
        {exam && <button type="button" onClick={togglePublished} className={`px-4 py-2.5 rounded-xl text-xs font-bold ${result.published ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-indigo-700 hover:bg-indigo-800 text-white'}`}>{result.published ? 'Return to draft' : 'Publish results'}</button>}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[['Enrolled', roster.length, 'text-slate-900'], ['Eligible', eligible.length, 'text-indigo-700'], ['Passed', passCount, 'text-emerald-700'], ['Failed', failCount, 'text-rose-700'], ['Withheld', roster.length - eligible.length, 'text-amber-700']].map(([label, value, color]) => <div key={label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs"><p className="text-xs text-slate-500">{label}</p><p className={`mt-1 text-xl font-extrabold ${color}`}>{value}</p></div>)}
      </div>
      {exam && <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap justify-between gap-2"><div><h3 className="text-sm font-bold text-slate-900">{exam.courseCode} · {exam.courseTitle}</h3><p className="text-xs text-slate-500">Passing marks: 50 / 100 · Absent students are recorded as AB</p></div><StatusBadge status={result.published ? 'Published' : 'Draft'} /></div>
        <div className="overflow-auto max-h-[600px]"><table className="w-full min-w-[620px] text-left text-xs"><thead className="sticky top-0"><tr><th className="px-4 py-3">Roll No.</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Attendance</th><th className="px-4 py-3">Marks / 100</th><th className="px-4 py-3">Outcome</th></tr></thead><tbody className="divide-y divide-slate-100">
          {roster.map((student) => {
            const attendance = student.eligibility === 'Eligible'
              ? attendanceByExam[exam.id]?.[student.rollNo] || 'Not Marked'
              : 'Fee Hold';
            const rawMarks = result.entries[student.rollNo]?.marks ?? '';
            const absent = attendance === 'Absent';
            const marks = absent || rawMarks === 'AB' ? '' : rawMarks;
            const outcome = student.eligibility !== 'Eligible' ? 'Withheld' : absent ? 'Absent' : marks === '' ? 'Awaiting marks' : Number(marks) >= 50 ? 'Pass' : 'Fail';
            return <tr key={student.id}><td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">{student.rollNo}</td><td className="px-4 py-3 font-semibold text-slate-900">{student.name}</td><td className="px-4 py-3"><StatusBadge status={attendance} /></td><td className="px-4 py-3"><input aria-label={`Marks for ${student.rollNo}`} type="number" min="0" max="100" step="1" disabled={result.published || student.eligibility !== 'Eligible' || absent} value={absent ? '' : marks} placeholder={absent ? 'AB' : '—'} onChange={(event) => updateMarks(student, event.target.value === '' ? '' : Number(event.target.value))} className="w-24 px-2.5 py-2 border text-xs disabled:bg-slate-100" /></td><td className="px-4 py-3"><span className={`px-2 py-1 rounded-full text-[10px] font-bold ${outcome === 'Pass' ? 'bg-emerald-50 text-emerald-700' : outcome === 'Fail' || outcome === 'Absent' ? 'bg-rose-50 text-rose-700' : outcome === 'Withheld' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>{outcome}</span></td></tr>;
          })}
        </tbody></table></div>
      </div>}
    </div>
  );
}

function Modal({ isOpen, onClose, title, subtitle, children }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);
  if (!isOpen) return null;
  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className="modal-card bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <XCircle className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. PORTAL 1: ADMIN PORTAL
// ============================================================================

// Next free id such as RM-15: uses the highest number in use, so deleting never causes a duplicate id.
function nextId(prefix, items, pad = 2) {
  const max = items.reduce((highest, item) => {
    const match = String(item.id).match(/(\d+)$/);
    return match ? Math.max(highest, parseInt(match[1], 10)) : highest;
  }, 0);
  return `${prefix}-${String(max + 1).padStart(pad, '0')}`;
}

function ConfirmDeleteModal({ target, usage, onClose, onConfirm }) {
  if (!target) return null;
  const isRoom = target.kind === 'room';
  const name = target.item.name;
  const blocked = usage.length > 0;
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={blocked ? `Cannot delete "${name}" yet` : `Delete ${isRoom ? 'room' : 'teacher'} "${name}"?`}
      subtitle={blocked ? 'It is still in use somewhere in the exam cycle' : 'This removes the record permanently'}
    >
      {blocked ? (
        <div className="space-y-4">
          <ul className="space-y-2 text-xs text-slate-700">
            {usage.map((line) => (
              <li key={line} className="flex gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">{line}</li>
            ))}
          </ul>
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer">Understood</button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            {isRoom
              ? `${name} (${target.item.capacity} seats) will no longer appear in the datesheet and seating tools.`
              : `${name} (${target.item.designation}, ${target.item.department}) will be removed from the faculty list and from the HOD invigilation pool. Their portal login, if they have one, is managed separately under Accounts & Passwords.`}
            {' '}This cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
            <button type="button" onClick={onConfirm} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer">
              Yes, delete {isRoom ? 'room' : 'teacher'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function AdminPortal({
  activeTab,
  rooms,
  setRooms,
  teachers,
  setTeachers,
  courses,
  setCourses,
  students,
  setStudents,
  accounts,
  setAccounts,
  permissions,
  setPermissions,
  datesheet,
  seatingPlan,
  showToast
}) {
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [roomForm, setRoomForm] = useState({
    name: '',
    block: 'Academic Block I',
    rows: 4,
    cols: 5,
    isAvailable: true,
    unavailableReason: ''
  });
  const [unavailableModalRoom, setUnavailableModalRoom] = useState(null);
  const [unavailableReasonInput, setUnavailableReasonInput] = useState('');

  const [teacherQuery, setTeacherQuery] = useState('');
  const [teacherDesig, setTeacherDesig] = useState('All');
  const [teacherDept, setTeacherDept] = useState('All');
  const [teacherForm, setTeacherForm] = useState({
    empId: '',
    name: '',
    email: '',
    department: 'Computer Science',
    designation: 'Lecturer'
  });

  const [courseForm, setCourseForm] = useState({
    code: '',
    title: '',
    department: 'Computer Science',
    program: 'BSCS',
    semester: '5th Semester',
    studentsCount: 20
  });

  const [resetAccountModal, setResetAccountModal] = useState(null);
  const [accountFormOpen, setAccountFormOpen] = useState(false);
  const [accountForm, setAccountForm] = useState({ name: '', email: '', role: 'DEPUTY', department: 'Computer Science' });

  if (activeTab === 'students') {
    return <StudentRegistry students={students} setStudents={setStudents} courses={courses} setCourses={setCourses} showToast={showToast} />;
  }

  const handleAddRoom = (e) => {
    e.preventDefault();
    if (!roomForm.name.trim()) return;
    if (!roomForm.isAvailable && !roomForm.unavailableReason.trim()) {
      showToast('Please specify why this room cannot be used for exams.', 'error');
      return;
    }
    const rows = Math.max(2, Math.min(8, Number(roomForm.rows) || 4));
    const cols = Math.max(2, Math.min(8, Number(roomForm.cols) || 5));
    const newRoom = {
      id: nextId('RM', rooms),
      name: roomForm.name.trim(),
      block: roomForm.block.trim() || 'Academic Block I',
      rows,
      cols,
      capacity: rows * cols,
      isAvailable: roomForm.isAvailable,
      unavailableReason: roomForm.isAvailable ? '' : roomForm.unavailableReason.trim()
    };
    setRooms((prev) => [...prev, newRoom]);
    setRoomForm({
      name: '',
      block: 'Academic Block I',
      rows: 4,
      cols: 5,
      isAvailable: true,
      unavailableReason: ''
    });
    showToast(
      `Room "${newRoom.name}" (${newRoom.capacity} seats) registered as ${
        newRoom.isAvailable ? 'Available for Exam' : 'Not Usable'
      }.`,
      'success'
    );
  };

  const handleToggleRoomAvailability = (room) => {
    if (room.isAvailable) {
      setUnavailableModalRoom(room);
      setUnavailableReasonInput('');
    } else {
      setRooms((prev) =>
        prev.map((r) =>
          r.id === room.id ? { ...r, isAvailable: true, unavailableReason: '' } : r
        )
      );
      showToast(`${room.name} is now marked Available for Exams.`, 'success');
    }
  };

  const confirmMarkRoomUnavailable = (e) => {
    e.preventDefault();
    if (!unavailableModalRoom || !unavailableReasonInput.trim()) return;
    setRooms((prev) =>
      prev.map((r) =>
        r.id === unavailableModalRoom.id
          ? {
              ...r,
              isAvailable: false,
              unavailableReason: unavailableReasonInput.trim()
            }
          : r
      )
    );
    showToast(
      `${unavailableModalRoom.name} marked Not Usable for exams. Excluded from Deputy Controller seating.`,
      'warning'
    );
    setUnavailableModalRoom(null);
    setUnavailableReasonInput('');
  };

  const handleAddTeacher = (e) => {
    e.preventDefault();
    if (!teacherForm.name.trim() || !teacherForm.empId.trim()) return;
    const created = {
      id: nextId('TCH', teachers),
      empId: teacherForm.empId.trim(),
      name: teacherForm.name.trim(),
      email:
        teacherForm.email.trim() ||
        `${teacherForm.empId.toLowerCase()}@northern.edu.pk`,
      department: teacherForm.department,
      designation: teacherForm.designation,
      invigilationStatus: 'Available for Invigilation'
    };
    setTeachers((prev) => [...prev, created]);
    setTeacherForm({
      empId: '',
      name: '',
      email: '',
      department: 'Computer Science',
      designation: 'Lecturer'
    });
    showToast(
      `Teacher ${created.name} added to ${created.department} and to the HOD invigilation pool.`,
      'success'
    );
  };

  const getDeleteUsage = (target) => {
    if (!target) return [];
    const lines = [];
    if (target.kind === 'room') {
      const papers = datesheet.filter((d) => d.roomId === target.item.id);
      if (papers.length > 0) {
        const sample = papers.slice(0, 4).map((p) => p.courseCode).join(', ');
        lines.push(`${papers.length} scheduled paper${papers.length > 1 ? 's use' : ' uses'} this hall (${sample}${papers.length > 4 ? ', …' : ''}). Ask the Deputy Controller to move ${papers.length > 1 ? 'them' : 'it'} to another hall first.`);
      }
      if (seatingPlan.roomAllocations.some((a) => a.roomId === target.item.id)) {
        lines.push(`The current seating plan for ${seatingPlan.date} uses this hall. Regenerate the seating plan without it first.`);
      }
    } else {
      const duties = seatingPlan.roomAllocations.filter((a) => a.invigilatorId === target.item.id);
      if (duties.length > 0) {
        lines.push(`${target.item.name} is the invigilator for ${duties.map((a) => a.roomName).join(', ')} in the current seating plan. Replace the invigilator first.`);
      }
    }
    return lines;
  };

  const confirmDelete = () => {
    if (!deleteTarget || getDeleteUsage(deleteTarget).length > 0) return;
    const { kind, item } = deleteTarget;
    if (kind === 'room') {
      setRooms((prev) => prev.filter((r) => r.id !== item.id));
      showToast(`Room "${item.name}" deleted.`, 'warning');
    } else {
      setTeachers((prev) => prev.filter((t) => t.id !== item.id));
      showToast(`Teacher ${item.name} deleted from the faculty list.`, 'warning');
    }
    setDeleteTarget(null);
  };

  const handleAddCourse = (e) => {
    e.preventDefault();
    if (!courseForm.code.trim() || !courseForm.title.trim()) return;
    const courseCode = courseForm.code.trim().toUpperCase();
    if (courses.some((course) => course.code.toUpperCase() === courseCode)) {
      showToast(`${courseCode} already exists in the course catalog.`, 'error');
      return;
    }
    const deptPrefix =
      courseForm.department === 'Computer Science'
        ? 'NU-23-CS'
        : courseForm.department === 'Electrical Engineering'
        ? 'NU-24-EE'
        : 'NU-24-ME';
    const created = {
      id: nextId('CRS', courses),
      code: courseCode,
      title: courseForm.title.trim(),
      department: courseForm.department,
      program: courseForm.program.trim().toUpperCase() || 'BSCS',
      semester: courseForm.semester,
      studentsCount: Math.max(5, Number(courseForm.studentsCount) || 20),
      rollPrefix: deptPrefix
    };
    setCourses((prev) => [...prev, created]);
    setStudents((prev) => [
      ...prev,
      ...Array.from({ length: created.studentsCount }, (_, index) => {
        const number = index + 1;
        const feeStatus = number % 19 === 0 ? 'Pending' : 'Cleared';
        const rollNo = `${created.rollPrefix}-${String(number).padStart(3, '0')}`;
        return {
          id: `ST-${created.id}-${String(number).padStart(3, '0')}`,
          rollNo,
          name: STUDENT_NAMES[(index + courses.length * 3) % STUDENT_NAMES.length],
          email: `${rollNo.toLowerCase().replaceAll('-', '.')}@student.northern.edu.pk`,
          department: created.department,
          program: created.program,
          semester: created.semester,
          courseCode: created.code,
          feeStatus,
          eligibility: feeStatus === 'Cleared' ? 'Eligible' : 'Fee Hold'
        };
      })
    ]);
    setCourseForm({
      code: '',
      title: '',
      department: 'Computer Science',
      program: 'BSCS',
      semester: '5th Semester',
      studentsCount: 20
    });
    showToast(
      `Course ${created.code} (${created.title}) added to Deputy Controller's Datesheet Builder!`,
      'success'
    );
  };

  const handleToggleAccountActive = (acc) => {
    setAccounts((prev) =>
      prev.map((a) => (a.id === acc.id ? { ...a, isActive: !a.isActive, status: undefined } : a))
    );
    showToast(
      acc.status === 'Pending approval'
        ? `Account for ${acc.name} approved. They can sign in now.`
        : `Account for ${acc.name} ${acc.isActive ? 'De-Activated' : 'Activated'}.`,
      acc.isActive ? 'warning' : 'success'
    );
  };

  const openPasswordReset = (acc) => {
    const token = `NU-${Math.random().toString(36).slice(2, 8).toUpperCase()}#${Math.floor(10 + Math.random() * 89)}`;
    setResetAccountModal({ ...acc, token });
  };

  const handleConfirmPasswordReset = () => {
    if (!resetAccountModal) return;
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === resetAccountModal.id
          ? { ...a, password: resetAccountModal.token, mustChange: true, resetRequested: false, lastReset: 'Just now' }
          : a
      )
    );
    showToast(
      `Temporary password set for ${resetAccountModal.name}. They must choose a new one at their next login.`,
      'success'
    );
    setResetAccountModal(null);
  };

  const handleCreateAccount = (e) => {
    e.preventDefault();
    const email = accountForm.email.trim().toLowerCase();
    if (!accountForm.name.trim() || !email) return;
    if (accounts.some((a) => a.email.toLowerCase() === email)) {
      showToast('An account with this email already exists.', 'error');
      return;
    }
    const token = `NU-${Math.random().toString(36).slice(2, 8).toUpperCase()}#${Math.floor(10 + Math.random() * 89)}`;
    const department = accountForm.role === 'HOD' ? accountForm.department : ROLES[accountForm.role].defaultDepartment;
    setAccounts((prev) => [
      ...prev,
      {
        id: nextId('ACC', prev),
        name: accountForm.name.trim(),
        email,
        role: accountForm.role,
        department,
        isActive: true,
        lastReset: 'Just now',
        password: token,
        mustChange: true
      }
    ]);
    setAccountForm({ name: '', email: '', role: 'DEPUTY', department: 'Computer Science' });
    setAccountFormOpen(false);
    showToast(`Account created for ${accountForm.name.trim()}. Temporary password: ${token} (they must change it at first login).`, 'success');
  };

  const togglePermission = (roleKey, tableId, permType) => {
    setPermissions((prev) => {
      const current = prev[roleKey][tableId] || [];
      const exists = current.includes(permType);
      const updated = exists
        ? current.filter((p) => p !== permType)
        : [...current, permType];
      return {
        ...prev,
        [roleKey]: {
          ...prev[roleKey],
          [tableId]: updated
        }
      };
    });
  };

  // TAB 1: Room Management & Exam Availability
  if (activeTab === 'rooms') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs h-fit">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="p-2 rounded-xl bg-purple-100 text-purple-700">
              <DoorOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Add New Exam Room</h2>
              <p className="text-xs text-slate-500">Define dimensions &amp; exam eligibility</p>
            </div>
          </div>

          <form onSubmit={handleAddRoom} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Room / Hall Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g., CS Lab 3 or Hall C"
                value={roomForm.name}
                onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Building / Block
              </label>
              <input
                type="text"
                required
                value={roomForm.block}
                onChange={(e) => setRoomForm({ ...roomForm, block: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Desk Rows
                </label>
                <input
                  type="number"
                  min={2}
                  max={8}
                  value={roomForm.rows}
                  onChange={(e) => setRoomForm({ ...roomForm, rows: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Desk Columns
                </label>
                <input
                  type="number"
                  min={2}
                  max={8}
                  value={roomForm.cols}
                  onChange={(e) => setRoomForm({ ...roomForm, cols: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Initial Exam Availability Status
              </label>
              <select
                value={roomForm.isAvailable ? 'YES' : 'NO'}
                onChange={(e) =>
                  setRoomForm({ ...roomForm, isAvailable: e.target.value === 'YES' })
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
              >
                <option value="YES">Available for Exam</option>
                <option value="NO">Not Usable for Exam</option>
              </select>
            </div>

            {!roomForm.isAvailable && (
              <div>
                <label className="block text-xs font-semibold text-rose-700 mb-1">
                  Reason Room Cannot Be Used
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Furniture repair / Lab practicals"
                  value={roomForm.unavailableReason}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, unavailableReason: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Save Room to System</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                University Examination Rooms ({rooms.length})
              </h2>
              <p className="text-xs text-slate-500">
                Only rooms marked <strong>Available for Exam</strong> appear in Deputy Controller datesheet &amp; seating tools.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              {rooms.filter((r) => r.isAvailable).length} Usable •{' '}
              {rooms.filter((r) => !r.isAvailable).length} Blocked
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {rooms.map((room) => (
              <div
                key={room.id}
                className={`p-5 flex flex-wrap items-center justify-between gap-4 ${
                  !room.isAvailable ? 'bg-rose-50/40' : 'hover:bg-slate-50/70'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-bold text-slate-900">{room.name}</span>
                    <StatusBadge
                      status={room.isAvailable ? 'Available for Exam' : 'Not Usable'}
                    />
                  </div>
                  <div className="text-xs text-slate-600">
                    {room.block} • Grid: <strong>{room.rows}×{room.cols}</strong> ({room.capacity}{' '}
                    Candidates)
                  </div>
                  {!room.isAvailable && room.unavailableReason && (
                    <div className="text-xs font-medium text-rose-700">
                      Blocked Reason: {room.unavailableReason}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleRoomAvailability(room)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                    room.isAvailable
                      ? 'bg-white border-rose-200 text-rose-700 hover:bg-rose-50'
                      : 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  {room.isAvailable
                    ? 'Mark Not Usable for Exam'
                    : 'Mark Available for Exam'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ kind: 'room', item: room })}
                  aria-label={`Delete room ${room.name}`}
                  className="px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-slate-600 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <Modal
          isOpen={Boolean(unavailableModalRoom)}
          onClose={() => setUnavailableModalRoom(null)}
          title={`Mark "${unavailableModalRoom?.name}" Not Usable for Exams`}
          subtitle="Provide a reason so the Deputy Controller knows why this room is excluded"
        >
          <form onSubmit={confirmMarkRoomUnavailable} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Unavailability Reason
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Network cabling upgrade / Convocation setup"
                value={unavailableReasonInput}
                onChange={(e) => setUnavailableReasonInput(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUnavailableModalRoom(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Block Room
              </button>
            </div>
          </form>
        </Modal>

        <ConfirmDeleteModal
          target={deleteTarget}
          usage={getDeleteUsage(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      </div>
    );
  }

  // TAB 2: Teacher Management
  if (activeTab === 'teachers') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs h-fit">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="p-2 rounded-xl bg-purple-100 text-purple-700">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Register New Teacher</h2>
              <p className="text-xs text-slate-500">Syncs automatically with HOD portal</p>
            </div>
          </div>

          <form onSubmit={handleAddTeacher} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Employee ID
              </label>
              <input
                type="text"
                required
                placeholder="e.g., NU-FAC-109"
                value={teacherForm.empId}
                onChange={(e) => setTeacherForm({ ...teacherForm, empId: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Dr. Imran Khan"
                value={teacherForm.name}
                onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                University Email
              </label>
              <input
                type="email"
                required
                placeholder="imran.cs@northern.edu.pk"
                value={teacherForm.email}
                onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Department
              </label>
              <select
                value={teacherForm.department}
                onChange={(e) =>
                  setTeacherForm({ ...teacherForm, department: e.target.value })
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Designation
              </label>
              <select
                value={teacherForm.designation}
                onChange={(e) =>
                  setTeacherForm({ ...teacherForm, designation: e.target.value })
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
              >
                {DESIGNATIONS.map((designation) => (
                  <option key={designation} value={designation}>{designation}</option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Teacher to Faculty</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden min-w-0">
          <div className="p-5 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              Registered University Faculty ({teachers.length})
            </h2>
            <p className="text-xs text-slate-500">
              Department HODs manage invigilation availability for their registered teachers
            </p>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter by designation">
              {['All', ...DESIGNATIONS.filter((d) => teachers.some((t) => t.designation === d))].map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={teacherDesig === d}
                  onClick={() => setTeacherDesig(d)}
                  className={`px-3 py-1 rounded-full border text-xs font-semibold ${teacherDesig === d ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
                >
                  {d === 'All' ? `All (${teachers.length})` : `${d} (${teachers.filter((t) => t.designation === d).length})`}
                </button>
              ))}
            </div>
          </div>
          <div className="p-4 flex flex-col sm:flex-row gap-2 border-b border-slate-100">
            <input
              value={teacherQuery}
              onChange={(e) => setTeacherQuery(e.target.value)}
              placeholder="Search name, employee ID or email..."
              aria-label="Search faculty"
              className="flex-1 px-3 py-2 border text-xs"
            />
            <select value={teacherDept} onChange={(e) => setTeacherDept(e.target.value)} aria-label="Filter by department" className="px-3 py-2 border text-xs">
              <option value="All">All departments</option>
              {[...new Set(teachers.map((t) => t.department))].map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div className="overflow-auto max-h-[640px]">
            <table className="w-full min-w-[800px] text-left border-collapse text-xs">
              <thead className="sticky top-0">
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Emp ID</th>
                  <th className="py-3 px-4">Faculty Member</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Designation</th>
                  <th className="py-3 px-4">HOD Invigilation Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teachers
                  .filter((t) => (teacherDesig === 'All' || t.designation === teacherDesig)
                    && (teacherDept === 'All' || t.department === teacherDept)
                    && (!teacherQuery.trim() || [t.name, t.empId, t.email].some((v) => v.toLowerCase().includes(teacherQuery.trim().toLowerCase()))))
                  .sort((x, y) => {
                    const rx = DESIGNATIONS.indexOf(x.designation);
                    const ry = DESIGNATIONS.indexOf(y.designation);
                    return (rx === -1 ? 99 : rx) - (ry === -1 ? 99 : ry) || x.name.localeCompare(y.name);
                  })
                  .map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-700 whitespace-nowrap">
                      {t.empId}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{t.name}</div>
                      <div className="text-slate-500">{t.email}</div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">{t.department}</td>
                    <td className="py-3.5 px-4 text-slate-600">{t.designation}</td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={t.invigilationStatus} />
                      {t.invigilationNote && <div className="mt-1 text-[11px] text-slate-500">{t.invigilationNote}</div>}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'teacher', item: t })}
                        aria-label={`Delete teacher ${t.name}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <ConfirmDeleteModal
          target={deleteTarget}
          usage={getDeleteUsage(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      </div>
    );
  }

  // TAB 3: Course Management
  if (activeTab === 'courses') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs h-fit">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="p-2 rounded-xl bg-purple-100 text-purple-700">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Add New Course</h2>
              <p className="text-xs text-slate-500">
                Appears immediately in Datesheet Builder
              </p>
            </div>
          </div>

          <form onSubmit={handleAddCourse} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Course Code
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., CS-412"
                  value={courseForm.code}
                  onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono uppercase rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Enrolled Students
                </label>
                <input
                  type="number"
                  min={5}
                  max={150}
                  required
                  value={courseForm.studentsCount}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, studentsCount: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Course Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Artificial Intelligence"
                value={courseForm.title}
                onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Department
                </label>
                <select
                  value={courseForm.department}
                  onChange={(e) => {
                    const dept = e.target.value;
                    const prog =
                      dept === 'Computer Science'
                        ? 'BSCS'
                        : dept === 'Electrical Engineering'
                        ? 'BSEE'
                        : 'BSME';
                    setCourseForm({ ...courseForm, department: dept, program: prog });
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Program
                </label>
                <input
                  type="text"
                  required
                  placeholder="BSCS / BSEE / BSME"
                  value={courseForm.program}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, program: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs uppercase rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Semester
              </label>
              <select
                value={courseForm.semester}
                onChange={(e) =>
                  setCourseForm({ ...courseForm, semester: e.target.value })
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {[
                  '1st Semester',
                  '2nd Semester',
                  '3rd Semester',
                  '4th Semester',
                  '5th Semester',
                  '6th Semester',
                  '7th Semester',
                  '8th Semester'
                ].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Course to Catalog</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              Examination Course Catalog ({courses.length} Courses)
            </h2>
            <p className="text-xs text-slate-500">
              Available for scheduling by the Deputy Controller
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Course Title</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Program &amp; Sem</th>
                  <th className="py-3 px-4 text-right">Enrolled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-mono font-bold text-purple-700">
                      {c.code}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{c.title}</td>
                    <td className="py-3.5 px-4 text-slate-700">{c.department}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {c.program} • {c.semester}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-800">
                      {c.studentsCount} Students
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // TAB 4: Account & Password Management
  if (activeTab === 'accounts') {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Portal Staff Accounts &amp; Password Control
            </h2>
            <p className="text-xs text-slate-500">
              Everyone signs in with their own email and password. Approve sign-up requests, create accounts and reset passwords here.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAccountFormOpen((open) => !open)}
            className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{accountFormOpen ? 'Close form' : 'Add portal account'}</span>
          </button>
        </div>

        {accountFormOpen && (
          <form onSubmit={handleCreateAccount} className="p-5 border-b border-slate-100 bg-slate-50/60 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <label className="block text-xs font-semibold text-slate-700">Full name
              <input required value={accountForm.name} onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-300" placeholder="e.g. Dr. Amina Shah" />
            </label>
            <label className="block text-xs font-semibold text-slate-700">University email
              <input required type="email" value={accountForm.email} onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-300" placeholder="name@northern.edu.pk" />
            </label>
            <label className="block text-xs font-semibold text-slate-700">Portal role
              <select value={accountForm.role} onChange={(e) => setAccountForm({ ...accountForm, role: e.target.value })} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white">
                {Object.values(ROLES).map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
              </select>
            </label>
            {accountForm.role === 'HOD' ? (
              <label className="block text-xs font-semibold text-slate-700">Department
                <select value={accountForm.department} onChange={(e) => setAccountForm({ ...accountForm, department: e.target.value })} className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white">
                  {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
                </select>
              </label>
            ) : <span className="hidden md:block" />}
            <p className="md:col-span-3 text-[11px] text-slate-500">A temporary password is generated. The person must choose their own at the first login.</p>
            <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer">Create account</button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Portal Role</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4">Last Password Reset</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...accounts].sort((x, y) => Number(y.status === 'Pending approval') - Number(x.status === 'Pending approval')).map((acc) => {
                const roleMeta = ROLES[acc.role] || ROLES.HOD;
                return (
                  <tr key={acc.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{acc.name}</div>
                      <div className="text-slate-500">{acc.email}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${roleMeta.badgeColor}`}
                      >
                        {roleMeta.shortLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{acc.department}</td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={acc.status === 'Pending approval' ? 'Pending approval' : acc.isActive ? 'Active' : 'Inactive'} />
                      {acc.resetRequested && <div className="mt-1 text-[11px] font-semibold text-rose-700">Password reset requested</div>}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {acc.lastReset}
                      {acc.mustChange && <div className="text-[11px] text-amber-700">Temporary password active</div>}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openPasswordReset(acc)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-purple-600" />
                          <span>Reset Password</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleAccountActive(acc)}
                          className={`px-3 py-1.5 rounded-lg font-semibold border cursor-pointer ${
                            acc.isActive
                              ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          {acc.status === 'Pending approval' ? 'Approve' : acc.isActive ? 'De-Activate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <Modal
          isOpen={Boolean(resetAccountModal)}
          onClose={() => setResetAccountModal(null)}
          title="Reset Portal Account Password"
          subtitle={`Set a one-time temporary password for ${resetAccountModal?.name}. They choose a new one at login.`}
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div>
                <strong>Account Email:</strong> {resetAccountModal?.email}
              </div>
              <div>
                <strong>Temporary Token:</strong>{' '}
                <span className="font-mono font-bold text-purple-700">{resetAccountModal?.token}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetAccountModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPasswordReset}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold cursor-pointer"
              >
                Issue Temporary Password
              </button>
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  // TAB 5: Live Database Permissions Matrix (RBAC)
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="p-5 border-b border-slate-100">
        <h2 className="text-base font-bold text-slate-900">
          Role-Based Database Access Control Matrix (Live RBAC)
        </h2>
        <p className="text-xs text-slate-500">
          Toggle table-level <strong>READ / WRITE / APPROVE</strong> permissions per role. Changes update the top <strong>DB Scope</strong> inspector across all portals immediately.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Database Table</th>
              {Object.values(ROLES).map((r) => (
                <th key={r.key} className="py-3 px-4">
                  {r.shortLabel}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {DB_TABLES.map((tbl) => (
              <tr key={tbl.id} className="hover:bg-slate-50/70">
                <td className="py-3.5 px-4">
                  <div className="font-mono font-bold text-slate-900">{tbl.name}</div>
                  <div className="text-[11px] text-slate-500">{tbl.description}</div>
                </td>
                {Object.keys(ROLES).map((roleKey) => {
                  const activePerms = permissions[roleKey]?.[tbl.id] || [];
                  return (
                    <td key={roleKey} className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {['READ', 'WRITE', 'APPROVE'].map((p) => {
                          const hasPerm = activePerms.includes(p);
                          return (
                            <button
                              key={p}
                              type="button"
                              onClick={() => togglePermission(roleKey, tbl.id, p)}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                                hasPerm
                                  ? p === 'APPROVE'
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : p === 'WRITE'
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'bg-slate-800 text-white border-slate-800'
                                  : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-600'
                              }`}
                            >
                              {p}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 5. PORTAL 2: CONTROLLER OF EXAMINATIONS PORTAL
// ============================================================================

function ControllerPortal({
  activeTab,
  setActiveTab,
  examConfig,
  setExamConfig,
  datesheet,
  deptReviews,
  datesheetRequestedForController,
  setDatesheetRequestedForController,
  datesheetPublished,
  setDatesheetPublished,
  datesheetReturnRemark,
  setDatesheetReturnRemark,
  seatingPlan,
  setSeatingPlan,
  teachers,
  students,
  resultsByExam,
  setResultsByExam,
  attendanceByExam,
  ufmCases,
  setUfmCases,
  courses,
  showToast
}) {
  const [configDraft, setConfigDraft] = useState(examConfig);
  const [selectedSeatingRoomIdx, setSelectedSeatingRoomIdx] = useState(0);
  const [returnModalType, setReturnModalType] = useState(null);
  const [returnRemarkInput, setReturnRemarkInput] = useState('');
  const [ufmRemarks, setUfmRemarks] = useState({});

  const pendingDatesheetApproval = datesheetRequestedForController && !datesheetPublished;
  const pendingUfmRequests = ufmCases.filter(
    (u) => u.status === 'Cancellation Requested (Sent to Controller)'
  );
  const hasRedAlert =
    pendingDatesheetApproval || pendingUfmRequests.length > 0;

  const controllerVisibleUfmCases = ufmCases.filter(
    (u) => u.status !== 'Reported to Deputy Controller'
  );

  const handleSaveExamConfig = (e) => {
    e.preventDefault();
    if (!configDraft.session.trim()) return;
    if (configDraft.endDate < configDraft.startDate) {
      showToast('The end date must be on or after the start date.', 'error');
      return;
    }
    const next = { ...configDraft, session: configDraft.session.trim(), configured: true };
    const outside = datesheet.filter((d) => d.date < next.startDate || d.date > next.endDate).length;
    setExamConfig(next);
    showToast(
      outside > 0
        ? `Term saved, but ${outside} paper(s) now fall outside the window. Ask the Deputy Controller to regenerate the datesheet.`
        : examConfig.configured
        ? `Term updated: ${next.session}, ${next.examType} (${next.startDate} to ${next.endDate}).`
        : `Term set: ${next.session}, ${next.examType} (${next.startDate} to ${next.endDate}). The Deputy Controller can now generate the datesheet.`,
      outside > 0 ? 'warning' : 'success'
    );
  };

  const handleApproveDatesheet = () => {
    setDatesheetPublished(true);
    setDatesheetReturnRemark('');
    showToast('Official Final Datesheet Approved & Published!', 'success');
  };

  const handleConfirmReturnWithRemarks = (e) => {
    e.preventDefault();
    if (!returnRemarkInput.trim()) return;
    if (returnModalType === 'DATESHEET') {
      setDatesheetRequestedForController(false);
      setDatesheetPublished(false);
      setDatesheetReturnRemark(returnRemarkInput.trim());
      showToast('Final Datesheet returned to Deputy Controller with remarks.', 'warning');
    }
    setReturnModalType(null);
    setReturnRemarkInput('');
  };

  const handleControllerUfmDecision = (ufm, decision) => {
    const remarks = (ufmRemarks[ufm.id] || '').trim();
    if (!remarks) {
      showToast('Please write your remarks before deciding. The Deputy Controller and the HODs will see the reason.', 'error');
      return;
    }
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
    const isCancelled = decision === 'CANCEL';
    setUfmCases((prev) =>
      prev.map((item) =>
        item.id === ufm.id
          ? {
              ...item,
              status: isCancelled
                ? 'Paper Cancelled'
                : 'Cancellation Rejected (Paper Valid)',
              paperDecision: isCancelled
                ? 'Paper Cancelled'
                : 'Paper Valid (Cancellation Rejected)',
              controllerRemarks: remarks,
              handledBy: 'CONTROLLER',
              decidedAt: `Today, ${timestamp}`
            }
          : item
      )
    );
    setUfmRemarks((prev) => {
      const next = { ...prev };
      delete next[ufm.id];
      return next;
    });
    showToast(
      isCancelled
        ? `APPROVED: ${ufm.studentName} (${ufm.regNo}) paper CANCELLED by Controller of Examinations. Remarks recorded.`
        : `REJECTED CANCELLATION: ${ufm.studentName} (${ufm.regNo}) paper upheld as VALID. Remarks recorded.`,
      isCancelled ? 'error' : 'success'
    );
  };

  return (
    <div className="space-y-6">
      {/* PULSING RED INDICATION BANNER WHEN DEPUTY CONTROLLER REQUESTS APPROVAL */}
      {hasRedAlert && (
        <div className="rounded-2xl bg-rose-600 text-white p-5 shadow-lg shadow-rose-950/20 border-2 border-rose-400 animate-pulse">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-white/20 shrink-0">
                <Bell className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-white text-rose-700 text-[10px] font-extrabold uppercase tracking-wider">
                    Controller Action Required • Deputy Controller Request(s)
                  </span>
                </div>
                <h3 className="text-base font-bold mt-1">
                  {pendingDatesheetApproval && pendingUfmRequests.length > 0
                    ? 'Pending Approval & Major Cheating Cases from the Deputy Controller:'
                    : pendingDatesheetApproval
                    ? 'Pending Approval from the Deputy Controller:'
                    : 'Major Cheating Cases Sent by the Deputy Controller:'}
                </h3>
                <ul className="text-xs text-rose-100 mt-1 space-y-0.5 list-disc list-inside">
                  {pendingDatesheetApproval && (
                    <li>
                      <strong>Finalize Examination Datesheet</strong> ({examConfig.examType}) — All
                      HODs approved; awaiting Controller sign-off.
                    </li>
                  )}
                  {pendingUfmRequests.length > 0 && (
                    <li>
                      <strong>
                        {pendingUfmRequests.length} Paper Cancellation Request(s)
                      </strong>{' '}
                      — Major cheating cases sent by the Deputy Controller (with his remarks)
                      waiting for your verdict.
                    </li>
                  )}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {pendingDatesheetApproval && (
                <button
                  type="button"
                  onClick={() => setActiveTab('datesheet')}
                  className="px-3.5 py-2 rounded-xl bg-white text-rose-700 hover:bg-rose-50 text-xs font-bold shadow-xs cursor-pointer"
                >
                  Review Datesheet →
                </button>
              )}
              {pendingUfmRequests.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('ufm')}
                  className="px-3.5 py-2 rounded-xl bg-amber-300 text-slate-950 hover:bg-amber-200 text-xs font-bold shadow-xs cursor-pointer"
                >
                  Decide Paper Cancellation ({pendingUfmRequests.length}) →
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Daily Seating Plan Review & Approval */}
      {activeTab === 'seating' && seatingPlan.roomAllocations.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500">
          <strong className="block text-sm text-slate-700">No seating plan to review yet</strong>
          The Deputy Controller generates the seating plan for an exam day after you publish the datesheet, and publishes it directly. Published plans appear here for your information; no approval is needed from you.
        </div>
      )}

      {activeTab === 'seating' && seatingPlan.roomAllocations.length > 0 && (
        <div className="space-y-6">
          <div
            className={`rounded-2xl p-5 border flex flex-wrap items-center justify-between gap-4 ${
              seatingPlan.published
                ? 'bg-emerald-50/80 border-emerald-200'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold text-slate-900">
                  Daily Seating Plan — {seatingPlan.date} ({seatingPlan.shift})
                </h2>
                <StatusBadge
                  status={seatingPlan.published ? 'Published' : 'Draft'}
                />
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Rooms Used: <strong>{seatingPlan.roomAllocations.length}</strong> • Total Seated
                Candidates: <strong>{seatingPlan.totalCandidatesToSeat}</strong> • Anti-Cheating
                Column Interleaving Active
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {seatingPlan.published
                  ? `Published by the Deputy Controller (${seatingPlan.publishedAt}). View only: no Controller approval is needed for seating plans.`
                  : 'The Deputy Controller is still preparing this plan. He publishes it himself, so nothing is waiting for you.'}
              </p>
            </div>
          </div>

          {seatingPlan.roomAllocations.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {seatingPlan.roomAllocations.map((alloc, idx) => (
                    <button
                      key={alloc.roomId}
                      type="button"
                      onClick={() => setSelectedSeatingRoomIdx(idx)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                        selectedSeatingRoomIdx === idx
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {alloc.roomName} ({alloc.seatedCount}/{alloc.capacity})
                    </button>
                  ))}
                </div>

                {(() => {
                  const activeRoom =
                    seatingPlan.roomAllocations[selectedSeatingRoomIdx] ||
                    seatingPlan.roomAllocations[0];
                  const invig = teachers.find((t) => t.id === activeRoom?.invigilatorId);
                  return (
                    <div className="text-xs text-slate-600">
                      Assigned Invigilator:{' '}
                      <strong className="text-slate-900">
                        {invig ? `${invig.name} (${invig.department})` : 'Unassigned'}
                      </strong>
                    </div>
                  );
                })()}
              </div>

              {(() => {
                const activeRoom =
                  seatingPlan.roomAllocations[selectedSeatingRoomIdx] ||
                  seatingPlan.roomAllocations[0];
                if (!activeRoom) return null;
                return (
                  <div className="overflow-x-auto">
                    <div className="min-w-[600px] space-y-2">
                      <div className="text-center py-1.5 rounded-lg bg-slate-100 text-[11px] font-bold uppercase tracking-widest text-slate-500">
                        Front Whiteboard &amp; Invigilator Desk ({activeRoom.roomName})
                      </div>
                      {activeRoom.grid.map((row, rIdx) => (
                        <div
                          key={rIdx}
                          className="grid gap-2"
                          style={{
                            gridTemplateColumns: `repeat(${activeRoom.cols}, minmax(0, 1fr))`
                          }}
                        >
                          {row.map((seat, cIdx) =>
                            seat ? (
                              <div
                                key={cIdx}
                                className={`p-2 rounded-xl border text-[11px] ${seat.colorTheme}`}
                              >
                                <div className="font-mono font-bold">{seat.rollNo}</div>
                                <div className="font-semibold truncate">{seat.courseCode}</div>
                                <div className="text-[10px] opacity-80 truncate">
                                  {seat.studentName}
                                </div>
                              </div>
                            ) : (
                              <div
                                key={cIdx}
                                className="p-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 text-[10px] text-slate-400 flex items-center justify-center"
                              >
                                Empty Desk
                              </div>
                            )
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Cheating / UFM Exclusive Paper Cancellation Authority */}
      {activeTab === 'ufm' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                <span>Major Cheating Cases — Controller&apos;s Decision</span>
              </h2>
              <p className="text-xs text-slate-500">
                The Deputy Controller handles minor cases himself. Only the major cases he sends
                up reach you. Cancel the paper or keep it valid, and always write your remarks so
                everyone knows the reason.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
              {pendingUfmRequests.length} Pending Verdict(s)
            </span>
          </div>

          {controllerVisibleUfmCases.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No cheating cases have reached this stage yet. Minor cases handled by the Deputy Controller will also be listed here for your information.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {controllerVisibleUfmCases.map((u) => {
                const isPendingVerdict =
                  u.status === 'Cancellation Requested (Sent to Controller)';
                const handledByDeputy = u.handledBy === 'DEPUTY';
                const draftRemark = ufmRemarks[u.id] || '';
                return (
                  <div
                    key={u.id}
                    className={`p-5 flex flex-wrap items-start justify-between gap-4 ${
                      isPendingVerdict ? 'bg-rose-50/40' : ''
                    }`}
                  >
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-slate-500">
                          {u.id}
                        </span>
                        <span className="text-sm font-bold text-slate-900">{u.studentName}</span>
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                          {u.regNo}
                        </span>
                        <StatusBadge status={u.status} />
                      </div>
                      <div className="text-xs text-slate-700">
                        Student Dept: <strong>{u.studentDept}</strong> • Program:{' '}
                        <strong>{u.program}</strong> • Semester: <strong>{u.semester}</strong> •
                        Exam Course:{' '}
                        <strong className="text-indigo-700">
                          {u.courseCode} ({u.courseTitle})
                        </strong>
                      </div>
                      <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-800">
                        <strong>Invigilator / Hall Remarks:</strong> {u.remarks}
                      </div>
                      <EvidenceGallery images={u.evidence} />
                      {u.deputyRemarks && (
                        <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950">
                          <strong>Deputy Controller&apos;s Remarks</strong>
                          {u.deputyAction ? ` (${u.deputyAction})` : ''}: {u.deputyRemarks}
                        </div>
                      )}
                      {u.controllerRemarks && (
                        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
                          <strong>Controller&apos;s Remarks:</strong> {u.controllerRemarks}
                        </div>
                      )}
                      <div className="text-[11px] text-slate-500">
                        Reported by {u.reportedByHodName} (HOD {u.reportedByDept})
                        {handledByDeputy
                          ? ` • Handled by Deputy Controller (${u.deputyDecidedAt})`
                          : ` • Sent up by Deputy Controller (${u.escalatedAt})`}
                        {u.decidedAt && ` • Controller verdict at ${u.decidedAt}`}
                      </div>
                    </div>

                    <div className="shrink-0 flex flex-col gap-2 w-full sm:w-72">
                      {isPendingVerdict ? (
                        <>
                          <label className="text-[11px] font-semibold text-slate-700">
                            Your remarks (required)
                          </label>
                          <textarea
                            rows={3}
                            value={draftRemark}
                            onChange={(e) =>
                              setUfmRemarks((prev) => ({ ...prev, [u.id]: e.target.value }))
                            }
                            placeholder="Why are you cancelling the paper or keeping it valid?"
                            className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
                          />
                          <button
                            type="button"
                            onClick={() => handleControllerUfmDecision(u, 'CANCEL')}
                            disabled={!draftRemark.trim()}
                            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                          >
                            <Ban className="w-4 h-4" />
                            <span>Cancel Paper</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleControllerUfmDecision(u, 'REJECT')}
                            disabled={!draftRemark.trim()}
                            className="px-4 py-2 rounded-xl bg-white hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed text-emerald-700 border border-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle className="w-4 h-4" />
                            <span>Keep Paper Valid</span>
                          </button>
                        </>
                      ) : (
                        <div className="px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800">
                          {handledByDeputy ? 'Closed by Deputy Controller' : 'Final Verdict'}: {u.paperDecision}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'results' && (
        <ResultsPortal
          datesheet={datesheet}
          students={students}
          resultsByExam={resultsByExam}
          setResultsByExam={setResultsByExam}
          attendanceByExam={attendanceByExam}
          showToast={showToast}
        />
      )}

      {/* DEFAULT TAB 1: Exam Setup & Final Datesheet Review & Approval */}
      {activeTab === 'datesheet' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveExamConfig}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {examConfig.configured ? 'Examination Term & Date Window' : 'Step 1: Set the examination term'}
                </h2>
                <p className="text-xs text-slate-500">
                  Declare Mid-Term or Final-Term examination and fix the official exam date range
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${examConfig.configured ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                {examConfig.configured ? `Active Term: ${examConfig.session} • ${examConfig.examType}` : 'No term set yet'}
              </span>
            </div>

            {!examConfig.configured && (
              <p className="text-xs text-blue-900 bg-blue-50 border border-blue-200 rounded-xl px-3.5 py-2.5">
                Start here. Until the term is set, the Deputy Controller has no exam window and cannot generate the datesheet.
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="cfg-session" className="block text-xs font-semibold text-slate-700 mb-1">
                  Academic Session
                </label>
                <input
                  id="cfg-session"
                  type="text"
                  required
                  placeholder="e.g. Fall 2026"
                  value={configDraft.session}
                  onChange={(e) => setConfigDraft({ ...configDraft, session: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label htmlFor="cfg-type" className="block text-xs font-semibold text-slate-700 mb-1">
                  Examination Type (Mid / Final)
                </label>
                <select
                  id="cfg-type"
                  value={configDraft.examType}
                  onChange={(e) => setConfigDraft({ ...configDraft, examType: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white"
                >
                  <option value="Mid-Term Examination">Mid-Term Examination</option>
                  <option value="Final-Term Examination">Final-Term Examination</option>
                </select>
              </div>

              <div>
                <label htmlFor="cfg-start" className="block text-xs font-semibold text-slate-700 mb-1">
                  Exam Start Date
                </label>
                <input
                  id="cfg-start"
                  type="date"
                  required
                  value={configDraft.startDate}
                  onChange={(e) => setConfigDraft({ ...configDraft, startDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label htmlFor="cfg-end" className="block text-xs font-semibold text-slate-700 mb-1">
                  Exam End Date
                </label>
                <input
                  id="cfg-end"
                  type="date"
                  required
                  min={configDraft.startDate || undefined}
                  value={configDraft.endDate}
                  onChange={(e) => setConfigDraft({ ...configDraft, endDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
            </div>

            {(() => {
              const examDays = countExamDays(configDraft.startDate, configDraft.endDate);
              const capacity = examDays * 3;
              const fits = capacity >= courses.length;
              return (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">Quick window:</span>
                    {[3, 4, 5].map((weeks) => (
                      <button
                        key={weeks}
                        type="button"
                        disabled={!configDraft.startDate}
                        onClick={() => setConfigDraft({ ...configDraft, endDate: addDaysIso(configDraft.startDate, weeks * 7 - 1) })}
                        className="px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        {weeks} weeks
                      </button>
                    ))}
                  </div>
                  {examDays > 0 && (
                    <p className={`text-xs ${fits ? 'text-slate-600' : 'text-rose-700 font-semibold'}`}>
                      {examDays} exam days (Sundays skipped), room for {capacity} papers at 3 a day.
                      The catalogue has {courses.length} courses{fits ? '.' : ', so this window is too short.'}
                    </p>
                  )}
                </div>
              );
            })()}

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                {examConfig.configured ? 'Update term' : 'Save term & open the exam cycle'}
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Final Datesheet Review &amp; Official Publication
                </h3>
                <p className="text-xs text-slate-500">
                  Departmental HOD sign-off verification before Controller approves final datesheet
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge
                  status={
                    datesheetPublished
                      ? 'Published'
                      : pendingDatesheetApproval
                      ? 'Awaiting Controller Approval'
                      : datesheetReturnRemark
                      ? 'Returned for Revision'
                      : datesheet.length === 0
                      ? 'Not Set'
                      : 'Pending Review'
                  }
                />

                {pendingDatesheetApproval && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setReturnModalType('DATESHEET');
                        setReturnRemarkInput('');
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                    >
                      Return with Remarks
                    </button>
                    <button
                      type="button"
                      onClick={handleApproveDatesheet}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Award className="w-4 h-4" />
                      <span>Approve &amp; Publish Final Datesheet</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {DEPARTMENTS.map((dept) => {
                const rev = deptReviews[dept];
                return (
                  <div
                    key={dept}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{dept}</span>
                      <StatusBadge status={rev?.status || 'Pending Review'} />
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {rev?.feedback || 'Awaiting departmental review.'}
                    </p>
                  </div>
                );
              })}
            </div>

            {datesheet.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs text-slate-500">
                <strong className="block text-sm text-slate-700">No datesheet yet</strong>
                {examConfig.configured
                  ? 'The Deputy Controller generates it next. It will appear here for your approval once the HODs have signed off.'
                  : 'Set the examination term above first. The Deputy Controller can then generate the datesheet.'}
              </div>
            )}
            <div className={`overflow-auto max-h-[560px] ${datesheet.length === 0 ? 'hidden' : ''}`}>
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0">
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Date &amp; Shift</th>
                    <th className="py-3 px-4">Course</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Program &amp; Sem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...datesheet].sort((x, y) => x.date.localeCompare(y.date) || (x.shift.startsWith('Morning') ? 0 : 1) - (y.shift.startsWith('Morning') ? 0 : 1) || x.courseCode.localeCompare(y.courseCode)).map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80">

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{item.date}</div>
                        <div className="text-slate-500">{item.shift}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-indigo-700 mr-1.5">
                          {item.courseCode}
                        </span>
                        <span className="font-medium text-slate-800">{item.courseTitle}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{item.department}</td>
                      <td className="py-3 px-4 text-slate-600">
                        {item.program} • {item.semester}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(returnModalType)}
        onClose={() => setReturnModalType(null)}
        title="Return Final Datesheet to Deputy Controller"
        subtitle="Provide Controller remarks so the Deputy Controller can revise and resubmit"
      >
        <form onSubmit={handleConfirmReturnWithRemarks} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Controller Revision Remarks
            </label>
            <textarea
              rows={3}
              required
              placeholder="Specify required adjustments..."
              value={returnRemarkInput}
              onChange={(e) => setReturnRemarkInput(e.target.value)}
              className="w-full p-3 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReturnModalType(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              Send Remarks to Deputy Controller
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// 6. PORTAL 3: DEPUTY CONTROLLER PORTAL
// ============================================================================

function DeputyPortal({
  activeTab,
  examConfig,
  rooms,
  courses,
  students,
  teachers,
  datesheet,
  setDatesheet,
  deptReviews,
  setDeptReviews,
  datesheetRequestedForController,
  setDatesheetRequestedForController,
  datesheetPublished,
  datesheetReturnRemark,
  setDatesheetReturnRemark,
  seatingPlan,
  setSeatingPlan,
  attendanceByExam,
  setAttendanceByExam,
  ufmCases,
  setUfmCases,
  onSwitchRole,
  showToast
}) {
  const [newSlot, setNewSlot] = useState({
    date: '',
    shift: 'Morning (09:00 AM)',
    courseCode: courses[0]?.code || 'CS-301',
    roomId: rooms.find((r) => r.isAvailable)?.id || 'RM-01'
  });
  const [editingSlot, setEditingSlot] = useState(null);
  const [genOptions, setGenOptions] = useState({ maxPerDay: 3, skipSundays: true });
  const [confirmGenerate, setConfirmGenerate] = useState(false);
  const [genReport, setGenReport] = useState(null);
  const [ufmDrafts, setUfmDrafts] = useState({});
  const clashIssues = useMemo(() => scanClashes(datesheet, rooms, students), [datesheet, rooms, students]);
  const clashesByExam = useMemo(() => {
    const map = {};
    clashIssues.forEach((issue) => issue.examIds.forEach((id) => { (map[id] = map[id] || []).push(issue); }));
    return map;
  }, [clashIssues]);
  const papersPerDay = useMemo(() => {
    const map = {};
    datesheet.forEach((item) => { map[item.date] = (map[item.date] || 0) + 1; });
    return map;
  }, [datesheet]);

  const [seatingDate, setSeatingDate] = useState(seatingPlan.date);
  const [seatingShift, setSeatingShift] = useState(seatingPlan.shift || 'Morning (09:00 AM)');
  const examDates = useMemo(() => [...new Set(datesheet.map((item) => item.date))].sort(), [datesheet]);
  const activeSeatingDate = examDates.includes(seatingDate) ? seatingDate : examDates[0] || '';
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const availableRooms = rooms.filter((r) => r.isAvailable);
  const unavailableRoomsCount = rooms.length - availableRooms.length;
  const availableTeachers = teachers.filter(
    (t) => t.invigilationStatus === 'Available for Invigilation'
  );

  const allHodsApproved = DEPARTMENTS.every(
    (dept) => deptReviews[dept]?.status === 'Approved'
  );
  const rejectedDepartments = DEPARTMENTS.filter(
    (dept) => deptReviews[dept]?.status === 'Rejected'
  );

  const unavailableAssignments = seatingPlan.roomAllocations.filter((alloc) => {
    const t = teachers.find((teach) => teach.id === alloc.invigilatorId);
    return !t || t.invigilationStatus !== 'Available for Invigilation';
  });

  const pendingUfmToEscalate = ufmCases.filter(
    (u) => u.status === 'Reported to Deputy Controller'
  );

  const validateScheduleSlot = (slot, ignoredId = null) => {
    const room = rooms.find((item) => item.id === slot.roomId);
    const course = courses.find((item) => item.code === slot.courseCode);
    if (!examConfig.configured) return 'The Controller has not set the examination term yet.';
    if (!slot.date) return 'Pick an exam date.';
    if (!course || !room) return 'Select a valid course and exam room.';
    if (!room.isAvailable) return `${room.name} is currently unavailable.`;
    if (course.studentsCount > room.capacity) return `${room.name} has ${room.capacity} seats, but ${course.code} has ${course.studentsCount} students.`;
    if (slot.date < examConfig.startDate || slot.date > examConfig.endDate) return 'Exam date must be inside the active examination window.';
    const otherSlots = datesheet.filter((item) => item.id !== ignoredId);
    if (otherSlots.some((item) => item.courseCode === course.code && item.date === slot.date)) return `${course.code} is already scheduled on this date. Students cannot sit two papers on the same day.`;
    if (otherSlots.some((item) => item.roomId === room.id && item.date === slot.date && item.shift === slot.shift)) return `${room.name} is already booked for this shift.`;
    return '';
  };

  const handleAddExamSlot = (e) => {
    e.preventDefault();
    const courseObj = courses.find((c) => c.code === newSlot.courseCode);
    if (!courseObj) return;
    const scheduleIssue = validateScheduleSlot(newSlot);
    if (scheduleIssue) {
      showToast(scheduleIssue, 'error');
      return;
    }
    const created = {
      id: `DS-0${datesheet.length + 1}`,
      date: newSlot.date,
      shift: newSlot.shift,
      courseCode: courseObj.code,
      courseTitle: courseObj.title,
      department: courseObj.department,
      program: courseObj.program,
      semester: courseObj.semester,
      roomId: newSlot.roomId
    };
    setDatesheet((prev) => [...prev, created]);
    const dispatched = deptReviews[courseObj.department]?.status !== 'Not Dispatched';
    if (dispatched) {
      setDeptReviews((prev) => ({
        ...prev,
        [courseObj.department]: {
          status: 'Pending Review',
          feedback: 'New exam slot added by Deputy Controller; awaiting HOD verification.',
          updatedBy: 'Mr. Bilal Ahmed (Deputy Controller)',
          updatedAt: 'Just now'
        }
      }));
    }
    setDatesheetRequestedForController(false);
    showToast(
      dispatched
        ? `Scheduled ${created.courseCode} on ${created.date} & re-sent to HOD ${created.department}.`
        : `Scheduled ${created.courseCode} on ${created.date}. The draft has not been sent to the HODs yet.`,
      'success'
    );
  };

  const handleSaveEditedSlot = (e) => {
    e.preventDefault();
    if (!editingSlot) return;
    const scheduleIssue = validateScheduleSlot(editingSlot, editingSlot.id);
    if (scheduleIssue) {
      showToast(scheduleIssue, 'error');
      return;
    }
    setDatesheet((prev) =>
      prev.map((item) => (item.id === editingSlot.id ? editingSlot : item))
    );
    const dispatched = deptReviews[editingSlot.department]?.status !== 'Not Dispatched';
    if (dispatched) {
      setDeptReviews((prev) => ({
        ...prev,
        [editingSlot.department]: {
          status: 'Pending Review',
          feedback: 'Clash resolved & updated schedule re-sent by Deputy Controller.',
          updatedBy: 'Mr. Bilal Ahmed (Deputy Controller)',
          updatedAt: 'Just now'
        }
      }));
    }
    setDatesheetRequestedForController(false);
    showToast(
      dispatched
        ? `Updated ${editingSlot.courseCode} & re-sent ${editingSlot.department} datesheet to HOD for review!`
        : `Updated ${editingSlot.courseCode}. The draft has not been sent to the HODs yet.`,
      'success'
    );
    setEditingSlot(null);
  };

  const handleDeleteSlot = (slot) => {
    setDatesheet((prev) => prev.filter((item) => item.id !== slot.id));
    showToast(`Removed ${slot.courseCode} from draft datesheet.`, 'info');
  };

  const runGenerateDatesheet = () => {
    const reuseIds = Object.fromEntries(datesheet.map((item) => [item.courseCode, item.id]));
    const result = generateDatesheet({
      courses,
      rooms,
      students,
      startDate: examConfig.startDate,
      endDate: examConfig.endDate,
      maxPerDay: genOptions.maxPerDay,
      skipSundays: genOptions.skipSundays,
      reuseIds
    });
    setDatesheet(result.exams);
    const reviews = {};
    DEPARTMENTS.forEach((dept) => {
      reviews[dept] = { ...NOT_DISPATCHED_REVIEW };
    });
    setDeptReviews(reviews);
    setDatesheetRequestedForController(false);
    setSeatingPlan(EMPTY_SEATING_PLAN);
    if (result.exams.length > 0) {
      setSeatingDate(result.exams[0].date);
      setSeatingShift(result.exams[0].shift);
    }
    setGenReport(result.report);
    setConfirmGenerate(false);
    const found = scanClashes(result.exams, rooms, students).length + result.report.unplaced.length;
    showToast(
      found === 0
        ? `Datesheet generated: ${result.report.placed} papers over ${result.report.examDays} exam days, no clashes found. Next: send the draft to the HODs.`
        : `Datesheet generated: ${result.report.placed} papers over ${result.report.examDays} exam days. ${found} item(s) need a manual fix before you send it to the HODs.`,
      found === 0 ? 'success' : 'warning'
    );
  };

  const handleGenerateClick = () => {
    if (datesheet.length > 0) setConfirmGenerate(true);
    else runGenerateDatesheet();
  };

  const handleDispatchAllToHods = () => {
    if (datesheet.length === 0) {
      showToast('Generate the datesheet first.', 'warning');
      return;
    }
    const updated = {};
    DEPARTMENTS.forEach((dept) => {
      updated[dept] = {
        status: 'Pending Review',
        feedback: 'Dispatched by Deputy Controller for departmental verification.',
        updatedBy: 'Mr. Bilal Ahmed (Deputy Controller)',
        updatedAt: 'Just now'
      };
    });
    setDeptReviews(updated);
    setDatesheetRequestedForController(false);
    showToast(
      clashIssues.length > 0
        ? `Draft sent to all HODs, but ${clashIssues.length} clash(es) are still unresolved.`
        : 'Datesheet dispatched to all Department HOD portals for review!',
      clashIssues.length > 0 ? 'warning' : 'success'
    );
  };

  const handleSendFinalDatesheetToController = () => {
    if (!allHodsApproved) return;
    setDatesheetRequestedForController(true);
    setDatesheetReturnRemark('');
    showToast(
      'Final Datesheet sent to Controller of Examinations! Red alert triggered on Controller portal.',
      'success'
    );
  };

  const handleGenerateSeatingPlan = (nextSeed = shuffleSeed) => {
    const existingAssignments = {};
    seatingPlan.roomAllocations.forEach((a) => {
      existingAssignments[a.roomId] = a.invigilatorId;
    });
    if (!datesheet.some((item) => item.date === activeSeatingDate && item.shift === seatingShift)) {
      showToast(`No papers are scheduled on ${activeSeatingDate} in the ${seatingShift.split(' (')[0]} shift. Try the other shift.`, 'warning');
      return;
    }
    const generated = buildDailySeatingPlan({
      date: activeSeatingDate,
      shift: seatingShift,
      datesheet,
      rooms,
      courses,
      teachers,
      students,
      seedOffset: nextSeed,
      existingAssignments,
      published: false,
      publishedAt: ''
    });
    setSeatingPlan(generated);
    showToast(
      `Daily Seating Plan generated for ${activeSeatingDate} (${seatingShift}) across ${generated.roomAllocations.length} available room(s).`,
      'success'
    );
  };

  const handleSwapInvigilator = (roomId, teacherId) => {
    setSeatingPlan((prev) => ({
      ...prev,
      roomAllocations: prev.roomAllocations.map((alloc) =>
        alloc.roomId === roomId ? { ...alloc, invigilatorId: teacherId } : alloc
      )
    }));
    const chosen = teachers.find((t) => t.id === teacherId);
    showToast(
      `Assigned ${chosen ? chosen.name : 'replacement teacher'} to invigilation duty.`,
      'success'
    );
  };

  const handlePublishSeatingPlan = () => {
    if (unavailableAssignments.length > 0) {
      showToast(
        'Please replace all absent/unavailable invigilators before publishing the seating plan.',
        'error'
      );
      return;
    }
    const now = new Date();
    const stamp = `${now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}, ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    setSeatingPlan((prev) => ({ ...prev, published: true, publishedAt: stamp }));
    showToast(
      `Daily Seating Plan for ${seatingPlan.date} (${seatingPlan.shift}) published by the Deputy Controller.`,
      'success'
    );
  };

  const setUfmDraft = (id, patch) =>
    setUfmDrafts((prev) => ({ ...prev, [id]: { remarks: '', action: 'Written warning issued', ...(prev[id] || {}), ...patch } }));
  const clearUfmDraft = (id) =>
    setUfmDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  const nowStamp = () =>
    `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

  // MAJOR case: the Deputy writes his remarks and sends it up to the Controller.
  const handleEscalateUfmToController = (ufm) => {
    const remarks = (ufmDrafts[ufm.id]?.remarks || '').trim();
    if (!remarks) {
      showToast('Please write your remarks first. The Controller needs your view to decide.', 'error');
      return;
    }
    setUfmCases((prev) =>
      prev.map((item) =>
        item.id === ufm.id
          ? {
              ...item,
              status: 'Cancellation Requested (Sent to Controller)',
              paperDecision: 'Pending Controller Decision',
              informedStudentHod: true,
              deputyRemarks: remarks,
              deputyAction: 'Sent to Controller (major case)',
              escalatedAt: nowStamp()
            }
          : item
      )
    );
    clearUfmDraft(ufm.id);
    showToast(
      `Major case ${ufm.id} sent to the Controller with your remarks. HOD ${ufm.studentDept} has been informed.`,
      'success'
    );
  };

  // MINOR case: the Deputy handles it himself, with remarks. The paper stays valid.
  const handleResolveUfmByDeputy = (ufm) => {
    const draft = ufmDrafts[ufm.id] || {};
    const remarks = (draft.remarks || '').trim();
    if (!remarks) {
      showToast('Please write your remarks first. They are shown to the HODs and the Controller.', 'error');
      return;
    }
    const action = draft.action || 'Written warning issued';
    setUfmCases((prev) =>
      prev.map((item) =>
        item.id === ufm.id
          ? {
              ...item,
              status: 'Resolved by Deputy Controller',
              paperDecision: `Handled by Deputy Controller (${action}, paper valid)`,
              informedStudentHod: true,
              deputyRemarks: remarks,
              deputyAction: action,
              handledBy: 'DEPUTY',
              deputyDecidedAt: nowStamp()
            }
          : item
      )
    );
    clearUfmDraft(ufm.id);
    showToast(
      `Minor case ${ufm.id} closed by you (${action}). Remarks recorded and HOD ${ufm.studentDept} informed.`,
      'success'
    );
  };

  // TAB 2: Daily Seating Plan & Invigilators
  if (activeTab === 'seating') {
    return (
      <div className="space-y-6">
        {unavailableAssignments.length > 0 && (
          <div className="rounded-2xl bg-rose-50 border-2 border-rose-300 p-5 flex items-start gap-3.5">
            <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-rose-900">
                Invigilator Absence / Unavailability Alert Reported by HOD!
              </h3>
              <p className="text-xs text-rose-800 mt-1">
                {unavailableAssignments.length} room(s) currently have an invigilator marked{' '}
                <strong>Absent / Unavailable</strong> by their HOD. Select an available
                replacement teacher below before submitting to the Controller.
              </p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Exam Date
              </label>
              <select
                value={activeSeatingDate}
                onChange={(e) => setSeatingDate(e.target.value)}
                disabled={examDates.length === 0}
                className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
              >
                {examDates.length === 0 && <option value="">No exam days yet</option>}
                {examDates.map((d) => (
                  <option key={d} value={d}>{d} ({datesheet.filter((item) => item.date === d).length} papers)</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Shift</label>
              <select
                value={seatingShift}
                onChange={(e) => setSeatingShift(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
              >
                <option value="Morning (09:00 AM)">Morning (09:00 AM)</option>
                <option value="Evening (02:00 PM)">Evening (02:00 PM)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => handleGenerateSeatingPlan(shuffleSeed)}
              disabled={!datesheetPublished || examDates.length === 0}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer"
            >
              Generate Daily Seating Plan
            </button>

            <button
              type="button"
              onClick={() => {
                const next = shuffleSeed + 1;
                setShuffleSeed(next);
                handleGenerateSeatingPlan(next);
              }}
              disabled={!datesheetPublished || examDates.length === 0}
              className="disabled:opacity-50 disabled:cursor-not-allowed px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Shuffle Anti-Cheating Grid</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge
              status={
                seatingPlan.roomAllocations.length === 0
                  ? 'Draft'
                  : seatingPlan.published
                  ? 'Published'
                  : 'Draft'
              }
            />
            <button
              type="button"
              onClick={handlePublishSeatingPlan}
              disabled={
                seatingPlan.roomAllocations.length === 0 ||
                unavailableAssignments.length > 0 ||
                seatingPlan.published
              }
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors ${
                seatingPlan.roomAllocations.length > 0 &&
                unavailableAssignments.length === 0 &&
                !seatingPlan.published
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>{seatingPlan.published ? 'Seating Plan Published' : 'Publish Seating Plan'}</span>
            </button>
          </div>
        </div>

        <div className="bg-slate-900 text-slate-100 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <strong>Admin Room Filter Active:</strong> Using {availableRooms.length} Available
            Room(s) ({unavailableRoomsCount} room(s) marked Not Usable by Admin excluded).
          </div>
          <div>
            <strong>HOD Invigilation Pool:</strong> {availableTeachers.length} of{' '}
            {teachers.length} teachers currently marked Available by HODs.
          </div>
        </div>

        {seatingPlan.roomAllocations.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500">
            <strong className="block text-sm text-slate-700">No seating plan generated yet</strong>
            {datesheetPublished
              ? 'Pick an exam day and shift above, then click Generate Daily Seating Plan.'
              : 'Seating plans are generated after the Controller publishes the datesheet.'}
          </div>
        ) : (
          seatingPlan.roomAllocations.map((alloc) => {
            const assignedTeacher = teachers.find((t) => t.id === alloc.invigilatorId);
            const isUnavailable =
              !assignedTeacher ||
              assignedTeacher.invigilationStatus !== 'Available for Invigilation';

            return (
              <div
                key={alloc.roomId}
                className={`bg-white rounded-2xl border p-6 shadow-xs space-y-4 ${
                  isUnavailable
                    ? 'border-rose-300 ring-2 ring-rose-100'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-base font-bold text-slate-900">{alloc.roomName}</h3>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                        {alloc.seatedCount} / {alloc.capacity} Desks Filled
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {alloc.block} • Anti-Cheating Column Interleaving Active
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isUnavailable && (
                      <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 border border-rose-300 text-xs font-bold flex items-center gap-1 animate-pulse">
                        <UserX className="w-3.5 h-3.5" />
                        <span>
                          {assignedTeacher
                            ? `${assignedTeacher.name} (${assignedTeacher.invigilationStatus})`
                            : 'No Invigilator'}{' '}
                          — Replace!
                        </span>
                      </span>
                    )}

                    <div className="flex items-center gap-2">
                      <label className="text-xs font-semibold text-slate-600">
                        Invigilator Duty:
                      </label>
                      <select
                        value={isUnavailable ? '' : alloc.invigilatorId}
                        onChange={(e) =>
                          handleSwapInvigilator(alloc.roomId, e.target.value)
                        }
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl border bg-white focus:outline-none ${
                          isUnavailable
                            ? 'border-rose-400 text-rose-800 ring-2 ring-rose-200'
                            : 'border-slate-300 text-slate-900'
                        }`}
                      >
                        <option value="" disabled>
                          -- Select HOD-Available Teacher --
                        </option>
                        {availableTeachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.department.split(' ')[0]})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <div className="min-w-[600px] space-y-2">
                    {alloc.grid.map((row, rIdx) => (
                      <div
                        key={rIdx}
                        className="grid gap-2"
                        style={{
                          gridTemplateColumns: `repeat(${alloc.cols}, minmax(0, 1fr))`
                        }}
                      >
                        {row.map((seat, cIdx) =>
                          seat ? (
                            <div
                              key={cIdx}
                              className={`p-2 rounded-xl border text-[11px] ${seat.colorTheme}`}
                            >
                              <div className="font-mono font-bold">{seat.rollNo}</div>
                              <div className="font-semibold truncate">{seat.courseCode}</div>
                              <div className="text-[10px] opacity-80 truncate">
                                {seat.studentName}
                              </div>
                            </div>
                          ) : (
                            <div
                              key={cIdx}
                              className="p-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 text-[10px] text-slate-400 flex items-center justify-center"
                            >
                              Empty Desk
                            </div>
                          )
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    );
  }

  // TAB 3: Cheating / UFM Cases (Deputy decides minor cases, sends major ones up)
  if (activeTab === 'ufm') {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
              <span>Cheating / UFM Cases</span>
            </h2>
            <p className="text-xs text-slate-500 max-w-3xl">
              Read each HOD report and write your remarks. A <strong>minor case</strong> you close
              yourself (the paper stays valid). A <strong>major case</strong> you send to the
              Controller together with your remarks, and the Controller adds his own remarks with the
              final decision. The student&apos;s home HOD is informed either way.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
            {pendingUfmToEscalate.length} Waiting for You
          </span>
        </div>

        {ufmCases.length === 0 && (
          <div className="p-10 text-center text-xs text-slate-500">
            No cheating reports yet. HOD reports appear here for your review.
          </div>
        )}

        <div className="divide-y divide-slate-100">
          {ufmCases.map((ufm) => {
            const isAwaitingDeputy = ufm.status === 'Reported to Deputy Controller';
            const draft = ufmDrafts[ufm.id] || { remarks: '', action: 'Written warning issued' };
            const hasRemarks = Boolean(draft.remarks.trim());
            return (
              <div
                key={ufm.id}
                className={`p-5 flex flex-wrap items-start justify-between gap-4 ${
                  isAwaitingDeputy ? 'bg-amber-50/40' : ''
                }`}
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-500">
                      {ufm.id}
                    </span>
                    <span className="text-sm font-bold text-slate-900">{ufm.studentName}</span>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
                      {ufm.regNo}
                    </span>
                    <StatusBadge status={ufm.status} />
                  </div>
                  <div className="text-xs text-slate-700">
                    Student&apos;s Dept: <strong>{ufm.studentDept}</strong> • Program:{' '}
                    <strong>{ufm.program}</strong> • Semester: <strong>{ufm.semester}</strong> •
                    Course:{' '}
                    <strong>
                      {ufm.courseCode} ({ufm.courseTitle})
                    </strong>
                  </div>
                  <p className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200">
                    {ufm.remarks}
                  </p>
                  <EvidenceGallery images={ufm.evidence} />
                  {ufm.deputyRemarks && (
                    <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950">
                      <strong>Your remarks</strong>
                      {ufm.deputyAction ? ` (${ufm.deputyAction})` : ''}: {ufm.deputyRemarks}
                    </div>
                  )}
                  {ufm.controllerRemarks && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
                      <strong>Controller&apos;s remarks:</strong> {ufm.controllerRemarks}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                    <span>
                      Reported by {ufm.reportedByHodName} (HOD {ufm.reportedByDept}) •{' '}
                      {ufm.reportedAt}
                    </span>
                    <span className="font-semibold text-indigo-700">
                      Student&apos;s HOD Informed: {ufm.informedStudentHod ? 'Yes' : 'Not Yet'}
                    </span>
                    <span className="font-semibold text-slate-700">
                      Decision: {ufm.paperDecision}
                    </span>
                  </div>
                </div>

                <div className="shrink-0 w-full sm:w-80">
                  {isAwaitingDeputy ? (
                    <div className="space-y-2">
                      <label className="text-[11px] font-semibold text-slate-700">
                        Your remarks (required)
                      </label>
                      <textarea
                        rows={3}
                        value={draft.remarks}
                        onChange={(e) => setUfmDraft(ufm.id, { remarks: e.target.value })}
                        placeholder="What happened, and why is this a minor or a major case?"
                        className="w-full p-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-2.5 space-y-2">
                        <div className="text-[11px] font-bold text-emerald-900">Minor case: I will handle it</div>
                        <select
                          value={draft.action}
                          onChange={(e) => setUfmDraft(ufm.id, { action: e.target.value })}
                          className="w-full p-2 text-xs rounded-lg border border-slate-300 bg-white"
                          aria-label="Action taken by the Deputy Controller"
                        >
                          <option>Written warning issued</option>
                          <option>Verbal warning given</option>
                          <option>Case dismissed, no action</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleResolveUfmByDeputy(ufm)}
                          disabled={!hasRemarks}
                          className="w-full px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Close Case Myself (Paper Valid)</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleEscalateUfmToController(ufm)}
                        disabled={!hasRemarks}
                        className="w-full px-3 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Major Case: Send to Controller with My Remarks</span>
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-3.5 py-2 rounded-xl">
                      {ufm.status === 'Cancellation Requested (Sent to Controller)'
                        ? `Sent to Controller (${ufm.escalatedAt}). HOD ${ufm.studentDept} informed. Waiting for his decision.`
                        : ufm.handledBy === 'DEPUTY'
                        ? `Closed by you (${ufm.deputyDecidedAt})`
                        : `Controller's decision: ${ufm.paperDecision}`}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeTab === 'attendance') {
    return <AttendancePortal datesheet={datesheet} students={students} attendanceByExam={attendanceByExam} setAttendanceByExam={setAttendanceByExam} showToast={showToast} />;
  }

  // DEFAULT TAB 1: Datesheet Builder & HOD Review Dispatch
  return (
    <div className="space-y-6">
      {datesheetReturnRemark && (
        <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 p-4 flex items-start gap-3 text-xs">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-amber-900">
              Controller Returned Final Datesheet with Remarks:
            </div>
            <p className="text-amber-800 mt-0.5">“{datesheetReturnRemark}”</p>
          </div>
        </div>
      )}

      {rejectedDepartments.length > 0 && (
        <div className="rounded-2xl bg-rose-50 border-2 border-rose-300 p-4 space-y-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-rose-900">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>
              HOD Rejection Feedback Received — Resolve &amp; Re-Send Before Submitting to
              Controller:
            </span>
          </div>
          {rejectedDepartments.map((dept) => (
            <div
              key={dept}
              className="p-2.5 rounded-xl bg-white border border-rose-200 text-rose-900"
            >
              <strong>HOD {dept}:</strong> “{deptReviews[dept].feedback}”
            </div>
          ))}
        </div>
      )}

      {/* HOD Gatekeeping Status & Controller Submission Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Department HOD Datesheet Sign-Off Gate ({examConfig.examType})
            </h2>
            <p className="text-xs text-slate-500">
              All Department HODs must approve their schedules before the Final Datesheet can be
              sent to the Controller.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDispatchAllToHods}
              disabled={datesheet.length === 0 || datesheetRequestedForController || datesheetPublished}
              className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 text-blue-600" />
              <span>{DEPARTMENTS.every((dept) => deptReviews[dept]?.status === 'Not Dispatched') ? 'Send Draft to All HODs' : 'Re-send Draft to All HODs'}</span>
            </button>

            <button
              type="button"
              onClick={handleSendFinalDatesheetToController}
              disabled={!allHodsApproved || datesheetPublished || datesheetRequestedForController}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors ${
                allHodsApproved && !datesheetPublished && !datesheetRequestedForController
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>
                {datesheetPublished
                  ? 'Published by Controller'
                  : datesheetRequestedForController
                  ? 'Sent to Controller (Awaiting Sign-Off)'
                  : 'Send Final Datesheet to Controller for Approval'}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {DEPARTMENTS.map((dept) => {
            const rev = deptReviews[dept];
            return (
              <div
                key={dept}
                className={`p-4 rounded-xl border space-y-1.5 ${
                  rev?.status === 'Rejected'
                    ? 'bg-rose-50/60 border-rose-300'
                    : rev?.status === 'Approved'
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{dept}</span>
                  <StatusBadge status={rev?.status || 'Not Dispatched'} />
                </div>
                <p className="text-[11px] text-slate-600">
                  {rev?.feedback || 'Awaiting HOD review.'}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* One-click datesheet generator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="text-base font-bold text-slate-900">Generate the full datesheet in one click</h2>
            <p className="text-xs text-slate-500 mt-1">
              Schedules all {courses.length} courses inside the exam window{examConfig.configured ? ` (${examConfig.startDate} to ${examConfig.endDate})` : ''},
              with a limited number of papers per day, no clash for any programme, and a hall that fits every paper.
              Anything it cannot place is listed below so you can fix it by hand.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="block text-xs font-semibold text-slate-700">
              Max papers per day
              <select
                value={genOptions.maxPerDay}
                onChange={(e) => setGenOptions({ ...genOptions, maxPerDay: Number(e.target.value) })}
                className="mt-1 block px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
              >
                <option value={1}>1 paper</option>
                <option value={2}>Up to 2 papers</option>
                <option value={3}>Up to 3 papers</option>
              </select>
            </label>
            <label className="flex items-center gap-2 pb-2.5 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={genOptions.skipSundays}
                onChange={(e) => setGenOptions({ ...genOptions, skipSundays: e.target.checked })}
              />
              Skip Sundays
            </label>
            <button
              type="button"
              onClick={handleGenerateClick}
              disabled={datesheetPublished || !examConfig.configured}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{datesheet.length > 0 ? 'Regenerate datesheet' : 'Generate datesheet'}</span>
            </button>
          </div>
        </div>

        {!examConfig.configured && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-3">
            <span><strong>Waiting for the Controller.</strong> The examination term and date window have not been set yet, so there is nothing to schedule into.</span>
            <button type="button" onClick={() => onSwitchRole('CONTROLLER', 'datesheet')} className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer">
              Switch to Controller and set the term
            </button>
          </div>
        )}
        {datesheetPublished && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            The datesheet is already published by the Controller, so it cannot be regenerated.
          </p>
        )}

        {confirmGenerate && (
          <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-3">
            <span>
              This replaces the current datesheet ({datesheet.length} papers) and sends it to all HODs for review again. Continue?
            </span>
            <span className="flex gap-2">
              <button type="button" onClick={runGenerateDatesheet} className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer">Yes, regenerate</button>
              <button type="button" onClick={() => setConfirmGenerate(false)} className="px-3.5 py-2 rounded-lg border border-amber-300 bg-white font-semibold cursor-pointer">Cancel</button>
            </span>
          </div>
        )}

        {genReport && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-slate-500">Papers placed</p>
              <p className="mt-1 text-lg font-extrabold text-slate-900">{genReport.placed} of {genReport.total}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-slate-500">Exam days used</p>
              <p className="mt-1 text-lg font-extrabold text-slate-900">{genReport.examDays}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-slate-500">Days with 1 / 2 / 3 papers</p>
              <p className="mt-1 text-lg font-extrabold text-slate-900">{genReport.histogram[1] || 0} / {genReport.histogram[2] || 0} / {genReport.histogram[3] || 0}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-slate-500">Last paper</p>
              <p className="mt-1 text-lg font-extrabold text-slate-900">{genReport.lastDate}</p>
            </div>
          </div>
        )}

        {genReport && genReport.unplaced.length > 0 && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-900 space-y-1">
            <p className="font-bold">{genReport.unplaced.length} paper(s) could not be placed. Raise the papers per day or ask the Controller to extend the exam window, then add them manually:</p>
            <p>{genReport.unplaced.map((u) => `${u.code} ${u.title}`).join(' · ')}</p>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Clash check</h3>
            {clashIssues.length === 0
              ? <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">No clashes</span>
              : <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">{clashIssues.length} to fix manually</span>}
          </div>
          {clashIssues.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">No student clashes, closed halls or capacity overruns. Review the table below, then send the draft to the HODs.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {clashIssues.map((issue) => (
                <li key={issue.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-rose-200 bg-rose-50/60 text-xs">
                  <span><strong className="text-rose-900">{issue.title}.</strong> <span className="text-rose-800">{issue.detail}</span></span>
                  <button
                    type="button"
                    onClick={() => {
                      const target = datesheet.find((item) => item.id === issue.examIds[0]);
                      if (target) setEditingSlot({ ...target });
                    }}
                    className="px-3 py-1.5 rounded-lg border border-rose-300 bg-white hover:bg-rose-100 text-rose-800 font-semibold cursor-pointer"
                  >
                    Fix {issue.examIds.length > 1 ? 'first paper' : 'paper'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Add Exam Slot + Master Datesheet Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs h-fit">
          <h3 className="text-base font-bold text-slate-900 mb-1">Add a single paper</h3>
          <p className="text-xs text-slate-500 mb-4">
            For manual fixes after the one-click generation.{' '}
            {examConfig.configured ? `Window: ${examConfig.startDate} to ${examConfig.endDate}` : 'The exam window is not set yet.'}
          </p>

          <form onSubmit={handleAddExamSlot} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Course</label>
              <select
                value={newSlot.courseCode}
                onChange={(e) => setNewSlot({ ...newSlot, courseCode: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.code}>
                    {c.code} — {c.title} ({c.department.split(' ')[0]}){datesheet.some((d) => d.courseCode === c.code) ? ' · scheduled' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Exam Date
              </label>
              <input
                type="date"
                required
                value={newSlot.date}
                min={examConfig.startDate || undefined}
                max={examConfig.endDate || undefined}
                onChange={(e) => setNewSlot({ ...newSlot, date: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Shift</label>
              <select
                value={newSlot.shift}
                onChange={(e) => setNewSlot({ ...newSlot, shift: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
              >
                <option value="Morning (09:00 AM)">Morning (09:00 AM)</option>
                <option value="Evening (02:00 PM)">Evening (02:00 PM)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Primary Exam Room (Available Only)
              </label>
              <select
                value={newSlot.roomId}
                onChange={(e) => setNewSlot({ ...newSlot, roomId: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
              >
                {availableRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.capacity} seats)
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add to Datesheet</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900">
              Master Examination Datesheet ({datesheet.length} Papers)
            </h3>
            <p className="text-xs text-slate-500">
              Edit any conflicting date/shift and re-send to the respective department HOD
            </p>
          </div>
          <div className="overflow-auto max-h-[680px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0">
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Date &amp; Shift</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Hall</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...datesheet].sort((x, y) => x.date.localeCompare(y.date) || (x.shift.startsWith('Morning') ? 0 : 1) - (y.shift.startsWith('Morning') ? 0 : 1) || x.courseCode.localeCompare(y.courseCode)).map((slot) => (
                  <tr key={slot.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{slot.date}</div>
                      <div className="text-slate-500">{slot.shift}</div>
                      <div className="text-[11px] text-slate-400">{papersPerDay[slot.date]} paper{papersPerDay[slot.date] > 1 ? 's' : ''} that day</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-blue-700 mr-1.5">
                        {slot.courseCode}
                      </span>
                      <span className="font-medium text-slate-800">{slot.courseTitle}</span>
                      {clashesByExam[slot.id] && (
                        <div className="mt-1 inline-flex px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold" title={clashesByExam[slot.id].map((c) => c.title).join('; ')}>
                          Clash: needs fixing
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{rooms.find((r) => r.id === slot.roomId)?.name || 'Not assigned'}</td>
                    <td className="py-3 px-4 text-slate-700">{slot.department}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingSlot({ ...slot })}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSlot(slot)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal
        isOpen={Boolean(editingSlot)}
        onClose={() => setEditingSlot(null)}
        title={`Edit Exam Slot: ${editingSlot?.courseCode} — ${editingSlot?.courseTitle}`}
        subtitle="Updating this slot will automatically re-submit the department's datesheet to its HOD"
      >
        {editingSlot && (
          <form onSubmit={handleSaveEditedSlot} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Exam Date
              </label>
              <input
                type="date"
                required
                value={editingSlot.date}
                onChange={(e) =>
                  setEditingSlot({ ...editingSlot, date: e.target.value })
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Shift</label>
              <select
                value={editingSlot.shift}
                onChange={(e) =>
                  setEditingSlot({ ...editingSlot, shift: e.target.value })
                }
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
              >
                <option value="Morning (09:00 AM)">Morning (09:00 AM)</option>
                <option value="Evening (02:00 PM)">Evening (02:00 PM)</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                Save &amp; Re-Send to HOD
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

// ============================================================================
// 7. PORTAL 4: HEAD OF DEPARTMENT (HOD) PORTAL
// ============================================================================

function HodPortal({
  activeTab,
  selectedHodDept,
  setSelectedHodDept,
  datesheet,
  deptReviews,
  setDeptReviews,
  teachers,
  setTeachers,
  courses,
  ufmCases,
  setUfmCases,
  lockedDept,
  userName,
  showToast,
  datesheetRequestedForController,
  datesheetPublished
}) {
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectionText, setRejectionText] = useState('');

  const [ufmForm, setUfmForm] = useState({
    studentName: '',
    regNo: '',
    studentDept: 'Electrical Engineering',
    program: 'BSEE',
    semester: '5th Semester',
    courseCode: courses[0]?.code || 'CS-301',
    remarks: '',
    evidence: []
  });

  const hodProfile = HOD_PROFILES[selectedHodDept];
  const currentReview = deptReviews[selectedHodDept] || {
    status: 'Not Dispatched',
    feedback: '',
    updatedBy: 'Examination Branch',
    updatedAt: 'Today'
  };

  const deptDatesheet = datesheet.filter((d) => d.department === selectedHodDept);
  const deptTeachers = teachers.filter((t) => t.department === selectedHodDept);

  // STRICT HOD VISIBILITY RULE:
  // Only visible if this HOD reported it OR it involves a student from this HOD's department once informed!
  const visibleUfmCases = ufmCases.filter(
    (c) =>
      c.reportedByDept === selectedHodDept ||
      (c.studentDept === selectedHodDept && c.informedStudentHod === true)
  );

  const dateCounts = deptDatesheet.reduce((acc, item) => {
    const key = `${item.program}|${item.semester}|${item.date}`;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const hasSameDayClash = Object.values(dateCounts).some((count) => count > 1);

  // The review is closed once the Deputy has sent the final datesheet to the Controller.
  const reviewLocked = Boolean(datesheetRequestedForController || datesheetPublished);
  const clockStamp = () =>
    `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  const handleApproveDeptDatesheet = () => {
    if (currentReview.status === 'Approved' || reviewLocked) return;
    setDeptReviews((prev) => ({
      ...prev,
      [selectedHodDept]: {
        status: 'Approved',
        feedback: `Approved by ${hodProfile.name} (${hodProfile.title}). No schedule conflicts.`,
        updatedBy: hodProfile.name,
        updatedAt: clockStamp()
      }
    }));
    showToast(
      `${selectedHodDept} datesheet Approved! Deputy Controller notified.`,
      'success'
    );
  };
  const handleRejectDeptDatesheet = (e) => {
    e.preventDefault();
    if (!rejectionText.trim() || reviewLocked) return;
    setDeptReviews((prev) => ({
      ...prev,
      [selectedHodDept]: {
        status: 'Rejected',
        feedback: rejectionText.trim(),
        updatedBy: hodProfile.name,
        updatedAt: clockStamp()
      }
    }));
    showToast(
      `Datesheet Rejected with feedback sent back to Deputy Controller!`,
      'warning'
    );
    setIsRejectModalOpen(false);
    setRejectionText('');
  };

  const handleChangeTeacherInvigilationStatus = (teacher, nextStatus) => {
    setTeachers((prev) =>
      prev.map((t) =>
        t.id === teacher.id ? { ...t, invigilationStatus: nextStatus } : t
      )
    );
    showToast(
      nextStatus === 'Absent (Alert Deputy Controller)'
        ? `${teacher.name} marked ABSENT — Deputy Controller alerted immediately!`
        : `${teacher.name} status updated to "${nextStatus}".`,
      nextStatus === 'Absent (Alert Deputy Controller)'
        ? 'error'
        : nextStatus === 'Available for Invigilation'
        ? 'success'
        : 'info'
    );
  };

  const handleSubmitUfmReport = (e) => {
    e.preventDefault();
    if (
      !ufmForm.studentName.trim() ||
      !ufmForm.regNo.trim() ||
      !ufmForm.remarks.trim()
    ) {
      return;
    }
    const courseObj = courses.find((c) => c.code === ufmForm.courseCode);
    const sameDept = ufmForm.studentDept === selectedHodDept;
    const created = {
      id: `UFM-2026-0${ufmCases.length + 1}`,
      studentName: ufmForm.studentName.trim(),
      regNo: ufmForm.regNo.trim().toUpperCase(),
      studentDept: ufmForm.studentDept,
      program: ufmForm.program.trim().toUpperCase(),
      semester: ufmForm.semester,
      courseCode: ufmForm.courseCode,
      courseTitle: courseObj?.title || ufmForm.courseCode,
      reportedByDept: selectedHodDept,
      reportedByHodName: hodProfile.name,
      remarks: ufmForm.remarks.trim(),
      evidence: ufmForm.evidence,
      status: 'Reported to Deputy Controller',
      informedStudentHod: sameDept,
      paperDecision: 'Pending Deputy Review',
      reportedAt: 'Just now',
      escalatedAt: '',
      decidedAt: ''
    };
    setUfmCases((prev) => [created, ...prev]);
    setUfmForm({
      studentName: '',
      regNo: '',
      studentDept: 'Electrical Engineering',
      program: 'BSEE',
      semester: '5th Semester',
      courseCode: courses[0]?.code || 'CS-301',
      remarks: '',
      evidence: []
    });
    showToast(
      `Cheating report${created.evidence.length ? ` with ${created.evidence.length} photo${created.evidence.length > 1 ? 's' : ''}` : ''} submitted to Deputy Controller for ${created.studentName} (${created.regNo}). The Deputy Controller will review it first and add his remarks.`,
      'warning'
    );
  };

  return (
    <div className="space-y-6">
      {/* Department Selector Bar (Demonstrating Strict Row-Level DB Isolation) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-100 text-amber-800">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              Active Department Session (Row-Level Isolated)
            </div>
            <div className="text-sm font-bold text-slate-900">
              {userName || hodProfile.name} — {hodProfile.title}
            </div>
          </div>
        </div>

        {!lockedDept && (
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          {DEPARTMENTS.map((dept) => {
            const isSelected = selectedHodDept === dept;
            const deptPending = deptReviews[dept]?.status === 'Pending Review';
            return (
              <button
                key={dept}
                type="button"
                onClick={() => setSelectedHodDept(dept)}
                className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>HOD {dept.split(' ')[0]}</span>
                {deptPending && (
                  <span className="ml-1.5 inline-block w-2 h-2 rounded-full bg-amber-500" />
                )}
              </button>
            );
          })}
        </div>
        )}
      </div>

      {/* TAB 2: Invigilation Teacher Availability & Absence Reporting */}
      {activeTab === 'teachers' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              {selectedHodDept} — Teacher Invigilation Availability &amp; Absence Reporting
            </h2>
            <p className="text-xs text-slate-500">
              Set each department teacher to <strong>Available for Invigilation</strong>,{' '}
              <strong>Unavailable</strong>, or <strong>Absent (Alert Deputy Controller)</strong>.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {deptTeachers.map((teacher) => {
              const isAbsent =
                teacher.invigilationStatus === 'Absent (Alert Deputy Controller)';
              return (
                <div
                  key={teacher.id}
                  className={`p-5 flex flex-wrap items-center justify-between gap-4 ${
                    isAbsent ? 'bg-rose-50/50' : 'hover:bg-slate-50/70'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-sm font-bold text-slate-900">
                        {teacher.name}
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        ({teacher.empId})
                      </span>
                      <StatusBadge status={teacher.invigilationStatus} />
                    </div>
                    <div className="text-xs text-slate-500">
                      {teacher.designation} • {teacher.email}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      {
                        val: 'Available for Invigilation',
                        label: 'Available',
                        activeCls: 'bg-emerald-600 text-white border-emerald-600'
                      },
                      {
                        val: 'Unavailable',
                        label: 'Unavailable',
                        activeCls: 'bg-slate-700 text-white border-slate-700'
                      },
                      {
                        val: 'Absent (Alert Deputy Controller)',
                        label: 'Absent (Alert Deputy)',
                        activeCls: 'bg-rose-600 text-white border-rose-600'
                      }
                    ].map((opt) => {
                      const active = teacher.invigilationStatus === opt.val;
                      return (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() =>
                            handleChangeTeacherInvigilationStatus(teacher, opt.val)
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            active
                              ? opt.activeCls
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Cheating / UFM Incident Reporting & Strictly Scoped Case View */}
      {activeTab === 'ufm' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs h-fit">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="p-2 rounded-xl bg-rose-100 text-rose-700">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Report Cheating / Helping Material
                </h2>
                <p className="text-xs text-slate-500">
                  Submits to Deputy Controller (he closes minor cases and sends major ones to the Controller)
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitUfmReport} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Student Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Kamran Ali"
                  value={ufmForm.studentName}
                  onChange={(e) =>
                    setUfmForm({ ...ufmForm, studentName: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Registration No (REG_no)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="NU-23-EE-042"
                    value={ufmForm.regNo}
                    onChange={(e) => setUfmForm({ ...ufmForm, regNo: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono uppercase rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Student&apos;s Department
                  </label>
                  <select
                    value={ufmForm.studentDept}
                    onChange={(e) => {
                      const dept = e.target.value;
                      const prog =
                        dept === 'Computer Science'
                          ? 'BSCS'
                          : dept === 'Electrical Engineering'
                          ? 'BSEE'
                          : 'BSME';
                      setUfmForm({ ...ufmForm, studentDept: dept, program: prog });
                    }}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Program
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="BSCS / BSEE / BSME"
                    value={ufmForm.program}
                    onChange={(e) => setUfmForm({ ...ufmForm, program: e.target.value })}
                    className="w-full px-3 py-2 text-xs uppercase rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Semester
                  </label>
                  <select
                    value={ufmForm.semester}
                    onChange={(e) =>
                      setUfmForm({ ...ufmForm, semester: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                  >
                    {[
                      '1st Semester',
                      '2nd Semester',
                      '3rd Semester',
                      '4th Semester',
                      '5th Semester',
                      '6th Semester',
                      '7th Semester',
                      '8th Semester'
                    ].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Course Being Examined
                </label>
                <select
                  value={ufmForm.courseCode}
                  onChange={(e) =>
                    setUfmForm({ ...ufmForm, courseCode: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.code}>
                      {c.code} — {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Invigilator / Hall Remarks
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe helping material confiscated by invigilator..."
                  value={ufmForm.remarks}
                  onChange={(e) => setUfmForm({ ...ufmForm, remarks: e.target.value })}
                  className="w-full p-3 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <EvidenceUploader
                value={ufmForm.evidence}
                onChange={(evidence) => setUfmForm((prev) => ({ ...prev, evidence }))}
                onError={(msg) => showToast(msg, 'error')}
              />

              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                <strong>Workflow Note:</strong> Case goes to the Deputy Controller first. He closes minor
                cases himself with remarks. Major cases go to the <strong>Controller of
                Examinations</strong>, who cancels or upholds the paper and also adds remarks.
                You will see all remarks here.
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Cheating Report to Deputy Controller</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  {selectedHodDept} — Scoped Cheating / UFM Cases ({visibleUfmCases.length})
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  Row-Level Isolated
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Strictly filtered: Displays ONLY cases reported by{' '}
                <strong>{selectedHodDept}</strong> OR cases involving a{' '}
                <strong>{selectedHodDept}</strong> student once informed by Deputy Controller.
                Unrelated departments cannot view these records.
              </p>
            </div>

            {visibleUfmCases.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <div className="inline-flex p-3 rounded-full bg-slate-100 text-slate-500">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="text-sm font-bold text-slate-800">
                  No Cheating / UFM Cases Visible for {selectedHodDept}
                </div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Cases reported by other departments involving non-{selectedHodDept} students are
                  strictly isolated and hidden from this HOD portal.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {visibleUfmCases.map((u) => (
                  <div key={u.id} className="p-5 space-y-2">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-[11px] font-semibold text-indigo-900">
                      <Lock className="w-3 h-3 text-indigo-600 shrink-0" />
                      <span>
                        Visible ONLY to Reporting HOD [{u.reportedByDept}] &amp; Student&apos;s
                        HOD [{u.studentDept}]
                        {!u.informedStudentHod && u.reportedByDept !== u.studentDept
                          ? ' (Student HOD awaiting Deputy notification)'
                          : ''}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-500">
                          {u.id}
                        </span>
                        <span className="font-bold text-sm text-slate-900">{u.studentName}</span>
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
                          {u.regNo}
                        </span>
                      </div>
                      <StatusBadge status={u.status} />
                    </div>

                    <div className="text-xs text-slate-700">
                      Student Dept: <strong>{u.studentDept}</strong> • {u.program} ({u.semester})
                      • Exam Course: <strong>{u.courseCode}</strong> • Decision:{' '}
                      <strong>{u.paperDecision}</strong>
                    </div>

                    <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-200/80">
                      {u.remarks}
                    </p>
                    <EvidenceGallery images={u.evidence} />
                    {u.deputyRemarks && (
                      <p className="text-xs text-blue-950 bg-blue-50 p-2.5 rounded-lg border border-blue-200">
                        <strong>Deputy Controller&apos;s remarks</strong>
                        {u.deputyAction ? ` (${u.deputyAction})` : ''}: {u.deputyRemarks}
                      </p>
                    )}
                    {u.controllerRemarks && (
                      <p className="text-xs text-emerald-950 bg-emerald-50 p-2.5 rounded-lg border border-emerald-200">
                        <strong>Controller&apos;s remarks:</strong> {u.controllerRemarks}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* DEFAULT TAB 1: Department Datesheet Review */}
      {activeTab === 'datesheet' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold text-slate-900">
                  {selectedHodDept} — Departmental Exam Datesheet Review
                </h2>
                <StatusBadge status={currentReview.status} />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Strict Department Isolation: Viewing only <strong>{selectedHodDept}</strong>{' '}
                courses ({deptDatesheet.length} papers).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {currentReview.status === 'Approved' ? (
                <span
                  className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-1.5"
                  title="You checked the schedule and found nothing wrong"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>No Clashes, No Errors</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsRejectModalOpen(true)}
                  disabled={
                    currentReview.status === 'Not Dispatched' ||
                    deptDatesheet.length === 0 ||
                    currentReview.status === 'Rejected' ||
                    reviewLocked
                  }
                  className="px-4 py-2.5 rounded-xl bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 disabled:opacity-50 disabled:hover:bg-white disabled:cursor-not-allowed text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>{currentReview.status === 'Rejected' ? 'Rejected, Sent Back' : 'Reject with Feedback'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleApproveDeptDatesheet}
                disabled={
                  currentReview.status === 'Not Dispatched' ||
                  deptDatesheet.length === 0 ||
                  currentReview.status === 'Approved' ||
                  reviewLocked
                }
                aria-live="polite"
                className={`px-4 py-2.5 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors ${
                  currentReview.status === 'Approved'
                    ? 'bg-emerald-700 opacity-70 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer'
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                <span>
                  {currentReview.status === 'Approved'
                    ? 'Schedule Approved'
                    : `Approve ${selectedHodDept.split(' ')[0]} Schedule`}
                </span>
              </button>
            </div>
          </div>

          {deptDatesheet.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs text-slate-500">
              <strong className="block text-sm text-slate-700">No datesheet to review yet</strong>
              The Deputy Controller generates the datesheet after the Controller sets the examination term. It appears here once it is sent to the HODs.
            </div>
          ) : currentReview.status === 'Not Dispatched' ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <strong>The Deputy Controller is still preparing the draft.</strong> You can see your {deptDatesheet.length} papers below, but you can approve or reject only after the draft is sent to you.
            </div>
          ) : null}

          {hasSameDayClash && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3 text-xs text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Potential Same-Day Clash Detected:</strong> Two papers for the same
                semester are scheduled on the same date. You may click{' '}
                <strong>Reject with Feedback</strong> to ask the Deputy Controller to separate
                them.
              </div>
            </div>
          )}

          {currentReview.status === 'Approved' && (
            <div role="status" className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-900 flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>You approved this datesheet ({currentReview.updatedAt}).</strong>{' '}
                The Deputy Controller has been notified, so there is nothing more to do here.
                {reviewLocked && ' The final datesheet has already gone to the Controller, so this review is closed.'}
              </div>
            </div>
          )}
          {currentReview.status === 'Rejected' && (
            <div role="status" className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-xs text-rose-900 flex items-start gap-2.5">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>You rejected this datesheet ({currentReview.updatedAt}).</strong>{' '}
                Your feedback went to the Deputy Controller: {currentReview.feedback}
              </div>
            </div>
          )}
          {currentReview.feedback && currentReview.status !== 'Approved' && currentReview.status !== 'Rejected' && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
              <strong>Latest Review Note ({currentReview.updatedAt}):</strong>{' '}
              {currentReview.feedback}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Exam Date</th>
                  <th className="py-3 px-4">Shift</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Program &amp; Semester</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {deptDatesheet.map((item) => {
                  const isClashDate = dateCounts[`${item.program}|${item.semester}|${item.date}`] > 1;
                  return (
                    <tr
                      key={item.id}
                      className={isClashDate ? 'bg-amber-50/50' : 'hover:bg-slate-50/80'}
                    >
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {item.date}
                        {isClashDate && (
                          <span className="ml-2 px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                            Same-Day Paper
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{item.shift}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-amber-800 mr-1.5">
                          {item.courseCode}
                        </span>
                        <span className="font-medium text-slate-900">{item.courseTitle}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {item.program} • {item.semester}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title={`Reject ${selectedHodDept} Datesheet & Send Feedback`}
        subtitle="Describe the schedule issue so the Deputy Controller can fix and re-send it"
      >
        <form onSubmit={handleRejectDeptDatesheet} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Feedback / Issue Details
            </label>
            <textarea
              rows={3}
              required
              placeholder="e.g., CS-302 and CS-304 are both on 26 Nov. Please move CS-304 to 28 Nov."
              value={rejectionText}
              onChange={(e) => setRejectionText(e.target.value)}
              className="w-full p-3 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsRejectModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              Send Rejection to Deputy Controller
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// 8. MAIN APPLICATION ROOT (NORTHERN UNIVERSITY EXAMINATION SYSTEM)
// ============================================================================

export default function App() {
  const [currentRole, setCurrentRole] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('rooms');
  const [isDbScopeOpen, setIsDbScopeOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [finderPreset, setFinderPreset] = useState('');
  const [resetCount, setResetCount] = useState(0);
  const [resetArmed, setResetArmed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const pageRef = useRef(null);
  const [notices, setNotices] = useState(NOTICES_SEED);
  const [reval, setReval] = useState(REVAL_SEED);
  const [activityLog, setActivityLog] = useState(ACTIVITY_SEED);

  const [examConfig, setExamConfig] = useState(FRESH_EXAM_CONFIG);

  const [rooms, setRooms] = useState(INITIAL_ROOMS);
  const [teachers, setTeachers] = useState(INITIAL_TEACHERS);
  const [courses, setCourses] = useState(INITIAL_COURSES);
  const [students, setStudents] = useState(INITIAL_STUDENTS);
  const [accounts, setAccounts] = useState(INITIAL_ACCOUNTS);
  const [permissions, setPermissions] = useState(INITIAL_PERMISSIONS);

  const [datesheet, setDatesheet] = useState(INITIAL_DATESHEET);
  const [deptReviews, setDeptReviews] = useState(INITIAL_DEPT_REVIEWS);
  const [datesheetRequestedForController, setDatesheetRequestedForController] =
    useState(false);
  const [datesheetPublished, setDatesheetPublished] = useState(false);
  const [datesheetReturnRemark, setDatesheetReturnRemark] = useState('');

  const [selectedHodDept, setSelectedHodDept] = useState('Computer Science');
  const [ufmCases, setUfmCases] = useState(INITIAL_UFM_CASES);
  const [attendanceByExam, setAttendanceByExam] = useState(INITIAL_ATTENDANCE);
  const [resultsByExam, setResultsByExam] = useState(INITIAL_RESULTS);

  const [seatingPlan, setSeatingPlan] = useState(EMPTY_SEATING_PLAN);
  // Duty rosters the Deputy Controller has sent to each HOD: { [department]: { sentAt, seen, duties } }
  const [rosterDispatches, setRosterDispatches] = useState({});

  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
    const now = new Date();
    const stamp = `${now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}, ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    setActivityLog((prev) =>
      [{ id: `A-${id}`, at: stamp, role: currentRole || 'ADMIN', type, message }, ...prev].slice(0, 150)
    );
  };

  const handleResetDemo = () => {
    setExamConfig(FRESH_EXAM_CONFIG);
    setRooms(INITIAL_ROOMS);
    setTeachers(INITIAL_TEACHERS);
    setCourses(INITIAL_COURSES);
    setStudents(INITIAL_STUDENTS);
    setAccounts(INITIAL_ACCOUNTS);
    setPermissions(INITIAL_PERMISSIONS);
    setDatesheet(INITIAL_DATESHEET);
    setDeptReviews(INITIAL_DEPT_REVIEWS);
    setDatesheetRequestedForController(false);
    setDatesheetPublished(false);
    setDatesheetReturnRemark('');
    setSelectedHodDept('Computer Science');
    setUfmCases(INITIAL_UFM_CASES);
    setAttendanceByExam(INITIAL_ATTENDANCE);
    setResultsByExam(INITIAL_RESULTS);
    setSeatingPlan(EMPTY_SEATING_PLAN);
    setRosterDispatches({});
    setNotices(NOTICES_SEED);
    setReval(REVAL_SEED);
    setActivityLog(ACTIVITY_SEED);
    setResetCount((c) => c + 1);
    setActiveTab('dashboard');
    showToast('Everything is back to the start. No term is set and no datesheet exists yet.', 'info');
  };

  const roleAlerts = useMemo(() => {
    const controllerUfmPending = ufmCases.filter(
      (u) => u.status === 'Cancellation Requested (Sent to Controller)'
    ).length;
    const controllerPendingCount =
      (datesheetRequestedForController && !datesheetPublished ? 1 : 0) +
      controllerUfmPending;

    const deputyUnavailableCount = seatingPlan.roomAllocations.filter((alloc) => {
      const t = teachers.find((teach) => teach.id === alloc.invigilatorId);
      return !t || t.invigilationStatus !== 'Available for Invigilation';
    }).length;
    const deputyRejectedCount = DEPARTMENTS.filter(
      (d) => deptReviews[d]?.status === 'Rejected'
    ).length;
    const deputyPendingUfm = ufmCases.filter(
      (u) => u.status === 'Reported to Deputy Controller'
    ).length;

    const hodPendingReviews =
      DEPARTMENTS.filter((d) => deptReviews[d]?.status === 'Pending Review').length;

    return {
      ADMIN: 0,
      CONTROLLER: controllerPendingCount,
      DEPUTY: deputyUnavailableCount + deputyRejectedCount + deputyPendingUfm,
      HOD: hodPendingReviews
    };
  }, [
    datesheetRequestedForController,
    datesheetPublished,
    seatingPlan,
    teachers,
    deptReviews,
    ufmCases
  ]);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Replay the page entrance animation on every tab or role change without remounting the page
  useEffect(() => {
    const el = pageRef.current;
    if (!el) return;
    el.classList.remove('page-enter');
    void el.offsetWidth;
    el.classList.add('page-enter');
    try { window.scrollTo({ top: 0 }); } catch (error) { /* not available */ }
  }, [activeTab, currentRole, resetCount]);

  const demoAccountFor = (roleKey) =>
    accounts.find((a) => a.role === roleKey && a.isActive && (roleKey !== 'HOD' || a.department === selectedHodDept)) ||
    accounts.find((a) => a.role === roleKey && a.isActive) ||
    null;

  const switchTo = (roleKey, tab) => {
    if (!ENABLE_DEMO_ROLE_SWITCH && roleKey !== currentRole) {
      showToast(`Sign out and sign in with the ${ROLES[roleKey].label} account to continue this step.`, 'info');
      setPaletteOpen(false);
      return;
    }
    const account = demoAccountFor(roleKey);
    setCurrentUser(account);
    setCurrentRole(roleKey);
    if (roleKey === 'HOD' && account && DEPARTMENTS.includes(account.department)) setSelectedHodDept(account.department);
    setActiveTab(tab || 'dashboard');
    setSidebarOpen(false);
    setPaletteOpen(false);
  };

  // ---- sign in, sign up, forgot and change password
  const authenticate = (email, password) => {
    const account = accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (!account || account.password !== password) {
      return { ok: false, error: 'The email or password is not correct.' };
    }
    if (!account.isActive) {
      return {
        ok: false,
        error: account.status === 'Pending approval'
          ? 'Your account is waiting for the System Admin to approve it.'
          : 'This account is deactivated. Please contact the System Admin.'
      };
    }
    return { ok: true, account };
  };

  const handleLogin = (account) => {
    setCurrentUser(account);
    setCurrentRole(account.role);
    if (account.role === 'HOD' && DEPARTMENTS.includes(account.department)) setSelectedHodDept(account.department);
    setActiveTab('dashboard');
    setSidebarOpen(false);
    showToast(`Welcome, ${account.name}. You are signed in as ${ROLES[account.role].label}.`, 'success');
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    setCurrentRole(null);
    setPaletteOpen(false);
  };

  const handleSignUp = (form) => {
    const email = form.email.trim().toLowerCase();
    if (accounts.some((a) => a.email.toLowerCase() === email)) {
      return { ok: false, error: 'An account with this email already exists. Try logging in instead.' };
    }
    const department = form.role === 'HOD' ? form.department : ROLES[form.role].defaultDepartment;
    setAccounts((prev) => [
      ...prev,
      {
        id: nextId('ACC', prev),
        name: form.name.trim(),
        email,
        role: form.role,
        department,
        isActive: false,
        status: 'Pending approval',
        lastReset: 'Never',
        password: form.password
      }
    ]);
    return { ok: true };
  };

  const handleForgotPassword = (email) => {
    const target = email.trim().toLowerCase();
    setAccounts((prev) => prev.map((a) => (a.email.toLowerCase() === target ? { ...a, resetRequested: true } : a)));
    return { ok: true };
  };

  const handleChangePassword = (accountId, password) => {
    setAccounts((prev) => prev.map((a) => (a.id === accountId ? { ...a, password, mustChange: false, lastReset: 'Just now' } : a)));
  };

  const navConfig = {
    ADMIN: [
      { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, group: 'Overview' },
      { id: 'rooms', label: 'Rooms & Availability', icon: DoorOpen, group: 'Master data' },
      { id: 'teachers', label: 'Teachers', icon: Users, group: 'Master data' },
      { id: 'courses', label: 'Courses', icon: BookOpen, group: 'Master data' },
      { id: 'students', label: 'Student Registry', icon: GraduationCap, group: 'Master data' },
      { id: 'accounts', label: 'Accounts & Passwords', icon: KeyRound, group: 'Access control' },
      { id: 'rbac', label: 'DB Permissions (RBAC)', icon: Database, group: 'Access control' },
      { id: 'admit', label: 'Admit Cards', icon: Ticket, group: 'Tools' },
      { id: 'finder', label: 'Seat Finder', icon: MapPin, group: 'Tools' },
      { id: 'reports', label: 'Reports & Exports', icon: Download, group: 'Tools' },
      { id: 'notices', label: 'Notice Board', icon: Megaphone, group: 'Tools' },
      { id: 'audit', label: 'Audit Log', icon: ScrollText, group: 'Tools' }
    ],
    CONTROLLER: [
      { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, group: 'Overview' },
      {
        id: 'datesheet',
        label: 'Exam Setup & Datesheet',
        icon: Calendar,
        group: 'Examination',
        redDot: datesheetRequestedForController && !datesheetPublished
      },
      { id: 'calendar', label: 'Exam Calendar', icon: CalendarDays, group: 'Examination' },
      {
        id: 'seating',
        label: 'Seating Plans (View)',
        icon: Grid,
        group: 'Examination'
      },
      {
        id: 'ufm',
        label: 'Paper Cancellations',
        icon: ShieldAlert,
        group: 'Examination',
        redDot: ufmCases.some(
          (u) => u.status === 'Cancellation Requested (Sent to Controller)'
        )
      },
      { id: 'results', label: 'Marks & Results', icon: Award, group: 'Results' },
      { id: 'analytics', label: 'Result Analytics', icon: TrendingUp, group: 'Results' },
      {
        id: 'revaluation',
        label: 'Re-check Requests',
        icon: FileSearch,
        group: 'Results',
        redDot: reval.some((r) => r.status === 'Pending')
      },
      { id: 'finder', label: 'Seat Finder', icon: MapPin, group: 'Tools' },
      { id: 'reports', label: 'Reports & Exports', icon: Download, group: 'Tools' },
      { id: 'notices', label: 'Notice Board', icon: Megaphone, group: 'Tools' },
      { id: 'audit', label: 'Audit Log', icon: ScrollText, group: 'Tools' }
    ],
    DEPUTY: [
      { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, group: 'Overview' },
      {
        id: 'datesheet',
        label: 'Datesheet Builder & HODs',
        icon: Calendar,
        group: 'Examination',
        redDot:
          DEPARTMENTS.some((d) => deptReviews[d]?.status === 'Rejected') ||
          Boolean(datesheetReturnRemark)
      },
      { id: 'calendar', label: 'Exam Calendar', icon: CalendarDays, group: 'Examination' },
      {
        id: 'seating',
        label: 'Daily Seating & Invigilators',
        icon: Grid,
        group: 'Examination',
        redDot:
          seatingPlan.roomAllocations.some((alloc) => {
            const t = teachers.find((teach) => teach.id === alloc.invigilatorId);
            return !t || t.invigilationStatus !== 'Available for Invigilation';
          })
      },
      { id: 'roster', label: 'Invigilation Roster', icon: ClipboardList, group: 'Examination' },
      { id: 'utilization', label: 'Hall Utilization', icon: Activity, group: 'Examination' },
      { id: 'attendance', label: 'Exam Attendance', icon: UserCheck, group: 'Examination' },
      {
        id: 'ufm',
        label: 'Cheating / UFM Cases',
        icon: ShieldAlert,
        group: 'Examination',
        redDot: ufmCases.some((u) => u.status === 'Reported to Deputy Controller')
      },
      { id: 'analytics', label: 'Result Analytics', icon: TrendingUp, group: 'Tools' },
      { id: 'admit', label: 'Admit Cards', icon: Ticket, group: 'Tools' },
      { id: 'finder', label: 'Seat Finder', icon: MapPin, group: 'Tools' },
      { id: 'reports', label: 'Reports & Exports', icon: Download, group: 'Tools' },
      { id: 'notices', label: 'Notice Board', icon: Megaphone, group: 'Tools' }
    ],
    HOD: [
      { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, group: 'Overview' },
      {
        id: 'datesheet',
        label: 'Datesheet Review',
        icon: FileText,
        group: 'Department',
        redDot: deptReviews[selectedHodDept]?.status === 'Pending Review'
      },
      { id: 'calendar', label: 'Exam Calendar', icon: CalendarDays, group: 'Department' },
      {
        id: 'teachers',
        label: 'Invigilator Availability',
        icon: UserCheck,
        group: 'Department'
      },
      {
        id: 'roster',
        label: 'Duty Roster',
        icon: ClipboardList,
        group: 'Department',
        redDot: Boolean(rosterDispatches[selectedHodDept] && !rosterDispatches[selectedHodDept].seen)
      },
      {
        id: 'ufm',
        label: 'Cheating / UFM Reports',
        icon: ShieldAlert,
        group: 'Department'
      },
      { id: 'analytics', label: 'Attendance Insights', icon: TrendingUp, group: 'Department' },
      { id: 'finder', label: 'Seat Finder', icon: MapPin, group: 'Tools' },
      { id: 'notices', label: 'Notice Board', icon: Megaphone, group: 'Tools' }
    ]
  };

  const handleEnterRole = (roleKey) => switchTo(roleKey, 'dashboard');

  const goTab = (id) => {
    setActiveTab(id);
    setSidebarOpen(false);
  };

  if (!currentRole) {
    const uniqueRolls = new Set(students.map((st) => st.rollNo)).size;
    const facts = {
      configured: examConfig.configured,
      examType: examConfig.examType,
      session: examConfig.session,
      papers: datesheet.length,
      candidates: uniqueRolls,
      halls: rooms.filter((r) => r.isAvailable).length,
      faculty: teachers.length,
      window: examConfig.configured
        ? `${shortDate(examConfig.startDate)} – ${shortDate(examConfig.endDate)}`
        : 'Not set'
    };
    return (
      <>
        <Login
          facts={facts}
          demoLogins={DEMO_LOGINS}
          departments={DEPARTMENTS}
          onAuthenticate={authenticate}
          onLogin={handleLogin}
          onSignUp={handleSignUp}
          onForgot={handleForgotPassword}
          onChangePassword={handleChangePassword}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  const activeRoleMeta = ROLES[currentRole];
  const currentNav = navConfig[currentRole] || [];
  const activeRolePermissions = permissions[currentRole] || {};
  const activeNavItem = currentNav.find((t) => t.id === activeTab) || currentNav[0];
  const personName =
    (currentUser && currentUser.name) ||
    (currentRole === 'HOD' ? HOD_PROFILES[selectedHodDept].name : activeRoleMeta.userName);
  const hasCalendar = currentRole !== 'ADMIN';

  const navGroups = currentNav.reduce((acc, item) => {
    let g = acc.find((x) => x.name === item.group);
    if (!g) {
      g = { name: item.group, items: [] };
      acc.push(g);
    }
    g.items.push(item);
    return acc;
  }, []);

  // Open items for the notification bell and the dashboard queue
  const notifications = (() => {
    const items = [];
    const push = (id, tone, title, detail, tab) => items.push({ id, tone, title, detail, tab });
    const unavailableAllocs = seatingPlan.roomAllocations.filter((alloc) => {
      const t = teachers.find((teach) => teach.id === alloc.invigilatorId);
      return !t || t.invigilationStatus !== 'Available for Invigilation';
    }).length;
    const ufmToController = ufmCases.filter(
      (u) => u.status === 'Cancellation Requested (Sent to Controller)'
    ).length;
    const ufmToDeputy = ufmCases.filter((u) => u.status === 'Reported to Deputy Controller').length;
    const rejected = DEPARTMENTS.filter((d) => deptReviews[d]?.status === 'Rejected');
    const feeHolds = new Set(students.filter((st) => st.eligibility !== 'Eligible').map((st) => st.rollNo)).size;
    const closedRooms = rooms.filter((r) => !r.isAvailable).length;
    const revalPending = reval.filter((r) => r.status === 'Pending').length;

    if (currentRole === 'CONTROLLER') {
      if (datesheetRequestedForController && !datesheetPublished)
        push('c-ds', 'rose', 'Datesheet awaiting your approval', 'The Deputy Controller has submitted the final datesheet.', 'datesheet');
      if (ufmToController > 0)
        push('c-ufm', 'rose', `${ufmToController} major cheating case${ufmToController > 1 ? 's' : ''}`, 'Sent by the Deputy Controller with his remarks, waiting for your decision.', 'ufm');
      if (revalPending > 0)
        push('c-rv', 'amber', `${revalPending} re-check request${revalPending > 1 ? 's' : ''} pending`, 'Start a review once the fee is paid.', 'revaluation');
    }
    if (currentRole === 'DEPUTY') {
      rejected.forEach((d) => push(`d-rej-${d}`, 'rose', `${d} rejected the datesheet`, deptReviews[d]?.feedback || 'Open the builder to read the feedback.', 'datesheet'));
      if (datesheetReturnRemark)
        push('d-ret', 'rose', 'Controller returned the datesheet', datesheetReturnRemark, 'datesheet');
      if (unavailableAllocs > 0)
        push('d-inv', 'amber', `${unavailableAllocs} hall${unavailableAllocs > 1 ? 's have' : ' has'} no available invigilator`, 'Replace the invigilator in the seating tab.', 'seating');
      if (ufmToDeputy > 0)
        push('d-ufm', 'amber', `${ufmToDeputy} cheating report${ufmToDeputy > 1 ? 's' : ''} to review`, 'Reported by HODs. Close minor cases yourself or send major ones to the Controller.', 'ufm');
    }
    if (currentRole === 'HOD') {
      if (deptReviews[selectedHodDept]?.status === 'Pending Review')
        push('h-ds', 'amber', 'Datesheet needs your review', `${selectedHodDept} papers are waiting for approval.`, 'datesheet');
      if (rosterDispatches[selectedHodDept] && !rosterDispatches[selectedHodDept].seen)
        push('h-ro', 'amber', 'Invigilation duty roster received', `The Deputy Controller sent the ${selectedHodDept} duty roster.`, 'roster');
    }
    if (currentRole === 'ADMIN') {
      const pendingAccounts = accounts.filter((a) => a.status === 'Pending approval').length;
      const resetRequests = accounts.filter((a) => a.resetRequested).length;
      if (pendingAccounts > 0)
        push('a-acc', 'rose', `${pendingAccounts} account${pendingAccounts > 1 ? 's' : ''} waiting for approval`, 'People who signed up cannot log in until you approve them.', 'accounts');
      if (resetRequests > 0)
        push('a-rst', 'amber', `${resetRequests} password reset request${resetRequests > 1 ? 's' : ''}`, 'Open Accounts & Passwords and reset the password.', 'accounts');
      if (closedRooms > 0)
        push('a-rm', 'amber', `${closedRooms} hall${closedRooms > 1 ? 's are' : ' is'} not usable`, 'Excluded from seating until marked available.', 'rooms');
      if (feeHolds > 0)
        push('a-fee', 'amber', `${feeHolds} student${feeHolds > 1 ? 's' : ''} on fee hold`, 'They will not receive admit cards or seats.', 'students');
    }
    return items;
  })();

  const ctx = {
    role: currentRole,
    roles: ROLES,
    departments: DEPARTMENTS,
    examConfig,
    rooms,
    teachers,
    courses,
    students,
    datesheet,
    deptReviews,
    datesheetPublished,
    datesheetRequestedForController,
    seatingPlan,
    attendanceByExam,
    resultsByExam,
    setResultsByExam,
    ufmCases,
    rosterDispatches,
    setRosterDispatches,
    hodNames: Object.fromEntries(Object.entries(HOD_PROFILES).map(([d, p]) => [d, p.name])),
    activityLog,
    notifications,
    selectedHodDept,
    setActiveTab: goTab,
    hasCalendar,
    notices,
    setNotices,
    reval,
    setReval,
    finderPreset,
    setFinderPreset,
    switchRole: switchTo,
    showToast
  };

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'is-collapsed' : ''}`}>
      <a href="#main" className="skip-link">Skip to content</a>

      <aside className={`app-sidebar ${sidebarOpen ? 'is-open' : ''}`} aria-label="Primary">
        <div className="sb-brand">
          <div className="seal" aria-hidden="true">NU</div>
          <div className="sb-brand-text">
            <strong>Northern University</strong>
            <span>Examination Office</span>
          </div>
          <button
            type="button"
            className="sb-collapse"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        <div className="sb-user">
          <div className="avatar" aria-hidden="true">{initials(personName)}</div>
          <div className="sb-user-text">
            <strong>{personName}</strong>
            <span>{activeRoleMeta.label}</span>
          </div>
        </div>

        {currentRole === 'HOD' && ENABLE_DEMO_ROLE_SWITCH && (
          <label className="sb-dept">
            <span>Department</span>
            <select
              value={selectedHodDept}
              onChange={(e) => setSelectedHodDept(e.target.value)}
              aria-label="Department"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </label>
        )}

        <nav className="sb-nav" aria-label="Workspace">
          {navGroups.map((g) => (
            <div className="sb-group" key={g.name}>
              <p className="sb-group-title">{g.name}</p>
              {g.items.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    title={tab.label}
                    onClick={() => goTab(tab.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`sb-item ${isActive ? 'is-active' : ''}`}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span className="sb-label">{tab.label}</span>
                    {tab.redDot && <span className="sb-dot" role="img" aria-label="Needs attention" />}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {ENABLE_DEMO_ROLE_SWITCH && (
        <div className="sb-switch">
          <p className="sb-group-title">Quick switch (demo shortcut)</p>
          <div className="sb-switch-grid">
            {Object.values(ROLES).map((r) => {
              const count = roleAlerts[r.key] || 0;
              return (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => handleEnterRole(r.key)}
                  className={currentRole === r.key ? 'is-active' : ''}
                  aria-pressed={currentRole === r.key}
                >
                  {r.shortLabel.replace(' Portal', '').replace('Deputy Controller', 'Deputy')}
                  {count > 0 && <span className="sb-count">{count}</span>}
                </button>
              );
            })}
          </div>
        </div>
        )}

        <div className="sb-foot">
          <button type="button" title="DB scope" onClick={() => setIsDbScopeOpen(true)}>
            <Database size={17} aria-hidden="true" />
            <span className="sb-label">Database scope</span>
          </button>
          <button
            type="button"
            title="Restart from scratch"
            className={resetArmed ? 'is-armed' : ''}
            onClick={() => {
              if (!resetArmed) {
                setResetArmed(true);
                setTimeout(() => setResetArmed(false), 4000);
              } else {
                setResetArmed(false);
                handleResetDemo();
              }
            }}
          >
            <RotateCcw size={17} aria-hidden="true" />
            <span className="sb-label">{resetArmed ? 'Click again to confirm' : 'Restart from scratch'}</span>
          </button>
          <button type="button" title="Sign out" onClick={handleSignOut}>
            <LogOut size={17} aria-hidden="true" />
            <span className="sb-label">Sign out</span>
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="sb-scrim" onClick={() => setSidebarOpen(false)} aria-hidden="true" />}

      <div className="app-main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn topbar-menu"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <div className="topbar-title">
            <p className="crumbs">{activeRoleMeta.label}{activeNavItem.group ? ` / ${activeNavItem.group}` : ''}</p>
            <h1>{activeNavItem.label}</h1>
          </div>
          <button
            type="button"
            className={`term-chip ${examConfig.configured ? 'is-set' : ''}`}
            onClick={() => switchTo('CONTROLLER', 'datesheet')}
            title={examConfig.configured ? 'Open the examination term setup' : 'No term is set yet. Open the term setup as Controller'}
          >
            <span className="term-dot" aria-hidden="true" />
            {examConfig.configured
              ? `${examConfig.session} · ${examConfig.examType.replace(' Examination', '')} · ${shortDate(examConfig.startDate)} – ${shortDate(examConfig.endDate)}`
              : 'No term set yet'}
          </button>
          <button type="button" className="cmdk-trigger" onClick={() => setPaletteOpen(true)} aria-label="Open command palette">
            <Search size={15} aria-hidden="true" />
            <span>Search or jump to…</span>
            <kbd>Ctrl K</kbd>
          </button>
          <NotificationBell items={notifications} onPick={goTab} />
        </header>

        <main id="main" className="workspace">
          <div key={resetCount} ref={pageRef} className="page page-enter">
          {EXTRA_TABS.includes(activeTab) ? (
            <ExtrasView tab={activeTab} ctx={ctx} />
          ) : (
            <>
        {currentRole === 'ADMIN' && (
          <AdminPortal
            activeTab={activeTab}
            rooms={rooms}
            setRooms={setRooms}
            teachers={teachers}
            setTeachers={setTeachers}
            courses={courses}
            setCourses={setCourses}
            students={students}
            setStudents={setStudents}
            accounts={accounts}
            setAccounts={setAccounts}
            permissions={permissions}
            setPermissions={setPermissions}
            datesheet={datesheet}
            seatingPlan={seatingPlan}
            showToast={showToast}
          />
        )}

        {currentRole === 'CONTROLLER' && (
          <ControllerPortal
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            examConfig={examConfig}
            setExamConfig={setExamConfig}
            datesheet={datesheet}
            deptReviews={deptReviews}
            datesheetRequestedForController={datesheetRequestedForController}
            setDatesheetRequestedForController={setDatesheetRequestedForController}
            datesheetPublished={datesheetPublished}
            setDatesheetPublished={setDatesheetPublished}
            datesheetReturnRemark={datesheetReturnRemark}
            setDatesheetReturnRemark={setDatesheetReturnRemark}
            seatingPlan={seatingPlan}
            setSeatingPlan={setSeatingPlan}
            teachers={teachers}
            students={students}
            resultsByExam={resultsByExam}
            setResultsByExam={setResultsByExam}
            attendanceByExam={attendanceByExam}
            ufmCases={ufmCases}
            setUfmCases={setUfmCases}
            courses={courses}
            showToast={showToast}
          />
        )}

        {currentRole === 'DEPUTY' && (
          <DeputyPortal
            activeTab={activeTab}
            examConfig={examConfig}
            rooms={rooms}
            courses={courses}
            students={students}
            teachers={teachers}
            datesheet={datesheet}
            setDatesheet={setDatesheet}
            deptReviews={deptReviews}
            setDeptReviews={setDeptReviews}
            datesheetRequestedForController={datesheetRequestedForController}
            setDatesheetRequestedForController={setDatesheetRequestedForController}
            datesheetPublished={datesheetPublished}
            datesheetReturnRemark={datesheetReturnRemark}
            setDatesheetReturnRemark={setDatesheetReturnRemark}
            seatingPlan={seatingPlan}
            setSeatingPlan={setSeatingPlan}
            attendanceByExam={attendanceByExam}
            setAttendanceByExam={setAttendanceByExam}
            ufmCases={ufmCases}
            setUfmCases={setUfmCases}
            onSwitchRole={switchTo}
            showToast={showToast}
          />
        )}

        {currentRole === 'HOD' && (
          <HodPortal
            activeTab={activeTab}
            selectedHodDept={selectedHodDept}
            setSelectedHodDept={setSelectedHodDept}
            datesheet={datesheet}
            deptReviews={deptReviews}
            setDeptReviews={setDeptReviews}
            teachers={teachers}
            setTeachers={setTeachers}
            courses={courses}
            ufmCases={ufmCases}
            setUfmCases={setUfmCases}
            lockedDept={!ENABLE_DEMO_ROLE_SWITCH}
            userName={currentUser ? currentUser.name : ''}
            showToast={showToast}
            datesheetRequestedForController={datesheetRequestedForController}
            datesheetPublished={datesheetPublished}
          />
        )}
            </>
          )}
          </div>
        </main>
      </div>

      {/* Dynamic Database Scope Modal */}
      <Modal
        isOpen={isDbScopeOpen}
        onClose={() => setIsDbScopeOpen(false)}
        title={`Database Access Scope — ${activeRoleMeta.label}`}
        subtitle="Live table-level privileges enforced by the Admin RBAC Permissions Matrix"
      >
        <div className="space-y-3 text-xs">
          {DB_TABLES.map((tbl) => {
            const perms = activeRolePermissions[tbl.id] || [];
            return (
              <div
                key={tbl.id}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-mono font-bold text-slate-900">{tbl.name}</div>
                  <div className="text-[11px] text-slate-500">{tbl.description}</div>
                </div>
                <div className="flex flex-wrap gap-1 shrink-0">
                  {perms.length === 0 ? (
                    <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                      NO ACCESS
                    </span>
                  ) : (
                    perms.map((p) => (
                      <span
                        key={p}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold text-white ${
                          p === 'APPROVE'
                            ? 'bg-emerald-600'
                            : p === 'WRITE'
                            ? 'bg-blue-600'
                            : 'bg-slate-800'
                        }`}
                      >
                        {p}
                      </span>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        navItems={currentNav}
        activeTab={activeTab}
        roles={ROLES}
        currentRole={currentRole}
        students={students}
        onNavigate={(tab) => { goTab(tab); setPaletteOpen(false); }}
        onSwitchRole={(roleKey) => switchTo(roleKey, 'dashboard')}
        onPickStudent={(roll) => { setFinderPreset(roll); goTab('finder'); setPaletteOpen(false); }}
      />
      <ToastStack toasts={toasts} />
    </div>
  );
}

function addDaysIso(iso, days) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function countExamDays(start, end) {
  if (!start || !end || start > end) return 0;
  let count = 0;
  for (let d = start; d <= end; d = addDaysIso(d, 1)) {
    if (new Date(`${d}T00:00:00Z`).getUTCDay() !== 0) count += 1;
  }
  return count;
}

function shortDate(iso) {
  if (!iso) return '—';
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function ToastStack({ toasts }) {
  if (!toasts || toasts.length === 0) return null;
  const icon = { success: CheckCircle, error: XCircle, warning: AlertTriangle, info: Bell };
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => {
        const Icon = icon[t.type] || Bell;
        return (
          <div key={t.id} className={`toast toast-${t.type || 'info'}`}>
            <Icon className="toast-icon" size={18} aria-hidden="true" />
            <span>{t.message}</span>
            <i className="toast-bar" aria-hidden="true" />
          </div>
        );
      })}
    </div>
  );
}
