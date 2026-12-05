// import {
//   Appointment,
//   AuditLogEntry,
//   HospitalDB,
//   Invoice,
//   Patient,
//   Prescription,
//   User,
// } from '../types/hospital';
// import { getSupabaseClient } from './supabaseClient';
// import { saveDatabase, seedDatabase } from './hospitalStore';

// interface HospitalUserRow {
//   id: string;
//   login_id: string;
//   pw_hash: string;
//   role: User['role'];
//   name: string;
//   active: boolean;
//   pid: string | null;
//   doc: string | null;
//   spec: string | null;
//   exp: string | null;
//   fee: number | null;
// }

// interface PatientRow {
//   pid: string;
//   name: string;
//   age: number;
//   dob: string | null;
//   gender: Patient['gender'];
//   blood: Patient['blood'];
//   phone: string;
//   email: string;
//   address: string | null;
//   emergency_contact_name: string | null;
//   emergency_contact_phone: string | null;
//   hist: string;
//   registered_on: string;
// }

// interface AppointmentRow {
//   id: string;
//   pid: string;
//   pn: string;
//   doc: string;
//   dn: string;
//   spec: string;
//   date: string;
//   slot: string;
//   reason: string;
//   st: Appointment['st'];
// }

// interface PrescriptionRow {
//   id: string;
//   apt: string;
//   pid: string;
//   pn: string;
//   doc: string;
//   dn: string;
//   dx: string;
//   meds: Prescription['meds'];
//   note: string;
//   date: string;
// }

// interface InvoiceRow {
//   id: string;
//   apt: string;
//   pid: string;
//   pn: string;
//   items: Invoice['items'];
//   total: number;
//   paid: boolean;
//   method: string | null;
//   rcpt: string | null;
//   date: string;
//   paid_at: string | null;
// }

// interface AuditLogRow {
//   id: string;
//   ts: string;
//   role: AuditLogEntry['role'];
//   who: string;
//   act: string;
//   det: string;
// }

// function toUserRow(u: User): HospitalUserRow {
//   return {
//     id: u.id,
//     login_id: u.user,
//     pw_hash: u.pw,
//     role: u.role,
//     name: u.name,
//     active: u.active,
//     pid: u.pid ?? null,
//     doc: u.doc ?? null,
//     spec: u.spec ?? null,
//     exp: u.exp ?? null,
//     fee: u.fee ?? null,
//   };
// }

// function fromUserRow(r: HospitalUserRow): User {
//   return {
//     id: r.id,
//     user: r.login_id,
//     pw: r.pw_hash,
//     role: r.role,
//     name: r.name,
//     active: r.active,
//     pid: r.pid ?? undefined,
//     doc: r.doc ?? undefined,
//     spec: r.spec ?? undefined,
//     exp: r.exp ?? undefined,
//     fee: r.fee ?? undefined,
//   };
// }

// function toPatientRow(p: Patient): PatientRow {
//   return {
//     pid: p.pid,
//     name: p.name,
//     age: p.age,
//     dob: p.dob ?? null,
//     gender: p.gender,
//     blood: p.blood,
//     phone: p.phone,
//     email: p.email,
//     address: p.address ?? null,
//     emergency_contact_name: p.emergencyContactName ?? null,
//     emergency_contact_phone: p.emergencyContactPhone ?? null,
//     hist: p.hist,
//     registered_on: p.on,
//   };
// }

// function fromPatientRow(r: PatientRow): Patient {
//   return {
//     pid: r.pid,
//     name: r.name,
//     age: r.age,
//     dob: r.dob ?? undefined,
//     gender: r.gender,
//     blood: r.blood,
//     phone: r.phone,
//     email: r.email,
//     address: r.address ?? undefined,
//     emergencyContactName: r.emergency_contact_name ?? undefined,
//     emergencyContactPhone: r.emergency_contact_phone ?? undefined,
//     hist: r.hist,
//     on: r.registered_on,
//   };
// }

