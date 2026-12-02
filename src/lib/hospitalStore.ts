import {
  Appointment,
  AuditLogEntry,
  HospitalDB,
  Invoice,
  InvoiceItem,
  Medication,
  Patient,
  PatientRegistrationInput,
  Prescription,
  RegistrationResult,
  Role,
  SessionUser,
  User,
} from '../types/hospital';
import {
  normalizeEmail,
  normalizePhoneKey,
  validatePatientRegistration,
} from './validation';

export const STORAGE_KEY = 'vitalis_hms_v1';
export const SESSION_KEY = 'vx_me';
export const THEME_KEY = 'vx_theme';

export const TIME_SLOTS: readonly string[] = [
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '02:00 PM',
  '02:30 PM',
  '03:00 PM',
  '03:30 PM',
  '04:00 PM',
  '04:30 PM',
];

export const DEMO_CREDENTIALS: Record<Role, { user: string; pw: string }> = {
  PATIENT: { user: 'arjun.verma@gmail.com', pw: 'Patient@123' },
  DOCTOR: { user: 'dr.sharma@vitalis.org', pw: 'Doctor@123' },
  STAFF: { user: 'reception@vitalis.org', pw: 'Staff@123' },
  ADMIN: { user: 'ABHINAV', pw: 'abhinav123' },
};

export function hashPassword(password: string): string {
  let h = 5381;
  for (const c of 'vx26|' + password) {
    h = ((h << 5) + h + c.charCodeAt(0)) >>> 0;
  }
  return h.toString(16);
}

