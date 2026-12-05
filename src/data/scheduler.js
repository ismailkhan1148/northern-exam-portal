// ============================================================================
// One-click datesheet generator
//
// Rules it follows:
//   - between 1 and `maxPerDay` papers on any exam day, spread evenly over the window
//   - a programme/semester never has two papers on the same day
//   - papers of one programme are spaced apart as far as the window allows
//   - every paper gets an available hall with enough seats; no hall is used
//     twice in the same shift
//   - Sundays are skipped unless asked otherwise
// Whatever cannot be placed is reported, so the Deputy Controller can fix it by hand.
// ============================================================================

export const MORNING = 'Morning (09:00 AM)';
export const EVENING = 'Evening (02:00 PM)';

const toDate = (s) => new Date(`${s}T00:00:00Z`);
const fmt = (d) => d.toISOString().slice(0, 10);
const isSunday = (s) => toDate(s).getUTCDay() === 0;
const daysBetween = (a, b) => Math.abs(Math.round((toDate(b) - toDate(a)) / 86400000));

function enumerateDays(start, end) {
  const out = [];
  if (!start || !end || start > end) return out;
  for (let d = toDate(start); fmt(d) <= end; d = new Date(d.getTime() + 86400000)) out.push(fmt(d));
  return out;
}

const cohortKey = (c) => `${c.program}|${c.semester}`;

/**
 * @param {object} o
 * @param {Array}  o.courses     course catalogue ({code,title,department,program,semester,studentsCount})
 * @param {Array}  o.rooms       halls ({id,capacity,isAvailable})
 * @param {Array}  [o.students]  enrollment rows, used to size each paper
 * @param {string} o.startDate   first possible exam day (YYYY-MM-DD)
 * @param {string} o.endDate     last possible exam day
 * @param {number} [o.maxPerDay] 1, 2 or 3 papers per day
 * @param {boolean}[o.skipSundays]
 * @param {Array}  [o.fixed]     papers that must stay where they are ({id,date,shift,courseCode,roomId})
 * @param {object} [o.reuseIds]  courseCode -> existing exam id, so attendance and results keep their link
 */