// function toInvoiceRow(i: Invoice): InvoiceRow {
//   return {
//     id: i.id,
//     apt: i.apt,
//     pid: i.pid,
//     pn: i.pn,
//     items: i.items,
//     total: i.total,
//     paid: i.paid,
//     method: i.method,
//     rcpt: i.rcpt,
//     date: i.date,
//     paid_at: i.paidAt,
//   };
// }

// function fromInvoiceRow(r: InvoiceRow): Invoice {
//   return {
//     id: r.id,
//     apt: r.apt,
//     pid: r.pid,
//     pn: r.pn,
//     items: r.items,
//     total: r.total,
//     paid: r.paid,
//     method: r.method,
//     rcpt: r.rcpt,
//     date: r.date,
//     paidAt: r.paid_at,
//   };
// }

// export async function seedSupabaseDatabase(db: HospitalDB): Promise<boolean> {
//   const sb = await getSupabaseClient();
//   if (!sb) return false;
//   try {
//     const [uRes, pRes] = await Promise.all([
//       sb
//         .from('hospital_users')
//         .upsert(db.users.map(toUserRow), { onConflict: 'id', ignoreDuplicates: true }),
//       sb
//         .from('patients')
//         .upsert(db.patients.map(toPatientRow), { onConflict: 'pid', ignoreDuplicates: true }),
//     ]);
//     if (uRes.error || pRes.error) return false;

//     await Promise.all([
//       sb.from('appointments').upsert(db.appts, { onConflict: 'id', ignoreDuplicates: true }),
//       sb.from('prescriptions').upsert(db.rx, { onConflict: 'id', ignoreDuplicates: true }),
//       sb.from('invoices').upsert(db.inv.map(toInvoiceRow), { onConflict: 'id', ignoreDuplicates: true }),
//       sb.from('audit_logs').upsert(db.log, { onConflict: 'id', ignoreDuplicates: true }),
//     ]);
//     return true;
//   } catch {
//     return false;
//   }
// }

// export async function loadHospitalDBFromSupabase(): Promise<HospitalDB | null> {
//   const sb = await getSupabaseClient();
//   if (!sb) return null;

//   try {
//     const [usersRes, patientsRes, apptsRes, rxRes, invRes, logRes] =
//       await Promise.all([
//         sb.from('hospital_users').select('*'),
//         sb.from('patients').select('*').order('created_at', { ascending: true }),
//         sb.from('appointments').select('*').order('created_at', { ascending: false }),
//         sb.from('prescriptions').select('*').order('created_at', { ascending: false }),
//         sb.from('invoices').select('*').order('created_at', { ascending: false }),
//         sb.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(120),
//       ]);

//     if (
//       usersRes.error ||
//       patientsRes.error ||
//       apptsRes.error ||
//       rxRes.error ||
//       invRes.error ||
//       logRes.error
//     ) {
//       return null;
//     }

//     const userRows = (usersRes.data || []) as HospitalUserRow[];
//     if (userRows.length === 0) {
//       const seeded = seedDatabase();
//       await seedSupabaseDatabase(seeded);
//       saveDatabase(seeded);
//       return seeded;
//     }

//     const nextDb: HospitalDB = {
//       users: userRows.map(fromUserRow),
//       patients: ((patientsRes.data || []) as PatientRow[]).map(fromPatientRow),
//       appts: (apptsRes.data || []) as AppointmentRow[],
//       rx: (rxRes.data || []) as PrescriptionRow[],
//       inv: ((invRes.data || []) as InvoiceRow[]).map(fromInvoiceRow),
//       log: (logRes.data || []) as AuditLogRow[],
//     };

//     saveDatabase(nextDb);
//     return nextDb;
//   } catch {
//     return null;
//   }
// }

// export async function syncAuditEntryToSupabase(entry: AuditLogEntry): Promise<void> {
//   const sb = await getSupabaseClient();
//   if (!sb) return;
//   try {
//     await sb.from('audit_logs').insert(entry);
//   } catch {
//     // Non-blocking
//   }
// }

