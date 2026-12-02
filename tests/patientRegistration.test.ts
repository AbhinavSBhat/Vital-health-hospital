import test from 'node:test';
import assert from 'node:assert/strict';
import {
  authenticateUser,
  bookAppointment,
  cancelAppointment,
  createInvoice,
  isSlotTaken,
  issuePrescription,
  isoDateOffset,
  registerPatientByStaff,
  registerPatientSelf,
  seedDatabase,
  settleInvoice,
  toggleUserStatus,
} from '../src/lib/hospitalStore';
import {
  calculateAgeFromDob,
  isValidEmail,
  isValidPhone,
  normalizePhoneKey,
  validatePasswordStrength,
} from '../src/lib/validation';
import { PatientRegistrationInput } from '../src/types/hospital';

const REF_DATE = new Date(Date.UTC(2026, 11, 1)); // 2026-12-01

function validSelfInput(
  overrides: Partial<PatientRegistrationInput> = {}
): PatientRegistrationInput {
  return {
    name: 'Kavya Rao',
    email: 'Kavya.Rao@Example.com',
    phone: '+91 98450 77889',
    dob: '1994-05-15',
    gender: 'Female',
    blood: 'B+',
    emergencyContactName: 'Suresh Rao',
    emergencyContactPhone: '+91 98450 77880',
    hist: 'Mild asthma',
    password: 'StrongPass1',
    confirmPassword: 'StrongPass1',
    consent: true,
    ...overrides,
  };
}

test('TC-01: Self-service registration creates patient, user, and audit log with normalized fields', () => {
  const db0 = seedDatabase();
  const { db, result } = registerPatientSelf(db0, validSelfInput(), REF_DATE);

  assert.equal(result.ok, true);
  assert.ok(result.patient);
  assert.ok(result.user);
  assert.equal(result.patient.pid, 'PAT-2026-003');
  assert.equal(result.patient.email, 'kavya.rao@example.com');
  assert.equal(result.patient.age, 32);
  assert.equal(result.patient.blood, 'B+');
  assert.equal(result.user.role, 'PATIENT');
  assert.equal(result.user.pid, 'PAT-2026-003');
  assert.equal(db.patients.length, db0.patients.length + 1);
  assert.equal(db.users.length, db0.users.length + 1);
  assert.equal(db.log[0].act, 'PATIENT_SELF_REGISTERED');
});

test('TC-02: Newly self-registered patient can immediately sign into PATIENT portal', () => {
  const db0 = seedDatabase();
  const reg = registerPatientSelf(db0, validSelfInput(), REF_DATE);
  assert.equal(reg.result.ok, true);

  const auth = authenticateUser(
    reg.db,
    '  KAVYA.RAO@EXAMPLE.COM ',
    'StrongPass1',
    'PATIENT'
  );
  assert.equal(auth.error, null);
  assert.ok(auth.user);
  assert.equal(auth.user.pid, 'PAT-2026-003');
  assert.equal(auth.user.name, 'Kavya Rao');
});

test('TC-03: Sequential Patient ID avoids collisions even when existing IDs have gaps', () => {
  const db0 = seedDatabase();
  db0.patients.push({
    ...db0.patients[0],
    pid: 'PAT-2026-010',
    email: 'gap.patient@example.com',
    phone: '+91 98450 99911',
  });

  const { result } = registerPatientSelf(db0, validSelfInput(), REF_DATE);
  assert.equal(result.ok, true);
  assert.equal(result.patient?.pid, 'PAT-2026-011');
});

test('TC-04: Duplicate email rejection is case-insensitive and whitespace-insensitive', () => {
  const db0 = seedDatabase();
  const { db, result } = registerPatientSelf(
    db0,
    validSelfInput({ email: '  ARJUN.VERMA@GMAIL.COM ' }),
    REF_DATE
  );

  assert.equal(result.ok, false);
  assert.ok(result.errors?.email);
  assert.equal(db.patients.length, db0.patients.length);
  assert.equal(db.users.length, db0.users.length);
});

test('TC-05: Rejects patient registration when email belongs to a doctor or staff account', () => {
  const db0 = seedDatabase();
  const docDup = registerPatientSelf(
    db0,
    validSelfInput({ email: 'dr.sharma@vitalis.org' }),
    REF_DATE
  );
  assert.equal(docDup.result.ok, false);
  assert.ok(docDup.result.errors?.email);

  const staffDup = registerPatientSelf(
    db0,
    validSelfInput({ email: 'reception@vitalis.org' }),
    REF_DATE
  );
  assert.equal(staffDup.result.ok, false);
  assert.ok(staffDup.result.errors?.email);
});

