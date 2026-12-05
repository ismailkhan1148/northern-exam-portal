// ============================================================================
// Northern University demo dataset (deterministic: same data on every load)
//   1,000 students across BS, MS, MPhil and PhD programmes
//   100 faculty members across every academic designation
//   14 halls, 66 courses and a 66-paper datesheet built from them
// ============================================================================

import { generateDatesheet, MORNING, EVENING } from './scheduler.js';

export const DESIGNATIONS = [
  'Rector',
  'Pro Rector',
  'Dean',
  'Associate Dean',
  'Head of Department',
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Senior Lecturer',
  'Lecturer',
  'Junior Lecturer',
  'Visiting Faculty',
  'Lab Engineer',
  'Teaching Assistant'
];

const MALE_FIRST = [
  'Ali', 'Ahmed', 'Usman', 'Bilal', 'Hamza', 'Hassan', 'Hussain', 'Saad', 'Faisal', 'Imran',
  'Kamran', 'Naveed', 'Tariq', 'Zubair', 'Waqas', 'Adnan', 'Asad', 'Danish', 'Farhan', 'Junaid',
  'Kashif', 'Luqman', 'Majid', 'Nadeem', 'Omar', 'Qasim', 'Rizwan', 'Shahid', 'Talha', 'Umair',
  'Yasir', 'Zeeshan', 'Arslan', 'Fahad', 'Haris', 'Irfan', 'Jawad', 'Khurram', 'Mubashir', 'Noman',
  'Owais', 'Raheel', 'Salman', 'Taimoor', 'Wasim', 'Atif', 'Babar', 'Daniyal', 'Ehsan', 'Furqan',
  'Haroon', 'Ibrahim', 'Jamal', 'Kareem', 'Maaz', 'Naeem', 'Obaid', 'Parvez', 'Rehan', 'Sohail'
];
const FEMALE_FIRST = [
  'Ayesha', 'Fatima', 'Zainab', 'Maryam', 'Sana', 'Hira', 'Noor', 'Mahnoor', 'Khadija', 'Amna',
  'Bushra', 'Iqra', 'Laiba', 'Nimra', 'Rabia', 'Sadia', 'Tahira', 'Uzma', 'Wajiha', 'Yasmin',
  'Zara', 'Aiman', 'Areeba', 'Dua', 'Eman', 'Farah', 'Hafsa', 'Isra', 'Javeria', 'Kinza',
  'Lubna', 'Madiha', 'Nadia', 'Palwasha', 'Rida', 'Saba', 'Tooba', 'Urooj', 'Aroosa', 'Bisma',
  'Anam', 'Mehwish', 'Rubab', 'Shaista', 'Sidra', 'Tehmina', 'Zoya', 'Alina', 'Komal', 'Ushna'
];
const SURNAMES = [
  'Khan', 'Ahmed', 'Ali', 'Hussain', 'Malik', 'Sheikh', 'Qureshi', 'Siddiqui', 'Farooqi', 'Raza',
  'Butt', 'Chaudhry', 'Mirza', 'Abbasi', 'Awan', 'Baig', 'Dar', 'Gillani', 'Hashmi', 'Iqbal',
  'Javed', 'Kayani', 'Lodhi', 'Mughal', 'Niazi', 'Orakzai', 'Pasha', 'Qazi', 'Rana', 'Saleem',
  'Tahir', 'Usmani', 'Waheed', 'Yousafzai', 'Zaidi', 'Afridi', 'Bangash', 'Durrani', 'Ghauri', 'Hayat',
  'Jadoon', 'Khattak', 'Marwat', 'Nawaz', 'Paracha', 'Rehman', 'Shah', 'Tanoli', 'Wazir', 'Yaqoob',
  'Zafar', 'Akhtar', 'Bhatti', 'Gondal', 'Kiani', 'Latif', 'Mehmood', 'Naqvi', 'Rizvi', 'Sultan'
];
const FIRST = [...MALE_FIRST.map((n) => ({ n, f: false })), ...FEMALE_FIRST.map((n) => ({ n, f: true }))];
const COMBOS = FIRST.length * SURNAMES.length;