// export async function syncPatientRegistrationToSupabase(params: {
//   patient: Patient;
//   user: User;
//   audit?: AuditLogEntry;
// }): Promise<void> {
//   const sb = await getSupabaseClient();
//   if (!sb) return;
//   try {
//     await sb.from('patients').upsert(toPatientRow(params.patient), { onConflict: 'pid' });
//     await sb.from('hospital_users').upsert(toUserRow(params.user), { onConflict: 'id' });
//     if (params.audit) {
//       await sb.from('audit_logs').insert(params.audit);
//     }
//   } catch {
//     // Non-blocking
//   }
// }

// export async function syncAppointmentToSupabase(params: {
//   appointment: Appointment;
//   audit?: AuditLogEntry;
// }): Promise<{ conflict: boolean }> {
//   const sb = await getSupabaseClient();
//   if (!sb) return { conflict: false };
//   try {
//     const { error } = await sb.from('appointments').upsert(params.appointment, { onConflict: 'id' });
//     if (error) {
//       if (error.code === '23505') {
//         return { conflict: true };
//       }
//       return { conflict: false };
//     }
//     if (params.audit) {
//       await sb.from('audit_logs').insert(params.audit);
//     }
//     return { conflict: false };
//   } catch {
//     return { conflict: false };
//   }
// }

// export async function syncPrescriptionToSupabase(params: {
//   rx: Prescription;
//   appointmentId: string;
//   audit?: AuditLogEntry;
// }): Promise<void> {
//   const sb = await getSupabaseClient();
//   if (!sb) return;
//   try {
//     await Promise.all([
//       sb.from('prescriptions').upsert(params.rx, { onConflict: 'id' }),
//       sb.from('appointments').update({ st: 'Completed' }).eq('id', params.appointmentId),
//       params.audit ? sb.from('audit_logs').insert(params.audit) : Promise.resolve(),
//     ]);
//   } catch {
//     // Non-blocking
//   }
// }

// export async function syncInvoiceToSupabase(params: {
//   invoice: Invoice;
//   audit?: AuditLogEntry;
// }): Promise<void> {
//   const sb = await getSupabaseClient();
//   if (!sb) return;
//   try {
//     await Promise.all([
//       sb.from('invoices').upsert(toInvoiceRow(params.invoice), { onConflict: 'id' }),
//       params.audit ? sb.from('audit_logs').insert(params.audit) : Promise.resolve(),
//     ]);
//   } catch {
//     // Non-blocking
//   }
// }

// export async function syncUserStatusToSupabase(params: {
//   userId: string;
//   active: boolean;
//   audit?: AuditLogEntry;
// }): Promise<void> {
//   const sb = await getSupabaseClient();
//   if (!sb) return;
//   try {
//     await Promise.all([
//       sb.from('hospital_users').update({ active: params.active }).eq('id', params.userId),
//       params.audit ? sb.from('audit_logs').insert(params.audit) : Promise.resolve(),
//     ]);
//   } catch {
//     // Non-blocking
//   }
// }

// export async function resetHospitalDBInSupabase(db: HospitalDB): Promise<void> {
//   const sb = await getSupabaseClient();
//   if (!sb) return;
//   try {
//     await Promise.all([
//       sb.from('audit_logs').delete().neq('id', ''),
//       sb.from('invoices').delete().neq('id', ''),
//       sb.from('prescriptions').delete().neq('id', ''),
//       sb.from('appointments').delete().neq('id', ''),
//       sb.from('patients').delete().neq('pid', ''),
//       sb.from('hospital_users').delete().neq('id', ''),
//     ]);
//     await seedSupabaseDatabase(db);
//   } catch {
//     // Non-blocking
//   }
// }
import {
  Appointment,
  AuditLogEntry,
  HospitalDB,
  Invoice,
  Patient,
  Prescription,
  User,
} from '../types/hospital';
import { getSupabaseClient } from './supabaseClient';
import { saveDatabase, seedDatabase } from './hospitalStore';

