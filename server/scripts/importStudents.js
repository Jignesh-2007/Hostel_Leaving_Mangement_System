// =============================================================================
// importStudents.js — one-time (and repeatable) roster import
//
// Reads the official hostel roster sheet and writes it into
// public.student_profiles, matching existing rows by lowercased email.
//
//   node server/scripts/importStudents.js --dry-run   # validate only, no DB
//   node server/scripts/importStudents.js             # real upsert
//
// Why select-then-update/insert instead of upsert({ onConflict: 'email' }):
// the live table's unique index is on LOWER(email), not on the raw column, so
// PostgREST's on_conflict target would not match it. The service-role client
// bypasses RLS, so this script must NOT be run with the anon key.
//
// Deliberate behaviour:
//   • Rows with the same email and the same roll are merged. The first sheet
//     row wins; later rows only fill blanks. Every merge is reported.
//   • Rows with the same email but a different roll are kept: the later student
//     receives a unique placeholder email (unclaimed_<roll_no>@gcoeara.local)
//     and can claim the row on first Google sign-in via
//     POST /api/auth/claim-student.
//   • A roll number claimed by a different email is a hard conflict: the later
//     row is skipped and reported, never silently overwritten. The database's
//     unique index on roll_no is the source of truth.
//   • photo_url is never written. The sheet carries Google Drive share links,
//     not storage object keys; photos are bulk-linked after upload.
//   • auth_user_id, is_active and created_at are never touched on update.
// =============================================================================

import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const require = createRequire(import.meta.url);
const XLSX = require('xlsx');
const { createClient } = require('@supabase/supabase-js');

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SERVER_DIR = path.resolve(SCRIPT_DIR, '..');
const REPO_ROOT = path.resolve(SERVER_DIR, '..');

dotenv.config({ path: path.join(SERVER_DIR, '.env'), quiet: true });

const DRY_RUN = process.argv.includes('--dry-run');

// [profile column, sheet header, parser kind, required]
const FIELDS = [
  ['full_name', 'Student Name', 'text', true],
  ['email', 'Student Email Address', 'email', true],
  ['roll_no', 'Roll Number', 'roll', true],
  ['department', 'Department', 'text', false],
  ['leaving_form_card_no', 'Leaving Form Card No', 'text', false],
  ['hostel_type', 'Hostel Type', 'text', false],
  ['room_no', 'Room Number', 'text', false],
  ['student_phone', 'Student Phone Number', 'phone', false],
  ['father_name', 'Father Name', 'text', false],
  ['father_phone', 'Father Phone Number', 'phone', false],
  ['mother_name', 'Mother Name', 'text', false],
  ['mother_phone', 'Mother Phone Number', 'phone', false],
  ['guardian_name', 'Guardian Name', 'text', false],
  ['guardian_phone', 'Guardian Phone Number', 'phone', false],
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

function cleanText(value) {
  const text = String(value ?? '').trim();
  return text === '' || text === '-' ? null : text;
}

function cleanEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

function cleanRoll(value) {
  const text = String(value ?? '').trim().replace(/\.0+$/, '');
  return text === '' ? null : text;
}

function cleanPhone(value) {
  const raw = String(value ?? '').trim();
  if (raw === '' || raw === '-' || raw === '0') return { value: null, invalid: false };

  let digits = raw.replace(/\.0+$/, '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);

  if (!/^[6-9]\d{9}$/.test(digits)) return { value: null, invalid: true };
  return { value: digits, invalid: false };
}

function resolveWorkbook() {
  const candidates = [
    path.join(REPO_ROOT, 'students.xlsx.xlsx'),
    path.join(REPO_ROOT, 'students.xlsx'),
  ];
  const found = candidates.find((file) => existsSync(file));
  if (!found) {
    throw new Error(
      `Roster sheet not found. Expected one of:\n  ${candidates.join('\n  ')}`
    );
  }
  return found;
}

function readRoster() {
  const file = resolveWorkbook();
  const workbook = XLSX.readFile(file);
  const sheetName = workbook.SheetNames[0];
  const matrix = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
    header: 1,
    defval: '',
    raw: true,
  });

  if (!matrix.length) throw new Error(`Sheet "${sheetName}" is empty.`);

  const headers = matrix[0].map((header) => String(header).trim());
  const missingHeaders = FIELDS.filter(([, header]) => !headers.includes(header)).map(
    ([, header]) => header
  );
  if (missingHeaders.length) {
    throw new Error(
      `Sheet "${sheetName}" is missing columns: ${missingHeaders.join(', ')}`
    );
  }

  const columnIndex = new Map(headers.map((header, index) => [header, index]));
  const rows = matrix
    .slice(1)
    .filter((row) => row.some((cell) => String(cell ?? '').trim() !== ''));

  return { file, sheetName, headers, columnIndex, rows };
}