test('TC-06: Duplicate phone detection catches formatting variations (+91, leading 0, hyphens)', () => {
  const db0 = seedDatabase();
  const variations = ['9845011223', '09845011223', '+91-98450-11223', '919845011223'];
  for (const phone of variations) {
    assert.equal(normalizePhoneKey(phone), '9845011223');
    const res = registerPatientSelf(
      db0,
      validSelfInput({ phone }),
      REF_DATE
    );
    assert.equal(res.result.ok, false, `Expected duplicate rejection for ${phone}`);
    assert.ok(res.result.errors?.phone);
  }
});

test('TC-07: Name validation rejects empty, 1-char, numeric-only, and over-length names', () => {
  const db0 = seedDatabase();
  for (const badName of ['', 'A', '123456', 'X'.repeat(101)]) {
    const res = registerPatientSelf(
      db0,
      validSelfInput({ name: badName }),
      REF_DATE
    );
    assert.equal(res.result.ok, false, `Expected name error for "${badName}"`);
    assert.ok(res.result.errors?.name);
  }
});

test('TC-08: Email format validator rejects malformed emails and accepts valid ones', () => {
  assert.equal(isValidEmail('plainaddress'), false);
  assert.equal(isValidEmail('user@domain'), false);
  assert.equal(isValidEmail('user @domain.com'), false);
  assert.equal(isValidEmail('@domain.com'), false);
  assert.equal(isValidEmail('user.name+tag@hospital.org'), true);
});

test('TC-09: Phone validator rejects invalid lengths, letters, and repeated-digit dummy numbers', () => {
  assert.equal(isValidPhone('12345'), false);
  assert.equal(isValidPhone('1234567890123456'), false);
  assert.equal(isValidPhone('98450abcde'), false);
  assert.equal(isValidPhone('0000000000'), false);
  assert.equal(isValidPhone('9999999999'), false);
  assert.equal(isValidPhone('+1 (415) 555-0192'), true);
  assert.equal(isValidPhone('9876543210'), true);
});

test('TC-10: Date of birth calculation & boundary rejection (future, invalid calendar, age > 125, newborn)', () => {
  // Before vs on birthday relative to 2026-12-01
  assert.equal(calculateAgeFromDob('2000-12-02', REF_DATE), 25);
  assert.equal(calculateAgeFromDob('2000-12-01', REF_DATE), 26);
  // Newborn today -> age 0
  assert.equal(calculateAgeFromDob('2026-12-01', REF_DATE), 0);
  // Invalid calendar dates
  assert.equal(calculateAgeFromDob('2024-02-30', REF_DATE), null);
  assert.equal(calculateAgeFromDob('1999-13-01', REF_DATE), null);
  // Future date
  assert.equal(calculateAgeFromDob('2026-12-02', REF_DATE), null);
  // Over 125 years
  assert.equal(calculateAgeFromDob('1890-01-01', REF_DATE), null);

  const db0 = seedDatabase();
  const futureRes = registerPatientSelf(
    db0,
    validSelfInput({ dob: '2027-01-01' }),
    REF_DATE
  );
  assert.equal(futureRes.result.ok, false);
  assert.ok(futureRes.result.errors?.dob);
});

test('TC-11: Emergency contact phone is validated when provided and optional when omitted', () => {
  const db0 = seedDatabase();
  const badEm = registerPatientSelf(
    db0,
    validSelfInput({ emergencyContactPhone: '123' }),
    REF_DATE
  );
  assert.equal(badEm.result.ok, false);
  assert.ok(badEm.result.errors?.emergencyContactPhone);

  const blankEm = registerPatientSelf(
    db0,
    validSelfInput({ emergencyContactName: '', emergencyContactPhone: '' }),
    REF_DATE
  );
  assert.equal(blankEm.result.ok, true);
});

test('TC-12: Password strength & confirmPassword validation', () => {
  assert.equal(validatePasswordStrength('Ab1').valid, false);
  assert.equal(validatePasswordStrength('alllower1').valid, false);
  assert.equal(validatePasswordStrength('ALLUPPER1').valid, false);
  assert.equal(validatePasswordStrength('NoDigitsHere').valid, false);
  assert.equal(validatePasswordStrength('ValidPass1').valid, true);

  const db0 = seedDatabase();
  const mismatch = registerPatientSelf(
    db0,
    validSelfInput({ confirmPassword: 'DifferentPass1' }),
    REF_DATE
  );
  assert.equal(mismatch.result.ok, false);
  assert.ok(mismatch.result.errors?.confirmPassword);
});

test('TC-13: Self-registration requires explicit consent', () => {
  const db0 = seedDatabase();
  const res = registerPatientSelf(
    db0,
    validSelfInput({ consent: false }),
    REF_DATE
  );
  assert.equal(res.result.ok, false);
  assert.ok(res.result.errors?.consent);
});