interface HospitalUserRow {
  id: string;
  login_id: string;
  pw_hash: string;
  role: User['role'];
  name: string;
  active: boolean;
  pid: string | null;
  doc: string | null;
  spec: string | null;
  exp: string | null;
  fee: number | null;
}

interface PatientRow {
  pid: string;
  name: string;
  age: number;
  dob: string | null;
  gender: Patient['gender'];
  blood: Patient['blood'];
  phone: string;
  email: string;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  hist: string;
  registered_on: string;
}

interface AppointmentRow {
  id: string;
  pid: string;
  pn: string;
  doc: string;
  dn: string;
  spec: string;
  date: string;
  slot: string;
  reason: string;
  st: Appointment['st'];
}

interface PrescriptionRow {
  id: string;
  apt: string;
  pid: string;
  pn: string;
  doc: string;
  dn: string;
  dx: string;
  meds: Prescription['meds'];
  note: string;
  date: string;
}

interface InvoiceRow {
  id: string;
  apt: string;
  pid: string;
  pn: string;
  items: Invoice['items'];
  total: number;
  paid: boolean;
  method: string | null;
  rcpt: string | null;
  date: string;
  paid_at: string | null;
}

interface AuditLogRow {
  id: string;
  ts: string;
  role: AuditLogEntry['role'];
  who: string;
  act: string;
  det: string;
}

function toUserRow(u: User): HospitalUserRow {
  return {
    id: u.id,
    login_id: u.user,
    pw_hash: u.pw,
    role: u.role,
    name: u.name,
    active: u.active,
    pid: u.pid ?? null,
    doc: u.doc ?? null,
    spec: u.spec ?? null,
    exp: u.exp ?? null,
    fee: u.fee ?? null,
  };
}

function fromUserRow(r: HospitalUserRow): User {
  return {
    id: r.id,
    user: r.login_id,
    pw: r.pw_hash,
    role: r.role,
    name: r.name,
    active: r.active,
    pid: r.pid ?? undefined,
    doc: r.doc ?? undefined,
    spec: r.spec ?? undefined,
    exp: r.exp ?? undefined,
    fee: r.fee ?? undefined,
  };
}

function toPatientRow(p: Patient): PatientRow {
  return {
    pid: p.pid,
    name: p.name,
    age: p.age,
    dob: p.dob ?? null,
    gender: p.gender,
    blood: p.blood,
    phone: p.phone,
    email: p.email,
    address: p.address ?? null,
    emergency_contact_name: p.emergencyContactName ?? null,
    emergency_contact_phone: p.emergencyContactPhone ?? null,
    hist: p.hist,
    registered_on: p.on,
  };
}

function fromPatientRow(r: PatientRow): Patient {
  return {
    pid: r.pid,
    name: r.name,
    age: r.age,
    dob: r.dob ?? undefined,
    gender: r.gender,
    blood: r.blood,
    phone: r.phone,
    email: r.email,
    address: r.address ?? undefined,
    emergencyContactName: r.emergency_contact_name ?? undefined,
    emergencyContactPhone: r.emergency_contact_phone ?? undefined,
    hist: r.hist,
    on: r.registered_on,
  };
}

function toInvoiceRow(i: Invoice): InvoiceRow {
  return {
    id: i.id,
    apt: i.apt,
    pid: i.pid,
    pn: i.pn,
    items: i.items,
    total: i.total,
    paid: i.paid,
    method: i.method,
    rcpt: i.rcpt,
    date: i.date,
    paid_at: i.paidAt,
  };
}

function fromInvoiceRow(r: InvoiceRow): Invoice {
  return {
    id: r.id,
    apt: r.apt,
    pid: r.pid,
    pn: r.pn,
    items: r.items,
    total: r.total,
    paid: r.paid,
    method: r.method,
    rcpt: r.rcpt,
    date: r.date,
    paidAt: r.paid_at,
  };
}