const usedNames = new Set();
let nameCounter = 0;
function nextPerson() {
  for (;;) {
    const p = (nameCounter * 397 + 11) % COMBOS;
    nameCounter += 1;
    const first = FIRST[p % FIRST.length];
    const last = SURNAMES[Math.floor(p / FIRST.length) % SURNAMES.length];
    const name = `${first.n} ${last}`;
    if (!usedNames.has(name)) {
      usedNames.add(name);
      return { first: first.n, last, name, female: first.f };
    }
  }
}

// ----------------------------------------------------------------------------
// Halls (every hall is at most 8 x 8, the same limit the Admin form enforces)
// ----------------------------------------------------------------------------
const hall = (id, name, block, rows, cols, ok = true, reason = '') => ({
  id, name, block, rows, cols, capacity: rows * cols, isAvailable: ok, unavailableReason: reason
});

export const UNIVERSITY_ROOMS = [
  hall('RM-01', 'Main Exam Hall A', 'Academic Block I', 8, 8),
  hall('RM-02', 'Main Exam Hall B', 'Academic Block I', 8, 8),
  hall('RM-03', 'Engineering Block Room 104', 'Engineering Wing', 6, 8),
  hall('RM-04', 'Auditorium Annex Hall', 'Central Complex', 8, 8, false, 'HVAC maintenance & biometric scanner calibration'),
  hall('RM-05', 'Science Block Room 201', 'Science Block', 7, 8),
  hall('RM-06', 'Central Library Hall', 'Central Complex', 8, 8),
  hall('RM-07', 'Engineering Block Room 208', 'Engineering Wing', 6, 8, false, 'Projector and electrical maintenance'),
  hall('RM-08', 'Academic Block II Hall C', 'Academic Block II', 8, 8),
  hall('RM-09', 'Academic Block II Room 301', 'Academic Block II', 6, 8),
  hall('RM-10', 'Management Block Seminar Hall', 'Management Block', 8, 8),
  hall('RM-11', 'Computer Lab Complex Hall', 'Computing Wing', 7, 8),
  hall('RM-12', 'Convocation Hall Annex', 'Central Complex', 8, 8),
  hall('RM-13', 'Mechanical Workshop Hall', 'Engineering Wing', 6, 8),
  hall('RM-14', 'Research Centre Hall', 'Research Block', 8, 8)
];

// ----------------------------------------------------------------------------
// Cohorts: one row per programme and semester. Every student in a cohort sits
// every course of that cohort.
// ----------------------------------------------------------------------------
const CS = 'Computer Science';
const EE = 'Electrical Engineering';
const ME = 'Mechanical Engineering';

const cohort = (department, program, level, semester, prefix, size, courses) => ({
  department, program, level, semester, prefix, size, courses
});