test('TC-14: Blank medical history defaults safely to standard clinical note', () => {
  const db0 = seedDatabase();
  const res = registerPatientSelf(
    db0,
    validSelfInput({ hist: '   ' }),
    REF_DATE
  );
  assert.equal(res.result.ok, true);
  assert.equal(res.result.patient?.hist, 'No prior conditions reported.');
});

test('TC-15: Staff walk-in registration works with age-only input and sets Patient@123 default password', () => {
  const db0 = seedDatabase();
  const staffAuth = authenticateUser(db0, 'reception@vitalis.org', 'Staff@123', 'STAFF');
  assert.ok(staffAuth.user);

  const reg = registerPatientByStaff(
    staffAuth.db,
    staffAuth.user,
    {
      name: 'Vikram Hegde',
      email: 'vikram.hegde@example.com',
      phone: '9880011223',
      age: 46,
      gender: 'Male',
      blood: 'AB+',
    },
    REF_DATE
  );
  assert.equal(reg.result.ok, true);
  assert.equal(reg.result.patient?.age, 46);
  assert.equal(reg.db.log[0].act, 'PATIENT_REGISTERED');

  // Newly created walk-in patient can sign in with Patient@123
  const patLogin = authenticateUser(
    reg.db,
    'vikram.hegde@example.com',
    'Patient@123',
    'PATIENT'
  );
  assert.equal(patLogin.error, null);
  assert.equal(patLogin.user?.pid, reg.result.patient?.pid);
});

test('TC-16: Unauthorized roles cannot invoke staff patient registration (RBAC)', () => {
  const db0 = seedDatabase();
  const docAuth = authenticateUser(db0, 'dr.sharma@vitalis.org', 'Doctor@123', 'DOCTOR');
  assert.ok(docAuth.user);

  const res = registerPatientByStaff(
    docAuth.db,
    docAuth.user,
    {
      name: 'Walk In',
      email: 'walkin@example.com',
      phone: '9880055667',
      age: 30,
      gender: 'Other',
      blood: 'O-',
    },
    REF_DATE
  );
  assert.equal(res.result.ok, false);
  assert.equal(res.db.log[0].act, 'RBAC_BLOCKED');
});

test('TC-17: Newly registered patient is blocked from DOCTOR, STAFF, and ADMIN portals', () => {
  const db0 = seedDatabase();
  const reg = registerPatientSelf(db0, validSelfInput(), REF_DATE);
  assert.equal(reg.result.ok, true);

  for (const forbiddenRole of ['DOCTOR', 'STAFF', 'ADMIN'] as const) {
    const auth = authenticateUser(
      reg.db,
      'kavya.rao@example.com',
      'StrongPass1',
      forbiddenRole
    );
    assert.equal(auth.user, null);
    assert.ok(auth.error?.includes('PATIENT portal'));
    assert.equal(auth.db.log[0].act, 'RBAC_BLOCKED');
  }
});

test('TC-18: End-to-end appointment booking & double-booking conflict prevention', () => {
  const db0 = seedDatabase();
  const reg = registerPatientSelf(db0, validSelfInput(), REF_DATE);
  const patUser = reg.result.user!;
  const today = isoDateOffset(0);

  // Book DOC-101 at 09:00 AM
  const b1 = bookAppointment(reg.db, patUser, {
    pid: patUser.pid!,
    doc: 'DOC-101',
    date: today,
    slot: '09:00 AM',
    reason: 'Annual cardiac checkup',
  });
  assert.equal(b1.error, undefined);
  assert.ok(b1.appointment);

  // Another patient (Arjun) cannot book DOC-101 at 09:00 AM same day
  const arjun = authenticateUser(b1.db, 'arjun.verma@gmail.com', 'Patient@123', 'PATIENT').user!;
  assert.equal(isSlotTaken(b1.db, 'DOC-101', today, '09:00 AM', arjun.pid), true);
  const conflictDoc = bookAppointment(b1.db, arjun, {
    pid: arjun.pid!,
    doc: 'DOC-101',
    date: today,
    slot: '09:00 AM',
    reason: 'Follow-up',
  });
  assert.ok(conflictDoc.error);

  // Same patient (Kavya) cannot double-book herself with DOC-102 at 09:00 AM same day
  assert.equal(isSlotTaken(b1.db, 'DOC-102', today, '09:00 AM', patUser.pid), true);
  const conflictSelf = bookAppointment(b1.db, patUser, {
    pid: patUser.pid!,
    doc: 'DOC-102',
    date: today,
    slot: '09:00 AM',
    reason: 'Simultaneous neurology slot',
  });
  assert.ok(conflictSelf.error);
});