export async function seedSupabaseDatabase(db: HospitalDB): Promise<boolean> {
  const sb = await getSupabaseClient();
  if (!sb) return false;
  try {
    const [uRes, pRes] = await Promise.all([
      sb
        .from('hospital_users')
        .upsert(db.users.map(toUserRow), { onConflict: 'id', ignoreDuplicates: true }),
      sb
        .from('patients')
        .upsert(db.patients.map(toPatientRow), { onConflict: 'pid', ignoreDuplicates: true }),
    ]);
    if (uRes.error || pRes.error) return false;

    await Promise.all([
      sb.from('appointments').upsert(db.appts, { onConflict: 'id', ignoreDuplicates: true }),
      sb.from('prescriptions').upsert(db.rx, { onConflict: 'id', ignoreDuplicates: true }),
      sb.from('invoices').upsert(db.inv.map(toInvoiceRow), { onConflict: 'id', ignoreDuplicates: true }),
      sb.from('audit_logs').upsert(db.log, { onConflict: 'id', ignoreDuplicates: true }),
    ]);
    return true;
  } catch {
    return false;
  }
}

export async function loadHospitalDBFromSupabase(): Promise<HospitalDB | null> {
  const sb = await getSupabaseClient();
  if (!sb) return null;

  try {
    const [usersRes, patientsRes, apptsRes, rxRes, invRes, logRes] =
      await Promise.all([
        sb.from('hospital_users').select('*'),
        sb.from('patients').select('*').order('created_at', { ascending: true }),
        sb.from('appointments').select('*').order('created_at', { ascending: false }),
        sb.from('prescriptions').select('*').order('created_at', { ascending: false }),
        sb.from('invoices').select('*').order('created_at', { ascending: false }),
        sb.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(120),
      ]);

    if (
      usersRes.error ||
      patientsRes.error ||
      apptsRes.error ||
      rxRes.error ||
      invRes.error ||
      logRes.error
    ) {
      return null;
    }

    const seeded = seedDatabase();
    const userRows = (usersRes.data || []) as HospitalUserRow[];
    if (userRows.length === 0) {
      await seedSupabaseDatabase(seeded);
      saveDatabase(seeded);
      return seeded;
    }

    const remoteUsers = userRows.map(fromUserRow);
    const remotePatients = ((patientsRes.data || []) as PatientRow[]).map(fromPatientRow);

    const existingUserIds = new Set(remoteUsers.map((u) => u.id));
    const existingLogins = new Set(remoteUsers.map((u) => u.user.trim().toLowerCase()));
    const missingDemoUsers = seeded.users.filter(
      (u) => !existingUserIds.has(u.id) && !existingLogins.has(u.user.trim().toLowerCase())
    );

    const existingPids = new Set(remotePatients.map((p) => p.pid));
    const existingEmails = new Set(remotePatients.map((p) => p.email.trim().toLowerCase()));
    const missingDemoPatients = seeded.patients.filter(
      (p) => !existingPids.has(p.pid) && !existingEmails.has(p.email.trim().toLowerCase())
    );

    if (missingDemoUsers.length > 0 || missingDemoPatients.length > 0) {
      await Promise.all([
        missingDemoUsers.length > 0
          ? sb
              .from('hospital_users')
              .upsert(missingDemoUsers.map(toUserRow), {
                onConflict: 'id',
                ignoreDuplicates: true,
              })
          : Promise.resolve(),
        missingDemoPatients.length > 0
          ? sb
              .from('patients')
              .upsert(missingDemoPatients.map(toPatientRow), {
                onConflict: 'pid',
                ignoreDuplicates: true,
              })
          : Promise.resolve(),
      ]);
    }

    const nextDb: HospitalDB = {
      users: [...missingDemoUsers, ...remoteUsers],
      patients: [...missingDemoPatients, ...remotePatients],
      appts: (apptsRes.data || []) as AppointmentRow[],
      rx: (rxRes.data || []) as PrescriptionRow[],
      inv: ((invRes.data || []) as InvoiceRow[]).map(fromInvoiceRow),
      log: (logRes.data || []) as AuditLogRow[],
    };

    saveDatabase(nextDb);
    return nextDb;
  } catch {
    return null;
  }
}

