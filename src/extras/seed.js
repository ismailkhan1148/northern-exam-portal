// Dummy data for the extra modules (notice board, audit log, re-check requests, trends).

export const NOTICES_SEED = [];

export const ACTIVITY_SEED = [];

// Pass percentage by department for earlier sessions (current session is computed live).
export const PAST_TRENDS = [
  { session: 'Fall 2024', 'Computer Science': 79, 'Electrical Engineering': 76, 'Mechanical Engineering': 78 },
  { session: 'Spring 2025', 'Computer Science': 82, 'Electrical Engineering': 79, 'Mechanical Engineering': 80 },
  { session: 'Fall 2025', 'Computer Science': 81, 'Electrical Engineering': 80, 'Mechanical Engineering': 79 },
  { session: 'Spring 2026', 'Computer Science': 84, 'Electrical Engineering': 83, 'Mechanical Engineering': 82 }
];

// Re-check requests. Marks are read live from the results sheet, so edits stay consistent.
export const REVAL_SEED = [];