const COHORTS = [
  // ---- BS: Computer Science and Software Engineering
  cohort(CS, 'BSCS', 'BS', '1st Semester', 'NU-26-CS', 64, [
    ['CS-101', 'Programming Fundamentals'], ['CS-103', 'Applied Physics'], ['CS-105', 'Calculus & Analytical Geometry']
  ]),
  cohort(CS, 'BSCS', 'BS', '3rd Semester', 'NU-24-CS', 62, [
    ['CS-205', 'Object Oriented Programming'], ['CS-210', 'Discrete Mathematics'], ['CS-212', 'Computer Organization & Assembly']
  ]),
  cohort(CS, 'BSCS', 'BS', '5th Semester', 'NU-23-CS', 60, [
    ['CS-301', 'Data Structures & Algorithms'], ['CS-302', 'Database Systems'], ['CS-304', 'Operating Systems']
  ]),
  cohort(CS, 'BSCS', 'BS', '7th Semester', 'NU-22-CS', 58, [
    ['CS-401', 'Software Engineering'], ['CS-410', 'Artificial Intelligence'], ['CS-415', 'Information Security']
  ]),
  cohort(CS, 'BSSE', 'BS', '3rd Semester', 'NU-24-SE', 48, [
    ['SE-201', 'Software Requirements Engineering'], ['SE-203', 'Object Oriented Analysis & Design'], ['SE-205', 'Data Structures']
  ]),
  cohort(CS, 'BSSE', 'BS', '5th Semester', 'NU-23-SE', 44, [
    ['SE-301', 'Software Architecture & Design'], ['SE-303', 'Software Quality Assurance'], ['SE-305', 'Web Engineering']
  ]),
  // ---- BS: Electrical Engineering
  cohort(EE, 'BSEE', 'BS', '1st Semester', 'NU-26-EE', 56, [
    ['EE-101', 'Linear Circuit Analysis'], ['EE-103', 'Applied Physics'], ['EE-105', 'Calculus & Linear Algebra']
  ]),
  cohort(EE, 'BSEE', 'BS', '3rd Semester', 'NU-24-EE', 58, [
    ['EE-204', 'Circuit Analysis II'], ['EE-201', 'Electronic Devices & Circuits'], ['EE-207', 'Signals & Systems']
  ]),
  cohort(EE, 'BSEE', 'BS', '5th Semester', 'NU-23-EE', 52, [
    ['EE-305', 'Digital Signal Processing'], ['EE-302', 'Control Systems'], ['EE-308', 'Electromagnetic Theory']
  ]),
  cohort(EE, 'BSEE', 'BS', '7th Semester', 'NU-22-EE', 44, [
    ['EE-401', 'Power Systems'], ['EE-405', 'Power Electronics'], ['EE-410', 'VLSI Design']
  ]),
  // ---- BS: Mechanical Engineering
  cohort(ME, 'BSME', 'BS', '1st Semester', 'NU-26-ME', 52, [
    ['ME-101', 'Engineering Drawing'], ['ME-103', 'Workshop Practice'], ['ME-107', 'Applied Chemistry']
  ]),
  cohort(ME, 'BSME', 'BS', '3rd Semester', 'NU-24-ME', 56, [
    ['ME-105', 'Engineering Mechanics'], ['ME-203', 'Thermodynamics I'], ['ME-206', 'Fluid Mechanics']
  ]),
  cohort(ME, 'BSME', 'BS', '5th Semester', 'NU-23-ME', 50, [
    ['ME-302', 'Manufacturing Processes'], ['ME-305', 'Heat Transfer'], ['ME-308', 'Machine Design']
  ]),
  cohort(ME, 'BSME', 'BS', '7th Semester', 'NU-22-ME', 46, [
    ['ME-401', 'Mechatronics'], ['ME-404', 'Refrigeration & Air Conditioning'], ['ME-407', 'Finite Element Methods']
  ]),
  // ---- MS / MPhil / PhD: Computer Science
  cohort(CS, 'MSCS', 'MS', '1st Semester', 'NU-26-MSCS', 36, [['CS-501', 'Advanced Algorithms'], ['CS-503', 'Research Methodology']]),
  cohort(CS, 'MSCS', 'MS', '3rd Semester', 'NU-25-MSCS', 30, [['CS-601', 'Machine Learning'], ['CS-603', 'Distributed Systems']]),
  cohort(CS, 'MPhil CS', 'MPhil', '2nd Semester', 'NU-25-MPCS', 18, [['CS-701', 'Advanced Research Methods'], ['CS-703', 'Advanced Database Systems']]),
  cohort(CS, 'PhD CS', 'PhD', '2nd Semester', 'NU-24-PHCS', 22, [['CS-801', 'Advanced Topics in Artificial Intelligence'], ['CS-803', 'Doctoral Research Seminar']]),
  // ---- Electrical Engineering
  cohort(EE, 'MSEE', 'MS', '1st Semester', 'NU-26-MSEE', 26, [['EE-501', 'Advanced Digital Signal Processing'], ['EE-503', 'Research Methodology']]),
  cohort(EE, 'MSEE', 'MS', '3rd Semester', 'NU-25-MSEE', 22, [['EE-601', 'Smart Grid Technologies'], ['EE-603', 'Wireless Communication Systems']]),
  cohort(EE, 'MPhil EE', 'MPhil', '2nd Semester', 'NU-25-MPEE', 12, [['EE-701', 'Advanced Power Systems'], ['EE-703', 'Research Seminar']]),
  cohort(EE, 'PhD EE', 'PhD', '2nd Semester', 'NU-24-PHEE', 16, [['EE-801', 'Advanced Topics in Power Electronics'], ['EE-803', 'Doctoral Research Seminar']]),
  // ---- Mechanical Engineering
  cohort(ME, 'MSME', 'MS', '1st Semester', 'NU-26-MSME', 24, [['ME-501', 'Advanced Thermodynamics'], ['ME-503', 'Research Methodology']]),
  cohort(ME, 'MSME', 'MS', '3rd Semester', 'NU-25-MSME', 20, [['ME-601', 'Computational Fluid Dynamics'], ['ME-603', 'Advanced Manufacturing']]),
  cohort(ME, 'MPhil ME', 'MPhil', '2nd Semester', 'NU-25-MPME', 10, [['ME-701', 'Advanced Materials Science'], ['ME-703', 'Research Seminar']]),
  cohort(ME, 'PhD ME', 'PhD', '2nd Semester', 'NU-24-PHME', 14, [['ME-801', 'Advanced Topics in Energy Systems'], ['ME-803', 'Doctoral Research Seminar']])
];