export async function syncAuditEntryToSupabase(entry: AuditLogEntry): Promise<void> {
  const sb = await getSupabaseClient();
  if (!sb) return;
  try {
    await sb.from('audit_logs').insert(entry);
  } catch {
    // Non-blocking
  }
}

export async function syncPatientRegistrationToSupabase(params: {
  patient: Patient;
  user: User;
  audit?: AuditLogEntry;
}): Promise<void> {
  const sb = await getSupabaseClient();
  if (!sb) return;
  try {
    await sb.from('patients').upsert(toPatientRow(params.patient), { onConflict: 'pid' });
    await sb.from('hospital_users').upsert(toUserRow(params.user), { onConflict: 'id' });
    if (params.audit) {
      await sb.from('audit_logs').insert(params.audit);
    }
  } catch {
    // Non-blocking
  }
}

export async function syncAppointmentToSupabase(params: {
  appointment: Appointment;
  audit?: AuditLogEntry;
}): Promise<{ conflict: boolean }> {
  const sb = await getSupabaseClient();
  if (!sb) return { conflict: false };
  try {
    const { error } = await sb.from('appointments').upsert(params.appointment, { onConflict: 'id' });
    if (error) {
      if (error.code === '23505') {
        return { conflict: true };
      }
      return { conflict: false };
    }
    if (params.audit) {
      await sb.from('audit_logs').insert(params.audit);
    }
    return { conflict: false };
  } catch {
    return { conflict: false };
  }
}

export async function syncPrescriptionToSupabase(params: {
  rx: Prescription;
  appointmentId: string;
  audit?: AuditLogEntry;
}): Promise<void> {
  const sb = await getSupabaseClient();
  if (!sb) return;
  try {
    await Promise.all([
      sb.from('prescriptions').upsert(params.rx, { onConflict: 'id' }),
      sb.from('appointments').update({ st: 'Completed' }).eq('id', params.appointmentId),
      params.audit ? sb.from('audit_logs').insert(params.audit) : Promise.resolve(),
    ]);
  } catch {
    // Non-blocking
  }
}

export async function syncInvoiceToSupabase(params: {
  invoice: Invoice;
  audit?: AuditLogEntry;
}): Promise<void> {
  const sb = await getSupabaseClient();
  if (!sb) return;
  try {
    await Promise.all([
      sb.from('invoices').upsert(toInvoiceRow(params.invoice), { onConflict: 'id' }),
      params.audit ? sb.from('audit_logs').insert(params.audit) : Promise.resolve(),
    ]);
  } catch {
    // Non-blocking
  }
}

export async function syncUserStatusToSupabase(params: {
  userId: string;
  active: boolean;
  audit?: AuditLogEntry;
}): Promise<void> {
  const sb = await getSupabaseClient();
  if (!sb) return;
  try {
    await Promise.all([
      sb.from('hospital_users').update({ active: params.active }).eq('id', params.userId),
      params.audit ? sb.from('audit_logs').insert(params.audit) : Promise.resolve(),
    ]);
  } catch {
    // Non-blocking
  }
}

export async function resetHospitalDBInSupabase(db: HospitalDB): Promise<void> {
  const sb = await getSupabaseClient();
  if (!sb) return;
  try {
    await Promise.all([
      sb.from('audit_logs').delete().neq('id', ''),
      sb.from('invoices').delete().neq('id', ''),
      sb.from('prescriptions').delete().neq('id', ''),
      sb.from('appointments').delete().neq('id', ''),
      sb.from('patients').delete().neq('pid', ''),
      sb.from('hospital_users').delete().neq('id', ''),
    ]);
    await seedSupabaseDatabase(db);
  } catch {
    // Non-blocking
  }
}
