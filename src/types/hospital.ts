export type Role = 'PATIENT' | 'DOCTOR' | 'STAFF' | 'ADMIN';

export type Gender = 'Female' | 'Male' | 'Other';

export type BloodGroup = 'O+' | 'O-' | 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-';

export type AppointmentStatus = 'Scheduled' | 'Completed' | 'Cancelled';

export type InvoiceCategory = 'Consultation' | 'Medicine' | 'Lab';

export interface User {
  id: string;
  user: string;
  pw: string;
  role: Role;
  name: string;
  active: boolean;
  pid?: string;
  doc?: string;
  spec?: string;
  exp?: string;
  fee?: number;
}

export type SessionUser = Omit<User, 'pw'>;

export interface Patient {
  pid: string;
  name: string;
  age: number;
  dob?: string;
  gender: Gender;
  blood: BloodGroup;
  phone: string;
  email: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  hist: string;
  on: string;
}

export interface Appointment {
  id: string;
  pid: string;
  pn: string;
  doc: string;
  dn: string;
  spec: string;
  date: string;
  slot: string;
  reason: string;
  st: AppointmentStatus;
}

export interface Medication {
  n: string;
  d: string;
  f: string;
  t: string;
}

export interface Prescription {
  id: string;
  apt: string;
  pid: string;
  pn: string;
  doc: string;
  dn: string;
  dx: string;
  meds: Medication[];
  note: string;
  date: string;
}

export interface InvoiceItem {
  d: string;
  c: InvoiceCategory;
  a: number;
}

export interface Invoice {
  id: string;
  apt: string;
  pid: string;
  pn: string;
  items: InvoiceItem[];
  total: number;
  paid: boolean;
  method: string | null;
  rcpt: string | null;
  date: string;
  paidAt: string | null;
}

export interface AuditLogEntry {
  id: string;
  ts: string;
  role: Role | 'SYSTEM' | 'ANON';
  who: string;
  act: string;
  det: string;
}

export interface HospitalDB {
  users: User[];
  patients: Patient[];
  appts: Appointment[];
  rx: Prescription[];
  inv: Invoice[];
  log: AuditLogEntry[];
}

export interface PatientRegistrationInput {
  name: string;
  email: string;
  phone: string;
  dob?: string;
  age?: number | string;
  gender: Gender;
  blood: BloodGroup;
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  hist?: string;
  password?: string;
  confirmPassword?: string;
  consent?: boolean;
}

export type ValidationErrors = Partial<Record<keyof PatientRegistrationInput | 'form', string>>;

export interface RegistrationResult {
  ok: boolean;
  patient?: Patient;
  user?: SessionUser;
  errors?: ValidationErrors;
  errorMessage?: string;
}