// ----------------------------------------------------------------------------
// Courses and students
// ----------------------------------------------------------------------------
export const UNIVERSITY_COURSES = [];
const courseOfCode = {};
COHORTS.forEach((c) => {
  c.courses.forEach(([code, title]) => {
    const course = {
      id: `CRS-${String(UNIVERSITY_COURSES.length + 1).padStart(2, '0')}`,
      code,
      title,
      department: c.department,
      program: c.program,
      level: c.level,
      semester: c.semester,
      studentsCount: c.size,
      rollPrefix: c.prefix
    };
    UNIVERSITY_COURSES.push(course);
    courseOfCode[code] = course;
  });
});

// Names that other seeded records (UFM cases) already refer to
const NAME_OVERRIDES = {
  'NU-23-ME-019': 'Hamza Tariq',
  'NU-23-CS-028': 'Zainab Tariq',
  'NU-24-EE-014': 'Waqas Ahmad',
  'NU-23-CS-041': 'Anum Zahra',
  'NU-23-ME-022': 'Faisal Iqbal'
};

Object.values(NAME_OVERRIDES).forEach((n) => usedNames.add(n));

export const UNIVERSITY_STUDENTS = [];
COHORTS.forEach((c) => {
  for (let n = 1; n <= c.size; n++) {
    const rollNo = `${c.prefix}-${String(n).padStart(3, '0')}`;
    const person = nextPerson();
    const name = NAME_OVERRIDES[rollNo] || person.name;
    const onHold = n % 23 === 0;
    c.courses.forEach(([code]) => {
      const course = courseOfCode[code];
      UNIVERSITY_STUDENTS.push({
        id: `ST-${course.id}-${String(n).padStart(3, '0')}`,
        rollNo,
        name,
        email: `${rollNo.toLowerCase().replaceAll('-', '.')}@student.northern.edu.pk`,
        department: c.department,
        program: c.program,
        level: c.level,
        semester: c.semester,
        courseCode: code,
        feeStatus: onHold ? 'Pending' : 'Cleared',
        eligibility: onHold ? 'Fee Hold' : 'Eligible'
      });
    });
  }
});

// ----------------------------------------------------------------------------
// Faculty: 100 members. The first 12 are the original seed records.
// ----------------------------------------------------------------------------
const AVAIL = 'Available for Invigilation';
const UNAVAIL = 'Unavailable';