export function isoDateOffset(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function formatInr(amount: number): string {
  return '₹' + Number(amount).toLocaleString('en-IN');
}

export function randomId(prefix: string): string {
  return `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function seedDatabase(): HospitalDB {
  return {
    users: [
      {
        id: 'U-ADM',
        user: 'ABHINAV',
        pw: hashPassword('abhinav123'),
        role: 'ADMIN',
        name: 'Abhinav',
        active: true,
      },
      {
        id: 'U-D1',
        doc: 'DOC-101',
        user: 'dr.sharma@vitalis.org',
        pw: hashPassword('Doctor@123'),
        role: 'DOCTOR',
        name: 'Dr. Ananya Sharma, MD',
        spec: 'Cardiology',
        exp: '14 years',
        fee: 800,
        active: true,
      },
      {
        id: 'U-D2',
        doc: 'DOC-102',
        user: 'dr.menon@vitalis.org',
        pw: hashPassword('Doctor@123'),
        role: 'DOCTOR',
        name: 'Dr. Rohan Menon, MS',
        spec: 'Neurology',
        exp: '11 years',
        fee: 950,
        active: true,
      },
      {
        id: 'U-D3',
        doc: 'DOC-103',
        user: 'dr.kapoor@vitalis.org',
        pw: hashPassword('Doctor@123'),
        role: 'DOCTOR',
        name: 'Dr. Meera Kapoor, DNB',
        spec: 'Orthopedics',
        exp: '9 years',
        fee: 700,
        active: true,
      },
      {
        id: 'U-S1',
        user: 'reception@vitalis.org',
        pw: hashPassword('Staff@123'),
        role: 'STAFF',
        name: 'Priya Nair',
        active: true,
      },
      {
        id: 'U-P1',
        pid: 'PAT-2026-001',
        user: 'arjun.verma@gmail.com',
        pw: hashPassword('Patient@123'),
        role: 'PATIENT',
        name: 'Arjun Verma',
        active: true,
      },
      {
        id: 'U-P2',
        pid: 'PAT-2026-002',
        user: 'sneha.kulkarni@gmail.com',
        pw: hashPassword('Patient@123'),
        role: 'PATIENT',
        name: 'Sneha Kulkarni',
        active: true,
      },
    ],
    patients: [
      {
        pid: 'PAT-2026-001',
        name: 'Arjun Verma',
        age: 38,
        dob: '1988-04-12',
        gender: 'Male',
        blood: 'O+',
        phone: '+91 98450 11223',
        email: 'arjun.verma@gmail.com',
        hist: 'Mild hypertension, lifestyle managed. No known drug allergies.',
        on: isoDateOffset(-12),
      },
      {
        pid: 'PAT-2026-002',
        name: 'Sneha Kulkarni',
        age: 29,
        dob: '1997-08-21',
        gender: 'Female',
        blood: 'A+',
        phone: '+91 98450 44556',
        email: 'sneha.kulkarni@gmail.com',
        hist: 'Seasonal allergic rhinitis. Penicillin sensitivity.',
        on: isoDateOffset(-5),
      },
    ],
    appts: [
      {
        id: 'APT-8801',
        pid: 'PAT-2026-001',
        pn: 'Arjun Verma',
        doc: 'DOC-101',
        dn: 'Dr. Ananya Sharma, MD',
        spec: 'Cardiology',
        date: isoDateOffset(0),
        slot: '10:00 AM',
        reason: 'Routine cardiac evaluation and ECG review',
        st: 'Scheduled',
      },
      {
        id: 'APT-8802',
        pid: 'PAT-2026-002',
        pn: 'Sneha Kulkarni',
        doc: 'DOC-102',
        dn: 'Dr. Rohan Menon, MS',
        spec: 'Neurology',
        date: isoDateOffset(0),
        slot: '11:00 AM',
        reason: 'Recurring migraine, visual aura assessment',
        st: 'Completed',
      },
    ],
    rx: [
      {
        id: 'RX-5001',
        apt: 'APT-8802',
        pid: 'PAT-2026-002',
        pn: 'Sneha Kulkarni',
        doc: 'DOC-102',
        dn: 'Dr. Rohan Menon, MS',
        dx: 'Episodic migraine',
        meds: [
          {
            n: 'Sumatriptan 50mg',
            d: '1 tablet',
            f: 'At onset, as needed',
            t: '10 days',
          },
          {
            n: 'Naproxen 250mg',
            d: '1 tablet',
            f: 'Twice daily after meals',
            t: '5 days',
          },
        ],
        note: 'Stay hydrated, limit screen glare, follow up in 2 weeks.',
        date: isoDateOffset(0),
      },
    ],
    inv: [
      {
        id: 'INV-9001',
        apt: 'APT-8802',
        pid: 'PAT-2026-002',
        pn: 'Sneha Kulkarni',
        items: [
          { d: 'Neurology consultation', c: 'Consultation', a: 950 },
          { d: 'Pharmacy: Sumatriptan and Naproxen', c: 'Medicine', a: 420 },
          { d: 'Digital neuro-screening panel', c: 'Lab', a: 650 },
        ],
        total: 2020,
        paid: false,
        method: null,
        rcpt: null,
        date: isoDateOffset(0),
        paidAt: null,
      },
    ],
    log: [
      {
        id: 'LOG-1',
        ts: new Date().toLocaleString(),
        role: 'SYSTEM',
        who: 'Vitalis core',
        act: 'SYSTEM_INITIALIZED',
        det: 'Role isolation, self-registration, and audit logging are active.',
      },
    ],
  };
}

export function loadDatabase(): HospitalDB {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedDatabase();
    return JSON.parse(raw) as HospitalDB;
  } catch {
    return seedDatabase();
  }
}

export function saveDatabase(db: HospitalDB): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function appendAudit(
  db: HospitalDB,
  act: string,
  det: string,
  role: Role | 'SYSTEM' | 'ANON' = 'ANON',
  who = 'Unknown'
): HospitalDB {
  const entry: AuditLogEntry = {
    id: randomId('LOG'),
    ts: new Date().toLocaleString(),
    role,
    who,
    act,
    det,
  };
  return {
    ...db,
    log: [entry, ...db.log].slice(0, 120),
  };
}

export function toSessionUser(user: User): SessionUser {
  const { pw: _pw, ...safe } = user;
  return safe;
}

export function authenticateUser(
  db: HospitalDB,
  identifier: string,
  password: string,
  portalRole: Role
): { db: HospitalDB; user: SessionUser | null; error: string | null } {
  const cleanId = identifier.trim().toLowerCase();
  const found = db.users.find((u) => u.user.toLowerCase() === cleanId);

  if (!found) {
    const nextDb = appendAudit(
      db,
      'LOGIN_FAILED',
      `Unknown account: ${identifier.slice(0, 40)}`,
      'ANON',
      identifier.slice(0, 40) || 'Unknown'
    );
    return { db: nextDb, user: null, error: 'No account matches that ID.' };
  }

  if (!found.active) {
    const nextDb = appendAudit(
      db,
      'LOGIN_BLOCKED',
      'Suspended account attempted sign-in.',
      found.role,
      found.name
    );
    return {
      db: nextDb,
      user: null,
      error: 'This account is suspended. Contact the administrator.',
    };
  }

  if (found.pw !== hashPassword(password)) {
    const nextDb = appendAudit(
      db,
      'LOGIN_FAILED',
      'Incorrect password.',
      found.role,
      found.name
    );
    return { db: nextDb, user: null, error: 'Incorrect password.' };
  }

  if (found.role !== portalRole) {
    const nextDb = appendAudit(
      db,
      'RBAC_BLOCKED',
      `${found.role} tried the ${portalRole} portal.`,
      found.role,
      found.name
    );
    return {
      db: nextDb,
      user: null,
      error: `These credentials belong to the ${found.role} portal, not ${portalRole}.`,
    };
  }

  const nextDb = appendAudit(
    db,
    'LOGIN_SUCCESS',
    'Signed in.',
    found.role,
    found.name
  );
  return { db: nextDb, user: toSessionUser(found), error: null };
}

function nextPatientSequence(db: HospitalDB): number {
  let maxSeq = db.patients.length;
  for (const p of db.patients) {
    const match = /-(\d+)$/.exec(p.pid);
    if (match) {
      const val = Number(match[1]);
      if (val > maxSeq) maxSeq = val;
    }
  }
  return maxSeq + 1;
}

function registerPatientCore(
  db: HospitalDB,
  input: PatientRegistrationInput,
  mode: 'self' | 'staff',
  actor: SessionUser | null,
  referenceDate: Date = new Date()
): { db: HospitalDB; result: RegistrationResult } {
  const validation = validatePatientRegistration(input, mode, referenceDate);
  if (!validation.valid || validation.resolvedAge === null) {
    return {
      db,
      result: {
        ok: false,
        errors: validation.errors,
        errorMessage:
          Object.values(validation.errors)[0] ||
          'Please fix the highlighted registration fields.',
      },
    };
  }

  const email = normalizeEmail(input.email);
  const phoneKey = normalizePhoneKey(input.phone);

  // Check duplicate email against both patients AND all portal user accounts
  const dupPatientByEmail = db.patients.find(
    (p) => normalizeEmail(p.email) === email
  );
  if (dupPatientByEmail) {
    return {
      db,
      result: {
        ok: false,
        errors: {
          email: `An account with this email is already registered (${dupPatientByEmail.pid}).`,
        },
        errorMessage: `Email already registered as ${dupPatientByEmail.pid} (${dupPatientByEmail.name}).`,
      },
    };
  }

  const dupUserByEmail = db.users.find(
    (u) => normalizeEmail(u.user) === email
  );
  if (dupUserByEmail) {
    return {
      db,
      result: {
        ok: false,
        errors: {
          email: 'This email is already associated with an existing Vitalis account.',
        },
        errorMessage: 'This email is already in use by another portal account.',
      },
    };
  }

  // Check duplicate phone against registered patients
  const dupPatientByPhone = db.patients.find(
    (p) => normalizePhoneKey(p.phone) === phoneKey
  );
  if (dupPatientByPhone) {
    return {
      db,
      result: {
        ok: false,
        errors: {
          phone: `This phone number is already linked to patient ${dupPatientByPhone.pid}.`,
        },
        errorMessage: `Phone already registered as ${dupPatientByPhone.pid} (${dupPatientByPhone.name}).`,
      },
    };
  }

  const seq = nextPatientSequence(db);
  const paddedSeq = String(seq).padStart(3, '0');
  const year = referenceDate.getFullYear();
  const pid = `PAT-${year}-${paddedSeq}`;
  const cleanName = input.name.trim();
  const cleanPhone = input.phone.trim();
  const rawPassword =
    mode === 'self' ? String(input.password) : input.password?.trim() || 'Patient@123';

  const newPatient: Patient = {
    pid,
    name: cleanName,
    age: validation.resolvedAge,
    dob: input.dob?.trim() || undefined,
    gender: input.gender,
    blood: input.blood,
    phone: cleanPhone,
    email,
    address: input.address?.trim() || undefined,
    emergencyContactName: input.emergencyContactName?.trim() || undefined,
    emergencyContactPhone: input.emergencyContactPhone?.trim() || undefined,
    hist: input.hist?.trim() || 'No prior conditions reported.',
    on: isoDateOffset(0),
  };

  const newUser: User = {
    id: `U-P${paddedSeq}`,
    pid,
    user: email,
    pw: hashPassword(rawPassword),
    role: 'PATIENT',
    name: cleanName,
    active: true,
  };

  const action =
    mode === 'self' ? 'PATIENT_SELF_REGISTERED' : 'PATIENT_REGISTERED';
  const actorRole: Role | 'ANON' = actor ? actor.role : 'PATIENT';
  const actorName = actor ? actor.name : cleanName;

  let nextDb: HospitalDB = {
    ...db,
    patients: [...db.patients, newPatient],
    users: [...db.users, newUser],
  };

  nextDb = appendAudit(
    nextDb,
    action,
    `${pid} ${cleanName} (${email})`,
    actorRole,
    actorName
  );

  return {
    db: nextDb,
    result: {
      ok: true,
      patient: newPatient,
      user: toSessionUser(newUser),
    },
  };
}

export function registerPatientSelf(
  db: HospitalDB,
  input: PatientRegistrationInput,
  referenceDate: Date = new Date()
): { db: HospitalDB; result: RegistrationResult } {
  return registerPatientCore(db, input, 'self', null, referenceDate);
}

export function registerPatientByStaff(
  db: HospitalDB,
  actor: SessionUser | null,
  input: PatientRegistrationInput,
  referenceDate: Date = new Date()
): { db: HospitalDB; result: RegistrationResult } {
  if (!actor || (actor.role !== 'STAFF' && actor.role !== 'ADMIN')) {
    const nextDb = appendAudit(
      db,
      'RBAC_BLOCKED',
      'Unauthorized attempt to register patient via staff flow.',
      actor?.role || 'ANON',
      actor?.name || 'Unknown'
    );
    return {
      db: nextDb,
      result: {
        ok: false,
        errors: { form: 'Only reception staff or administrators can register walk-in patients.' },
        errorMessage: 'Only reception staff or administrators can register walk-in patients.',
      },
    };
  }
  return registerPatientCore(db, input, 'staff', actor, referenceDate);
}

export function isSlotTaken(
  db: HospitalDB,
  docId: string,
  date: string,
  slot: string,
  pid?: string
): boolean {
  return db.appts.some(
    (a) =>
      a.st !== 'Cancelled' &&
      a.date === date &&
      a.slot === slot &&
      (a.doc === docId || (Boolean(pid) && a.pid === pid))
  );
}

export function bookAppointment(
  db: HospitalDB,
  actor: SessionUser | null,
  params: { pid: string; doc: string; date: string; slot: string; reason: string }
): { db: HospitalDB; appointment?: Appointment; error?: string } {
  if (!actor || !['PATIENT', 'STAFF', 'ADMIN'].includes(actor.role)) {
    return { db, error: 'Your role cannot book appointments.' };
  }
  const targetPid = actor.role === 'PATIENT' ? actor.pid || '' : params.pid;
  const patient = db.patients.find((p) => p.pid === targetPid);
  const doctor = db.users.find((u) => u.doc === params.doc && u.role === 'DOCTOR');

  if (!patient || !doctor || !params.date || !params.slot) {
    return { db, error: 'Choose a patient, doctor, date, and time slot.' };
  }

  if (isSlotTaken(db, params.doc, params.date, params.slot, targetPid)) {
    return { db, error: 'That slot was just taken. Pick another time.' };
  }

  const appt: Appointment = {
    id: randomId('APT'),
    pid: targetPid,
    pn: patient.name,
    doc: params.doc,
    dn: doctor.name,
    spec: doctor.spec || 'General',
    date: params.date,
    slot: params.slot,
    reason: params.reason.trim() || 'General consultation',
    st: 'Scheduled',
  };

  let nextDb: HospitalDB = {
    ...db,
    appts: [appt, ...db.appts],
  };
  nextDb = appendAudit(
    nextDb,
    'APPOINTMENT_BOOKED',
    `${appt.id}: ${patient.pid} with ${doctor.name}, ${params.date} ${params.slot}`,
    actor.role,
    actor.name
  );
  return { db: nextDb, appointment: appt };
}

export function cancelAppointment(
  db: HospitalDB,
  actor: SessionUser | null,
  appointmentId: string
): { db: HospitalDB; error?: string } {
  const appt = db.appts.find((a) => a.id === appointmentId);
  if (!appt) return { db, error: 'Appointment not found.' };
  if (
    !actor ||
    (actor.role === 'PATIENT' && appt.pid !== actor.pid) ||
    (actor.role === 'DOCTOR' && appt.doc !== actor.doc)
  ) {
    return { db, error: 'You can only cancel your own appointments.' };
  }

  let nextDb: HospitalDB = {
    ...db,
    appts: db.appts.map((a) =>
      a.id === appointmentId ? { ...a, st: 'Cancelled' } : a
    ),
  };
  nextDb = appendAudit(
    nextDb,
    'APPOINTMENT_CANCELLED',
    appointmentId,
    actor.role,
    actor.name
  );
  return { db: nextDb };
}

export function issuePrescription(
  db: HospitalDB,
  actor: SessionUser | null,
  params: {
    aptId: string;
    diagnosis: string;
    meds: Medication[];
    note: string;
  }
): { db: HospitalDB; rx?: Prescription; error?: string } {
  if (!actor || actor.role !== 'DOCTOR') {
    return { db, error: 'Only doctors can issue prescriptions.' };
  }
  const appt = db.appts.find((a) => a.id === params.aptId);
  if (!appt || appt.doc !== actor.doc) {
    return { db, error: 'That appointment is not on your schedule.' };
  }
  const cleanMeds = params.meds.filter((m) => m.n.trim());
  if (!cleanMeds.length) {
    return { db, error: 'Add at least one medicine.' };
  }
  if (!params.diagnosis.trim()) {
    return { db, error: 'Diagnosis is required.' };
  }

  const rx: Prescription = {
    id: randomId('RX'),
    apt: appt.id,
    pid: appt.pid,
    pn: appt.pn,
    doc: actor.doc || '',
    dn: actor.name,
    dx: params.diagnosis.trim(),
    meds: cleanMeds,
    note: params.note.trim() || 'Follow the prescribed dosage.',
    date: isoDateOffset(0),
  };

  let nextDb: HospitalDB = {
    ...db,
    rx: [rx, ...db.rx],
    appts: db.appts.map((a) =>
      a.id === appt.id ? { ...a, st: 'Completed' } : a
    ),
  };
  nextDb = appendAudit(
    nextDb,
    'PRESCRIPTION_ISSUED',
    `${rx.id} for ${appt.pid}`,
    actor.role,
    actor.name
  );
  return { db: nextDb, rx };
}

export function createInvoice(
  db: HospitalDB,
  actor: SessionUser | null,
  params: { pid: string; items: InvoiceItem[] }
): { db: HospitalDB; invoice?: Invoice; error?: string } {
  if (!actor || (actor.role !== 'STAFF' && actor.role !== 'ADMIN')) {
    return { db, error: 'Only staff or admin can create invoices.' };
  }
  const patient = db.patients.find((p) => p.pid === params.pid);
  const validItems = params.items.filter((i) => i.d.trim() && i.a > 0);
  if (!patient || !validItems.length) {
    return { db, error: 'Add at least one line item with an amount above ₹0.' };
  }
  const total = validItems.reduce((sum, item) => sum + item.a, 0);
  const invoice: Invoice = {
    id: randomId('INV'),
    apt: 'DIRECT',
    pid: patient.pid,
    pn: patient.name,
    items: validItems,
    total,
    paid: false,
    method: null,
    rcpt: null,
    date: isoDateOffset(0),
    paidAt: null,
  };

  let nextDb: HospitalDB = {
    ...db,
    inv: [invoice, ...db.inv],
  };
  nextDb = appendAudit(
    nextDb,
    'INVOICE_GENERATED',
    `${invoice.id} ${formatInr(total)} for ${patient.pid}`,
    actor.role,
    actor.name
  );
  return { db: nextDb, invoice };
}

export function settleInvoice(
  db: HospitalDB,
  actor: SessionUser | null,
  invoiceId: string,
  method: string
): { db: HospitalDB; invoice?: Invoice; error?: string } {
  const existing = db.inv.find((i) => i.id === invoiceId);
  if (!existing || existing.paid) {
    return { db, error: 'Invoice not found or already settled.' };
  }
  if (!actor || (actor.role === 'PATIENT' && existing.pid !== actor.pid)) {
    return { db, error: 'Not your invoice.' };
  }

  const rcpt = `RCP-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  const paidAt = new Date().toLocaleString();
  const updated: Invoice = {
    ...existing,
    paid: true,
    method,
    rcpt,
    paidAt,
  };

  let nextDb: HospitalDB = {
    ...db,
    inv: db.inv.map((i) => (i.id === invoiceId ? updated : i)),
  };
  nextDb = appendAudit(
    nextDb,
    'PAYMENT_SETTLED',
    `${invoiceId} via ${method} (${rcpt})`,
    actor.role,
    actor.name
  );
  return { db: nextDb, invoice: updated };
}

export function toggleUserStatus(
  db: HospitalDB,
  actor: SessionUser | null,
  targetUserId: string
): { db: HospitalDB; error?: string } {
  if (!actor || actor.role !== 'ADMIN') {
    return { db, error: 'Administrator access required.' };
  }
  const target = db.users.find((u) => u.id === targetUserId);
  if (!target) return { db, error: 'Account not found.' };
  if (target.id === actor.id) {
    return { db, error: 'You cannot suspend your own account.' };
  }

  const nextActive = !target.active;
  let nextDb: HospitalDB = {
    ...db,
    users: db.users.map((u) =>
      u.id === targetUserId ? { ...u, active: nextActive } : u
    ),
  };
  nextDb = appendAudit(
    nextDb,
    'ACCOUNT_STATUS_CHANGED',
    `${target.user} is now ${nextActive ? 'active' : 'suspended'}`,
    actor.role,
    actor.name
  );
  return { db: nextDb };
}