test('TC-19: Cancelling an appointment frees the time slot for booking', () => {
  const db0 = seedDatabase();
  const reg = registerPatientSelf(db0, validSelfInput(), REF_DATE);
  const patUser = reg.result.user!;
  const today = isoDateOffset(0);

  const b1 = bookAppointment(reg.db, patUser, {
    pid: patUser.pid!,
    doc: 'DOC-103',
    date: today,
    slot: '02:00 PM',
    reason: 'Knee pain',
  });
  assert.ok(b1.appointment);

  const cancelled = cancelAppointment(b1.db, patUser, b1.appointment.id);
  assert.equal(cancelled.error, undefined);
  assert.equal(isSlotTaken(cancelled.db, 'DOC-103', today, '02:00 PM', patUser.pid), false);

  const rebooked = bookAppointment(cancelled.db, patUser, {
    pid: patUser.pid!,
    doc: 'DOC-103',
    date: today,
    slot: '02:00 PM',
    reason: 'Rescheduled knee check',
  });
  assert.equal(rebooked.error, undefined);
});

test('TC-20: Full clinical cycle: Register -> Book -> Doctor Rx -> Staff Invoice -> Patient Payment', () => {
  const db0 = seedDatabase();
  const reg = registerPatientSelf(db0, validSelfInput(), REF_DATE);
  const patUser = reg.result.user!;
  const today = isoDateOffset(0);

  const booked = bookAppointment(reg.db, patUser, {
    pid: patUser.pid!,
    doc: 'DOC-101',
    date: today,
    slot: '03:00 PM',
    reason: 'Chest tightness review',
  });
  assert.ok(booked.appointment);

  const docUser = authenticateUser(booked.db, 'dr.sharma@vitalis.org', 'Doctor@123', 'DOCTOR').user!;
  const rxRes = issuePrescription(booked.db, docUser, {
    aptId: booked.appointment.id,
    diagnosis: 'Benign palpitations',
    meds: [{ n: 'Magnesium 200mg', d: '1 tablet', f: 'Once daily', t: '14 days' }],
    note: 'Reduce caffeine intake.',
  });
  assert.equal(rxRes.error, undefined);
  assert.equal(
    rxRes.db.appts.find((a) => a.id === booked.appointment!.id)?.st,
    'Completed'
  );

  const staffUser = authenticateUser(rxRes.db, 'reception@vitalis.org', 'Staff@123', 'STAFF').user!;
  const invRes = createInvoice(rxRes.db, staffUser, {
    pid: patUser.pid!,
    items: [{ d: 'Cardiology consultation', c: 'Consultation', a: 800 }],
  });
  assert.ok(invRes.invoice);
  assert.equal(invRes.invoice.total, 800);

  // Another patient cannot settle Kavya's invoice
  const arjun = authenticateUser(invRes.db, 'arjun.verma@gmail.com', 'Patient@123', 'PATIENT').user!;
  const wrongPay = settleInvoice(invRes.db, arjun, invRes.invoice.id, 'UPI');
  assert.ok(wrongPay.error);

  // Kavya settles her own invoice
  const rightPay = settleInvoice(invRes.db, patUser, invRes.invoice.id, 'UPI');
  assert.equal(rightPay.error, undefined);
  assert.equal(rightPay.invoice?.paid, true);
  assert.ok(rightPay.invoice?.rcpt?.startsWith('RCP-'));
});

test('TC-21: Admin suspending and restoring newly registered patient blocks and restores login', () => {
  const db0 = seedDatabase();
  const reg = registerPatientSelf(db0, validSelfInput(), REF_DATE);
  const patUser = reg.result.user!;
  const adminUser = authenticateUser(reg.db, 'ABHINAV', 'abhinav123', 'ADMIN').user!;

  const suspended = toggleUserStatus(reg.db, adminUser, patUser.id);
  assert.equal(suspended.error, undefined);

  const blockedLogin = authenticateUser(
    suspended.db,
    'kavya.rao@example.com',
    'StrongPass1',
    'PATIENT'
  );
  assert.equal(blockedLogin.user, null);
  assert.ok(blockedLogin.error?.includes('suspended'));
  assert.equal(blockedLogin.db.log[0].act, 'LOGIN_BLOCKED');

  const restored = toggleUserStatus(blockedLogin.db, adminUser, patUser.id);
  const okLogin = authenticateUser(
    restored.db,
    'kavya.rao@example.com',
    'StrongPass1',
    'PATIENT'
  );
  assert.equal(okLogin.error, null);
  assert.equal(okLogin.user?.pid, patUser.pid);
});