const ORIGINAL_TEACHERS = [
  { id: 'TCH-01', empId: 'NU-FAC-101', name: 'Ms. Ayesha Siddiqui', email: 'ayesha.cs@northern.edu.pk', department: CS, designation: 'Lecturer', invigilationStatus: AVAIL },
  { id: 'TCH-02', empId: 'NU-FAC-102', name: 'Dr. Salman Qureshi', email: 'salman.cs@northern.edu.pk', department: CS, designation: 'Assistant Professor', invigilationStatus: AVAIL },
  { id: 'TCH-03', empId: 'NU-FAC-201', name: 'Engr. Usman Farooq', email: 'usman.ee@northern.edu.pk', department: EE, designation: 'Lecturer', invigilationStatus: AVAIL },
  { id: 'TCH-04', empId: 'NU-FAC-202', name: 'Engr. Hina Javed', email: 'hina.ee@northern.edu.pk', department: EE, designation: 'Assistant Professor', invigilationStatus: AVAIL },
  { id: 'TCH-05', empId: 'NU-FAC-301', name: 'Engr. Hamza Tariq', email: 'hamza.me@northern.edu.pk', department: ME, designation: 'Lecturer', invigilationStatus: AVAIL },
  { id: 'TCH-06', empId: 'NU-FAC-302', name: 'Dr. Rabia Basri', email: 'rabia.me@northern.edu.pk', department: ME, designation: 'Associate Professor', invigilationStatus: UNAVAIL, invigilationNote: 'On leave' },
  { id: 'TCH-07', empId: 'NU-FAC-103', name: 'Dr. Mariam Khalid', email: 'mariam.cs@northern.edu.pk', department: CS, designation: 'Assistant Professor', invigilationStatus: AVAIL },
  { id: 'TCH-08', empId: 'NU-FAC-104', name: 'Mr. Saad Rehman', email: 'saad.cs@northern.edu.pk', department: CS, designation: 'Lecturer', invigilationStatus: AVAIL },
  { id: 'TCH-09', empId: 'NU-FAC-203', name: 'Dr. Noman Aziz', email: 'noman.ee@northern.edu.pk', department: EE, designation: 'Associate Professor', invigilationStatus: AVAIL },
  { id: 'TCH-10', empId: 'NU-FAC-204', name: 'Ms. Sana Rauf', email: 'sana.ee@northern.edu.pk', department: EE, designation: 'Lecturer', invigilationStatus: UNAVAIL, invigilationNote: 'On leave' },
  { id: 'TCH-11', empId: 'NU-FAC-303', name: 'Dr. Farhan Yousaf', email: 'farhan.me@northern.edu.pk', department: ME, designation: 'Assistant Professor', invigilationStatus: AVAIL },
  { id: 'TCH-12', empId: 'NU-FAC-401', name: 'Dr. Sanaullah Khan', email: 'sanaullah.math@northern.edu.pk', department: CS, designation: 'Professor', invigilationStatus: AVAIL }
];
// Reserve the original names so generated people never duplicate them
ORIGINAL_TEACHERS.forEach((t) => usedNames.add(t.name.replace(/^(Prof\. Dr\.|Dr\.|Mr\.|Ms\.|Engr\.)\s*/, '')));

const ADMIN_DEPT = 'University Administration';
const EXEMPT_NOTE = {
  Rector: 'Exempt: senior management',
  'Pro Rector': 'Exempt: senior management',
  Dean: 'Exempt: senior management',
  'Associate Dean': 'Exempt: senior management',
  'Head of Department': 'Exempt: department examination duties'
};

// How many of each designation to add on top of the 12 original records
const TO_ADD = [
  ['Rector', 1], ['Pro Rector', 1], ['Dean', 2], ['Associate Dean', 2], ['Head of Department', 3],
  ['Professor', 7], ['Associate Professor', 9], ['Assistant Professor', 16], ['Senior Lecturer', 14],
  ['Lecturer', 15], ['Junior Lecturer', 6], ['Visiting Faculty', 6], ['Lab Engineer', 4], ['Teaching Assistant', 2]
];

const HOD_FIXED = {
  [CS]: { name: 'Dr. Tariq Mahmood', email: 'hod.cs@northern.edu.pk' },
  [EE]: { name: 'Engr. Kamran Shah', email: 'hod.ee@northern.edu.pk' },
  [ME]: { name: 'Engr. Bilal Afridi', email: 'hod.me@northern.edu.pk' }
};
['Tariq Mahmood', 'Kamran Shah', 'Bilal Afridi'].forEach((n) => usedNames.add(n));

const DEPT_CYCLE = [CS, CS, EE, ME, CS, EE, ME, EE, ME, CS];
const LEAVE_NOTES = ['On leave', 'Attending conference', 'Sabbatical leave', 'Examiner duty at another campus'];
const empCounter = { [CS]: 105, [EE]: 205, [ME]: 304, [ADMIN_DEPT]: 1 };

function titleFor(designation, department, female, i) {
  if (['Rector', 'Pro Rector', 'Dean', 'Professor'].includes(designation)) return 'Prof. Dr.';
  if (['Associate Dean', 'Associate Professor', 'Assistant Professor', 'Head of Department'].includes(designation)) return 'Dr.';
  if (designation === 'Lab Engineer') return 'Engr.';
  if (designation === 'Visiting Faculty') return i % 2 === 0 ? 'Dr.' : female ? 'Ms.' : 'Mr.';
  if (department !== CS && designation !== 'Teaching Assistant') return 'Engr.';
  return female ? 'Ms.' : 'Mr.';
}