function parseRows({ columnIndex, rows }) {
  const errors = [];
  const warnings = [];
  const students = [];

  rows.forEach((row, offset) => {
    const srNo = String(row[columnIndex.get('Sr.No')] ?? offset + 1).trim();
    const student = {};
    const rowErrors = [];

    for (const [column, header, kind, required] of FIELDS) {
      const raw = row[columnIndex.get(header)];
      let parsed;

      if (kind === 'phone') {
        const result = cleanPhone(raw);
        parsed = result.value;
        if (result.invalid) {
          warnings.push(
            `Sr.${srNo}: ${header} "${String(raw).trim()}" is not a 10-digit mobile number; stored as null.`
          );
        }
      } else if (kind === 'email') {
        parsed = cleanEmail(raw);
        if (parsed && !EMAIL_RE.test(parsed)) {
          rowErrors.push(`invalid email "${parsed}"`);
        }
      } else if (kind === 'roll') {
        parsed = cleanRoll(raw);
        if (parsed && !/^\d{8}$/.test(parsed)) {
          warnings.push(
            `Sr.${srNo}: Roll Number "${parsed}" is not 8 digits; imported as-is for review.`
          );
        }
      } else {
        parsed = cleanText(raw);
      }

      if (required && !parsed) rowErrors.push(`missing ${header}`);
      student[column] = parsed;
    }

    if (rowErrors.length) {
      errors.push(`Sr.${srNo}: ${rowErrors.join('; ')} — row skipped.`);
      return;
    }

    student.sr_no = srNo;
    students.push(student);
  });

  return { errors, warnings, students };
}

// Collapse repeated sheet rows for the same Gmail into one profile.
//
// Not every repeated Gmail is a duplicate person: two students can share a
// family Gmail, or a roll number can be mistyped. When the roll differs, the
// later row is kept under a unique placeholder address
// (unclaimed_<roll_no>@gcoeara.local); the real student claims it on first
// sign-in through POST /api/auth/claim-student.
function dedupeByEmail(students) {
  const byEmail = new Map();
  const duplicates = [];
  const placeholders = [];
  const warnings = [];
  const usedEmails = new Set(students.map((student) => student.email));

  for (const student of students) {
    const existing = byEmail.get(student.email);
    if (!existing) {
      byEmail.set(student.email, { ...student, sheet_rows: [student.sr_no] });
      continue;
    }

    // Same roll = same student; differences are spelling/casing or stale cells.
    if (existing.roll_no === student.roll_no) {
      existing.sheet_rows.push(student.sr_no);

      const differences = FIELDS.filter(
        ([column]) => existing[column] !== student[column]
      ).map(([, header]) => header);

      for (const [column] of FIELDS) {
        if (existing[column] == null && student[column] != null) {
          existing[column] = student[column];
        }
      }

      duplicates.push({
        email: student.email,
        rows: existing.sheet_rows,
        kept: differences.length > 0 ? 'first row' : 'identical',
        differences,
      });

      if (differences.length) {
        warnings.push(
          `Sr.${existing.sheet_rows.join(', Sr.')} share ${student.email} and roll ${existing.roll_no} but differ in ${differences.join(', ')}; kept the first row's values.`
        );
      }
      continue;
    }

    // Different roll under the same Gmail: keep the second student. The
    // placeholder cannot receive mail and will never match a Google account.
    let placeholder = `unclaimed_${student.roll_no}@gcoeara.local`;
    let suffix = 2;
    while (usedEmails.has(placeholder)) {
      placeholder = `unclaimed_${student.roll_no}_${suffix}@gcoeara.local`;
      suffix += 1;
    }
    usedEmails.add(placeholder);

    const splitStudent = {
      ...student,
      email: placeholder,
      is_placeholder: true,
      sheet_rows: [student.sr_no],
    };
    byEmail.set(placeholder, splitStudent);

    placeholders.push({
      name: student.full_name,
      rollNo: student.roll_no,
      placeholder,
      originalEmail: student.email,
      firstRowSrNo: existing.sheet_rows[0],
      secondRowSrNo: student.sr_no,
    });

    warnings.push(
      `Sr.${existing.sheet_rows[0]} and Sr.${student.sr_no} share ${student.email} but have different roll numbers (${existing.roll_no} vs ${student.roll_no}); imported the second as ${placeholder}.`
    );
  }

  return { unique: [...byEmail.values()], duplicates, placeholders, warnings };
}