export function generateDatesheet({
  courses,
  rooms,
  students = [],
  startDate,
  endDate,
  maxPerDay = 3,
  skipSundays = true,
  fixed = [],
  reuseIds = {}
}) {
  const byCode = Object.fromEntries(courses.map((c) => [c.code, c]));
  const enrolled = {};
  students.forEach((s) => { enrolled[s.courseCode] = (enrolled[s.courseCode] || 0) + 1; });
  const sizeOf = (code) => enrolled[code] || byCode[code]?.studentsCount || 0;

  const fixedList = fixed.filter((f) => byCode[f.courseCode]);
  const fixedCodes = new Set(fixedList.map((f) => f.courseCode));
  const fixedDates = new Set(fixedList.map((f) => f.date));

  const days = enumerateDays(startDate, endDate).filter((d) => !skipSundays || !isSunday(d) || fixedDates.has(d));
  fixedList.forEach((f) => { if (!days.includes(f.date)) days.push(f.date); });
  days.sort();

  const pending = courses.filter((c) => !fixedCodes.has(c.code));
  const total = fixedList.length + pending.length;
  const fixedPerDay = Object.fromEntries(days.map((d) => [d, fixedList.filter((f) => f.date === d).length]));

  // ---- how many papers on each day: even spread, always between 1 and maxPerDay
  const D = days.length;
  // a Sunday only survives because a fixed paper sits on it; nothing new is added there
  const frozen = days.map((d) => skipSundays && isSunday(d));
  const target = days.map((d, i) => {
    if (frozen[i]) return fixedPerDay[d];
    const t = Math.floor((total * (i + 1)) / D) - Math.floor((total * i) / D);
    return Math.min(maxPerDay, Math.max(1, t, fixedPerDay[d]));
  });
  let sum = target.reduce((a, b) => a + b, 0);
  while (sum < total) {
    let pick = -1;
    target.forEach((t, i) => { if (!frozen[i] && t < maxPerDay && (pick === -1 || t < target[pick])) pick = i; });
    if (pick === -1) break;
    target[pick] += 1;
    sum += 1;
  }
  while (sum > total) {
    let pick = -1;
    target.forEach((t, i) => { if (!frozen[i] && t > fixedPerDay[days[i]] && (pick === -1 || t >= target[pick])) pick = i; });
    if (pick === -1) break;
    target[pick] -= 1;
    sum -= 1;
  }

  // ---- choose which papers go on which day
  const dayPapers = Object.fromEntries(days.map((d) => [d, fixedList.map((f) => f.courseCode).filter((code) => fixedList.find((f) => f.courseCode === code).date === d)]));
  const cohortDates = {};
  const remaining = {};
  courses.forEach((c) => { remaining[cohortKey(c)] = (remaining[cohortKey(c)] || 0) + (fixedCodes.has(c.code) ? 0 : 1); });
  fixedList.forEach((f) => { (cohortDates[cohortKey(byCode[f.courseCode])] = cohortDates[cohortKey(byCode[f.courseCode])] || []).push(f.date); });
  const order = Object.fromEntries(courses.map((c, i) => [c.code, i]));
  let left = [...pending];

  const onDay = (key, day) => dayPapers[day].some((code) => cohortKey(byCode[code]) === key);
  const place = (course, day) => {
    const key = cohortKey(course);
    dayPapers[day].push(course.code);
    (cohortDates[key] = cohortDates[key] || []).push(day);
    remaining[key] -= 1;
    left = left.filter((c) => c.code !== course.code);
  };
  const score = (course, day) => {
    const key = cohortKey(course);
    const dates = cohortDates[key] || [];
    const gap = dates.length ? Math.min(...dates.map((d) => daysBetween(d, day))) : 10;
    const deptUsed = dayPapers[day].some((code) => byCode[code].department === course.department);
    return Math.min(gap, 8) * 2 + remaining[key] * 1.5 + (deptUsed ? -2 : 1) - order[course.code] / 1000;
  };

  days.forEach((day, i) => {
    const slots = target[i] - dayPapers[day].length;
    for (let n = 0; n < slots; n++) {
      const options = left.filter((c) => !onDay(cohortKey(c), day));
      if (options.length === 0) break;
      options.sort((a, b) => score(b, day) - score(a, day));
      place(options[0], day);
    }
  });

  // second pass: anything still left goes to the emptiest day that has room
  [...left].forEach((course) => {
    const key = cohortKey(course);
    const open = days
      .filter((d) => !(skipSundays && isSunday(d)) && dayPapers[d].length < maxPerDay && !onDay(key, d))
      .sort((a, b) => dayPapers[a].length - dayPapers[b].length || a.localeCompare(b));
    if (open.length) place(course, open[0]);
  });
  const unplaced = left.map((c) => ({ code: c.code, title: c.title, reason: 'No free day inside the exam window' }));

  // ---- shifts and halls
  const usable = rooms.filter((r) => r.isAvailable);
  const taken = {};
  const hallIssues = [];
  const pickHall = (day, shift, size, preferred) => {
    const used = taken[`${day}|${shift}`] || new Set();
    const fits = usable.filter((r) => !used.has(r.id) && r.capacity >= size);
    if (!fits.length) return null;
    return fits.find((r) => r.id === preferred) || [...fits].sort((a, b) => a.capacity - b.capacity)[0];
  };
  const claim = (day, shift, hallId) => {
    const key = `${day}|${shift}`;
    (taken[key] = taken[key] || new Set()).add(hallId);
  };

  const exams = [];
  const makeExam = (code, day, shift, hallId, id) => {
    const c = byCode[code];
    return { id, date: day, shift, courseCode: code, courseTitle: c.title, department: c.department, program: c.program, semester: c.semester, roomId: hallId };
  };

  const usedIds = new Set([...fixedList.map((f) => f.id), ...Object.values(reuseIds)]);
  let seq = 1;
  const freshId = () => {
    let id;
    do { id = `DS-${String(seq++).padStart(2, '0')}`; } while (usedIds.has(id));
    usedIds.add(id);
    return id;
  };

  days.forEach((day) => {
    const list = dayPapers[day];
    const fixedHere = fixedList.filter((f) => f.date === day);
    let morning = fixedHere.filter((f) => f.shift === MORNING).length;
    // fixed papers keep their shift and (if possible) their hall
    fixedHere.forEach((f) => {
      const hall = pickHall(day, f.shift, sizeOf(f.courseCode), f.roomId);
      if (hall) claim(day, f.shift, hall.id);
      else hallIssues.push({ code: f.courseCode, day });
      exams.push(makeExam(f.courseCode, day, f.shift, hall ? hall.id : '', f.id));
    });
    const fresh = list.filter((code) => !fixedCodes.has(code)).sort((a, b) => sizeOf(b) - sizeOf(a));
    fresh.forEach((code) => {
      let shift = morning < 2 ? MORNING : EVENING;
      if (shift === MORNING) morning += 1;
      let hall = pickHall(day, shift, sizeOf(code));
      if (!hall) {
        shift = shift === MORNING ? EVENING : MORNING;
        hall = pickHall(day, shift, sizeOf(code));
      }
      if (hall) claim(day, shift, hall.id);
      else hallIssues.push({ code, day });
      exams.push(makeExam(code, day, shift, hall ? hall.id : '', reuseIds[code] || freshId()));
    });
  });

  exams.sort((a, b) => a.date.localeCompare(b.date) || (a.shift.startsWith('Morning') ? 0 : 1) - (b.shift.startsWith('Morning') ? 0 : 1) || a.courseCode.localeCompare(b.courseCode));

  const perDay = {};
  exams.forEach((e) => { perDay[e.date] = (perDay[e.date] || 0) + 1; });
  const histogram = { 1: 0, 2: 0, 3: 0 };
  Object.values(perDay).forEach((n) => { histogram[n] = (histogram[n] || 0) + 1; });

  return {
    exams,
    report: {
      total,
      placed: exams.length,
      unplaced,
      hallIssues,
      examDays: Object.keys(perDay).length,
      windowDays: days.length,
      histogram,
      maxPerDay,
      firstDate: exams[0]?.date || '',
      lastDate: exams[exams.length - 1]?.date || ''
    }
  };
}