const GENERATED_TEACHERS = [];
let teacherSeq = 13;
let deptPick = 0;
let leaveIdx = 0;
TO_ADD.forEach(([designation, count]) => {
  for (let i = 0; i < count; i++) {
    const leadership = ['Rector', 'Pro Rector', 'Dean', 'Associate Dean'].includes(designation);
    let department;
    if (leadership) department = ADMIN_DEPT;
    else if (designation === 'Head of Department') department = [CS, EE, ME][i];
    else department = DEPT_CYCLE[deptPick++ % DEPT_CYCLE.length];

    const num = empCounter[department]++;
    const id = `TCH-${String(teacherSeq++).padStart(2, '0')}`;
    let name;
    let email;
    if (designation === 'Head of Department') {
      name = HOD_FIXED[department].name;
      email = HOD_FIXED[department].email;
    } else {
      const p = nextPerson();
      name = `${titleFor(designation, department, p.female, i)} ${p.name}`;
      email = `${p.first.toLowerCase()}.${p.last.toLowerCase()}@northern.edu.pk`;
    }
    const empId =
      department === ADMIN_DEPT ? `NU-ADM-${String(num).padStart(3, '0')}` : `NU-FAC-${num}`;

    let invigilationStatus = AVAIL;
    let invigilationNote;
    if (EXEMPT_NOTE[designation]) {
      invigilationStatus = UNAVAIL;
      invigilationNote = EXEMPT_NOTE[designation];
    } else if (GENERATED_TEACHERS.length % 11 === 6 && leaveIdx < 7) {
      invigilationStatus = UNAVAIL;
      invigilationNote = LEAVE_NOTES[leaveIdx++ % LEAVE_NOTES.length];
    }
    const t = { id, empId, name, email, department, designation, invigilationStatus };
    if (invigilationNote) t.invigilationNote = invigilationNote;
    GENERATED_TEACHERS.push(t);
  }
});

export const UNIVERSITY_TEACHERS = [...ORIGINAL_TEACHERS, ...GENERATED_TEACHERS];

// ----------------------------------------------------------------------------
// Datesheet: the original 12 papers stay where they were seeded; the generator
// places the other 54 so that every exam day has 1 to 3 papers.
// ----------------------------------------------------------------------------
export const UNIVERSITY_EXAM_WINDOW = { startDate: '2026-11-24', endDate: '2026-12-24' };

const ORIGINAL_DATESHEET = [
  { id: 'DS-01', date: '2026-11-24', shift: MORNING, courseCode: 'CS-301', roomId: 'RM-01' },
  { id: 'DS-02', date: '2026-11-24', shift: MORNING, courseCode: 'EE-204', roomId: 'RM-02' },
  { id: 'DS-03', date: '2026-11-25', shift: MORNING, courseCode: 'ME-105', roomId: 'RM-03' },
  { id: 'DS-04', date: '2026-11-26', shift: MORNING, courseCode: 'CS-302', roomId: 'RM-01' },
  { id: 'DS-05', date: '2026-11-25', shift: EVENING, courseCode: 'CS-304', roomId: 'RM-02' },
  { id: 'DS-06', date: '2026-11-27', shift: MORNING, courseCode: 'CS-205', roomId: 'RM-05' },
  { id: 'DS-07', date: '2026-11-27', shift: MORNING, courseCode: 'EE-305', roomId: 'RM-06' },
  { id: 'DS-08', date: '2026-11-28', shift: MORNING, courseCode: 'ME-203', roomId: 'RM-06' },
  { id: 'DS-09', date: '2026-11-28', shift: MORNING, courseCode: 'CS-401', roomId: 'RM-01' },
  { id: 'DS-10', date: '2026-11-29', shift: MORNING, courseCode: 'EE-401', roomId: 'RM-02' },
  { id: 'DS-11', date: '2026-11-29', shift: MORNING, courseCode: 'ME-302', roomId: 'RM-05' },
  { id: 'DS-12', date: '2026-11-30', shift: MORNING, courseCode: 'CS-210', roomId: 'RM-06' }
];

const generated = generateDatesheet({
  courses: UNIVERSITY_COURSES,
  rooms: UNIVERSITY_ROOMS,
  students: UNIVERSITY_STUDENTS,
  startDate: UNIVERSITY_EXAM_WINDOW.startDate,
  endDate: UNIVERSITY_EXAM_WINDOW.endDate,
  maxPerDay: 3,
  skipSundays: true,
  fixed: ORIGINAL_DATESHEET
});

export const UNIVERSITY_DATESHEET = generated.exams;
