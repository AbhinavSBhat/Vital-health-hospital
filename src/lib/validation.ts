import {
  BloodGroup,
  Gender,
  PatientRegistrationInput,
  ValidationErrors,
} from '../types/hospital';

export const GENDERS: readonly Gender[] = ['Female', 'Male', 'Other'];
export const BLOOD_GROUPS: readonly BloodGroup[] = [
  'O+',
  'O-',
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
];

export function normalizeEmail(email: string): string {
  return String(email ?? '').trim().toLowerCase();
}

export function extractPhoneDigits(phone: string): string {
  return String(phone ?? '').replace(/\D/g, '');
}

/**
 * Produces a canonical comparison key for phone duplicate detection
 * so "+91 98450 11223", "98450-11223", and "9845011223" match reliably.
 */
export function normalizePhoneKey(phone: string): string {
  const digits = extractPhoneDigits(phone);
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  if (!normalized || normalized.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized);
}

export function isValidPhone(phone: string): boolean {
  const trimmed = String(phone ?? '').trim();
  if (!trimmed) return false;
  // Allow +, digits, spaces, hyphens, parentheses
  if (!/^\+?[\d\s\-()]+$/.test(trimmed)) return false;
  const digits = extractPhoneDigits(trimmed);
  if (digits.length < 10 || digits.length > 15) return false;
  // Reject repeated single digit like 0000000000 or 9999999999
  if (/^(\d)\1+$/.test(digits)) return false;
  return true;
}

export function calculateAgeFromDob(
  dob: string,
  referenceDate: Date = new Date()
): number | null {
  const raw = String(dob ?? '').trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth();
  const refDay = referenceDate.getUTCDate();

  const refUtc = new Date(Date.UTC(refYear, refMonth, refDay));
  if (parsed.getTime() > refUtc.getTime()) {
    return null;
  }

  let age = refYear - year;
  if (refMonth < month - 1 || (refMonth === month - 1 && refDay < day)) {
    age -= 1;
  }

  if (age < 0 || age > 125) return null;
  return age;
}

export interface PasswordStrengthResult {
  valid: boolean;
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasDigit: boolean;
  };
  message?: string;
}

export function validatePasswordStrength(password: string): PasswordStrengthResult {
  const pw = String(password ?? '');
  const checks = {
    minLength: pw.length >= 8,
    hasUpper: /[A-Z]/.test(pw),
    hasLower: /[a-z]/.test(pw),
    hasDigit: /\d/.test(pw),
  };
  const valid =
    checks.minLength && checks.hasUpper && checks.hasLower && checks.hasDigit;

  let message: string | undefined;
  if (!valid) {
    message =
      'Password must be at least 8 characters and include uppercase, lowercase, and a number.';
  }
  return { valid, checks, message };
}

export function validatePatientRegistration(
  input: PatientRegistrationInput,
  mode: 'self' | 'staff',
  referenceDate: Date = new Date()
): { valid: boolean; errors: ValidationErrors; resolvedAge: number | null } {
  const errors: ValidationErrors = {};

  const name = String(input.name ?? '').trim();
  if (name.length < 2) {
    errors.name = 'Enter the patient’s full name (at least 2 characters).';
  } else if (name.length > 100) {
    errors.name = 'Full name must be 100 characters or fewer.';
  } else if (!/[a-zA-Z]/.test(name)) {
    errors.name = 'Full name must contain alphabetic characters.';
  }

  const email = normalizeEmail(input.email);
  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address (e.g. name@domain.com).';
  }

  const phone = String(input.phone ?? '').trim();
  if (!phone) {
    errors.phone = 'Mobile or contact number is required.';
  } else if (!isValidPhone(phone)) {
    errors.phone = 'Enter a valid 10 to 15 digit phone number.';
  }

  let resolvedAge: number | null = null;
  const dob = String(input.dob ?? '').trim();
  if (dob) {
    const computed = calculateAgeFromDob(dob, referenceDate);
    if (computed === null) {
      errors.dob = 'Enter a valid past date of birth (age 0–125).';
    } else {
      resolvedAge = computed;
    }
  } else if (
    input.age !== undefined &&
    input.age !== null &&
    String(input.age).trim() !== ''
  ) {
    const numAge = Number(input.age);
    if (!Number.isInteger(numAge) || numAge < 0 || numAge > 125) {
      errors.age = 'Age must be a whole number between 0 and 125.';
    } else {
      resolvedAge = numAge;
    }
  } else {
    if (mode === 'self') {
      errors.dob = 'Date of birth is required.';
    } else {
      errors.age = 'Enter a date of birth or valid age (0–125).';
    }
  }

  if (!GENDERS.includes(input.gender)) {
    errors.gender = 'Select a gender option.';
  }

  if (!BLOOD_GROUPS.includes(input.blood)) {
    errors.blood = 'Select a valid blood group.';
  }

  const emPhone = String(input.emergencyContactPhone ?? '').trim();
  if (emPhone && !isValidPhone(emPhone)) {
    errors.emergencyContactPhone =
      'Emergency contact phone must be a valid 10 to 15 digit number.';
  }

  if (mode === 'self') {
    const pwCheck = validatePasswordStrength(input.password ?? '');
    if (!pwCheck.valid) {
      errors.password = pwCheck.message;
    }
    if ((input.password ?? '') !== (input.confirmPassword ?? '')) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    if (!input.consent) {
      errors.consent =
        'Confirm consent to create your electronic health record.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    resolvedAge,
  };
}