// Two different sheet students cannot share one roll number (unique index).
// A placeholder row is the exception: it was generated from that roll, so a DB
// row with the same roll but a new email is the same student who claimed it.
function findRollConflicts(uniqueStudents, dbByRoll) {
  const owner = new Map();
  const conflicts = [];

  for (const student of uniqueStudents) {
    const sheetOwner = owner.get(student.roll_no);
    if (sheetOwner && sheetOwner.email !== student.email) {
      conflicts.push({ student, ownerEmail: sheetOwner.email });
      continue;
    }

    const dbOwner = dbByRoll.get(student.roll_no);
    if (
      !student.is_placeholder &&
      dbOwner &&
      String(dbOwner.email).toLowerCase() !== student.email
    ) {
      conflicts.push({ student, ownerEmail: dbOwner.email });
      continue;
    }

    owner.set(student.roll_no, student);
  }

  return conflicts;
}

function printList(title, lines) {
  if (!lines.length) return;
  console.log(`\n${title}`);
  for (const line of lines) console.log(`  ${line}`);
}

async function main() {
  console.log('Hostel roster import');
  console.log(`Mode: ${DRY_RUN ? 'DRY RUN (no database writes)' : 'LIVE'}`);

  let supabase = null;

  if (!DRY_RUN) {
    const url = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !serviceKey) {
      throw new Error(
        'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in server/.env. Copy server/.env.example and fill in real values.'
      );
    }

    supabase = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  const roster = readRoster();
  console.log(`Sheet: ${path.basename(roster.file)} (first tab: "${roster.sheetName}")`);
  console.log(`Columns: ${roster.headers.length} | Data rows: ${roster.rows.length}`);

  const parsed = parseRows(roster);
  printList('Skipped rows', parsed.errors);
  printList('Cell warnings', parsed.warnings);

  const deduped = dedupeByEmail(parsed.students);
  printList('Duplicate-email warnings', deduped.warnings);

  if (deduped.duplicates.length) {
    console.log(`\nDuplicate emails merged: ${deduped.duplicates.length}`);
    for (const duplicate of deduped.duplicates) {
      console.log(
        `  ${duplicate.email} — sheet rows ${duplicate.rows.join(', ')} (${duplicate.kept})`
      );
    }
  }

  if (deduped.placeholders.length) {
    console.log(`\nShared Gmail, different rolls — placeholder profiles: ${deduped.placeholders.length}`);
    for (const split of deduped.placeholders) {
      console.log(
        `  Sr.${split.secondRowSrNo} ${split.name} | roll ${split.rollNo} | ${split.placeholder}`
      );
      console.log(
        `      shared Gmail ${split.originalEmail} stays with Sr.${split.firstRowSrNo}; this row is claimable on first sign-in.`
      );
    }
  }

  let dbByEmail = new Map();
  let dbByRoll = new Map();

  if (!DRY_RUN) {
    const { data, error } = await supabase
      .from('student_profiles')
      .select('id, email, roll_no');

    if (error) {
      throw new Error(`Could not read student_profiles: ${error.message}`);
    }

    for (const row of data) {
      dbByEmail.set(String(row.email).toLowerCase(), row);
      if (row.roll_no) dbByRoll.set(String(row.roll_no), row);
    }
    console.log(`\nExisting student_profiles rows: ${data.length}`);
  }

  const conflicts = findRollConflicts(deduped.unique, dbByRoll);

  if (conflicts.length) {
    console.log('\nROLL CONFLICTS — rows NOT imported (resolve in the sheet, then re-run)');
    for (const { student, ownerEmail } of conflicts) {
      console.log(
        `  Sr.${student.sr_no} ${student.full_name} | roll ${student.roll_no} | ${student.email}`
      );
      console.log(`      roll already belongs to: ${ownerEmail}`);
    }
  }

  const conflictEmails = new Set(conflicts.map(({ student }) => student.email));
  const importable = deduped.unique.filter(
    (student) => !conflictEmails.has(student.email)
  );

  let inserted = 0;
  let updated = 0;
  const failures = [];

  for (const student of importable) {
    const payload = {
      full_name: student.full_name,
      email: student.email,
      roll_no: student.roll_no,
      department: student.department,
      leaving_form_card_no: student.leaving_form_card_no,
      hostel_type: student.hostel_type,
      room_no: student.room_no,
      student_phone: student.student_phone,
      father_name: student.father_name,
      father_phone: student.father_phone,
      mother_name: student.mother_name,
      mother_phone: student.mother_phone,
      guardian_name: student.guardian_name,
      guardian_phone: student.guardian_phone,
    };

    const existing =
      dbByEmail.get(student.email) ??
      (student.is_placeholder ? dbByRoll.get(student.roll_no) : null);

    if (DRY_RUN) {
      console.log(
        `  ${existing ? 'UPDATE' : 'INSERT'} ${student.roll_no} ${student.email} (${student.full_name})`
      );
      if (existing) updated += 1;
      else inserted += 1;
      continue;
    }

    if (existing) {
      // A claimed placeholder now carries the student's real Gmail; keep it.
      if (student.is_placeholder && String(existing.email).toLowerCase() !== student.email) {
        delete payload.email;
      }

      const { error } = await supabase
        .from('student_profiles')
        .update(payload)
        .eq('id', existing.id);

      if (error) {
        failures.push(`${student.email}: ${error.message}`);
      } else {
        updated += 1;
      }
      continue;
    }

    const { error } = await supabase
      .from('student_profiles')
      .insert({ ...payload, photo_url: null });

    if (error) {
      failures.push(`${student.email}: ${error.message}`);
    } else {
      inserted += 1;
    }
  }

  printList('Database failures', failures);

  console.log('\nSummary');
  console.log(`  Data rows read:           ${roster.rows.length}`);
  console.log(`  Profiles to import:       ${deduped.unique.length}`);
  console.log(`  Duplicate rows merged:    ${deduped.duplicates.length}`);
  console.log(`  Shared-Gmail placeholders: ${deduped.placeholders.length}`);
  console.log(`  Validation errors:        ${parsed.errors.length}`);
  console.log(`  Roll conflicts:           ${conflicts.length}`);
  console.log(`  Inserted:                 ${inserted}`);
  console.log(`  Updated:                  ${updated}`);
  console.log(`  Database failures:        ${failures.length}`);

  if (DRY_RUN) {
    console.log('\nDry run complete. No rows were written.');
  } else if (parsed.errors.length || conflicts.length || failures.length) {
    console.log('\nCOMPLETED WITH ISSUES — see the report above.');
  } else {
    console.log('\nImport complete.');
  }

  process.exitCode =
    parsed.errors.length || conflicts.length || failures.length ? 1 : 0;
}

main().catch((error) => {
  console.error(`\nImport failed: ${error.message}`);
  process.exitCode = 1;
});
