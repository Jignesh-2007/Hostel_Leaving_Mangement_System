// Shared option lists for the student signup and profile forms.
// These mirror the server-side validation in server/routes/student.routes.js.
// Every key is an exact student_profiles column name.

export const DEPARTMENTS = [
  'Automobile Engineering',
  'Civil Engineering',
  'Computer Engineering',
  'Electronics & Telecommunication Engineering',
  'Instrumentation & Control Engineering',
  'Mechanical Engineering',
];

// A clean two-option selector for hostel_type.
export const HOSTEL_TYPES = ['Regular', 'Staff B'];

// Imported roster rows use these older names; they are shown and saved under
// the canonical value above so a student never loses their department.
const DEPARTMENT_ALIASES = {
  'Electronics & Telecommunication': 'Electronics & Telecommunication Engineering',
  'Instrumental & Control': 'Instrumentation & Control Engineering',
};

export function normalizeDepartment(value) {
  const text = String(value ?? '').trim();
  if (DEPARTMENTS.includes(text)) return text;
  return DEPARTMENT_ALIASES[text] ?? text;
}

// Required for completion, in the order the Profile page shows them.
export const PROFILE_FIELDS = [
  { key: 'full_name', label: 'Full name' },
  { key: 'roll_no', label: 'Roll number' },
  { key: 'department', label: 'Department' },
  { key: 'leaving_form_card_no', label: 'Leaving form card number' },
  { key: 'hostel_type', label: 'Hostel type' },
  { key: 'room_no', label: 'Room number' },
  { key: 'student_phone', label: 'Mobile number' },
  { key: 'father_name', label: "Father's name" },
  { key: 'father_phone', label: "Father's phone" },
  { key: 'mother_name', label: "Mother's name" },
  { key: 'mother_phone', label: "Mother's phone" },
];

// Never required: the student may leave both blank.
export const OPTIONAL_PROFILE_FIELDS = [
  { key: 'guardian_name', label: 'Guardian Name (Optional)' },
  { key: 'guardian_phone', label: 'Guardian Phone (Optional)' },
];

export const FORM_FIELDS = [...PROFILE_FIELDS, ...OPTIONAL_PROFILE_FIELDS];
