import { useId, useState, type FormEvent } from 'react';
import { Check, Eye, EyeOff, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import {
  BloodGroup,
  Gender,
  Patient,
  PatientRegistrationInput,
  RegistrationResult,
  SessionUser,
  ValidationErrors,
} from '../types/hospital';
import {
  BLOOD_GROUPS,
  GENDERS,
  calculateAgeFromDob,
  validatePasswordStrength,
} from '../lib/validation';
import { isoDateOffset } from '../lib/hospitalStore';

interface PatientRegistrationFormProps {
  mode: 'self' | 'staff';
  onSubmit: (input: PatientRegistrationInput) => RegistrationResult;
  onEnterPortal?: (user: SessionUser) => void;
  onBookNow?: (user: SessionUser) => void;
  onSwitchToLogin?: () => void;
  compact?: boolean;
}

const initialFormState = (): PatientRegistrationInput => ({
  name: '',
  email: '',
  phone: '',
  dob: '',
  age: '',
  gender: 'Female',
  blood: 'O+',
  address: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  hist: '',
  password: '',
  confirmPassword: '',
  consent: false,
});

export function PatientRegistrationForm({
  mode,
  onSubmit,
  onEnterPortal,
  onBookNow,
  onSwitchToLogin,
  compact = false,
}: PatientRegistrationFormProps) {
  const uid = useId();
  const [form, setForm] = useState<PatientRegistrationInput>(initialFormState);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [completed, setCompleted] = useState<{
    patient: Patient;
    user: SessionUser;
  } | null>(null);

  const computedAge = form.dob ? calculateAgeFromDob(form.dob) : null;
  const pwStrength = validatePasswordStrength(form.password ?? '');

  const updateField = <K extends keyof PatientRegistrationInput>(
    field: K,
    value: PatientRegistrationInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field] || errors.form) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        delete next.form;
        return next;
      });
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onSubmit(form);
    if (!res.ok) {
      setErrors(
        res.errors || {
          form: res.errorMessage || 'Could not complete registration.',
        }
      );
      return;
    }
    if (res.patient && res.user) {
      setCompleted({ patient: res.patient, user: res.user });
      setForm(initialFormState());
      setErrors({});
    }
  };

  if (completed) {
    return (
      <div
        className="rounded-xl border border-[#dde3ec] bg-white p-6 dark:border-[#26304a] dark:bg-[#121826]"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#0a7a45] dark:text-[#5fdb9b]" />
          <div className="min-w-0 flex-1">
            <h3 className="text-xl font-semibold text-[#101828] dark:text-[#e8edf6]">
              Patient registration confirmed
            </h3>
            <p className="mt-1 text-sm text-[#5b6678] dark:text-[#98a3b8]">
              Electronic health record and portal login are active immediately.
            </p>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-4 border-y border-[#dde3ec] py-4 sm:grid-cols-3 dark:border-[#26304a]">
          <div>
            <dt className="text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]">
              Patient ID
            </dt>
            <dd className="font-mono-tabular mt-1 text-base font-semibold text-[#2556e0] dark:text-[#6b93ff]">
              {completed.patient.pid}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]">
              Patient name
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#101828] dark:text-[#e8edf6]">
              {completed.patient.name}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]">
              Login email
            </dt>
            <dd className="mt-1 truncate text-sm text-[#101828] dark:text-[#e8edf6]">
              {completed.patient.email}
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {onBookNow && (
            <button
              type="button"
              onClick={() => onBookNow(completed.user)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2556e0] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e46bd] whitespace-nowrap shrink-0 dark:bg-[#6b93ff] dark:text-[#0b0f17] dark:hover:bg-[#82a5ff]"
            >
              Book first appointment
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
          {onEnterPortal && (
            <button
              type="button"
              onClick={() => onEnterPortal(completed.user)}
              className="inline-flex items-center rounded-lg border border-[#dde3ec] px-4 py-2.5 text-sm font-medium text-[#101828] transition-colors hover:bg-[#f6f8fb] whitespace-nowrap shrink-0 dark:border-[#26304a] dark:text-[#e8edf6] dark:hover:bg-[#182033]"
            >
              Open patient overview
            </button>
          )}
          <button
            type="button"
            onClick={() => setCompleted(null)}
            className="text-sm font-medium text-[#5b6678] hover:text-[#101828] dark:text-[#98a3b8] dark:hover:text-[#e8edf6]"
          >
            Register another patient
          </button>
        </div>
      </div>
    );
  }

  const inputCls = (hasErr?: string) =>
    `w-full rounded-lg border px-3 py-2 text-sm bg-[#f6f8fb] text-[#101828] placeholder:text-[#5b6678]/70 focus-visible:outline-2 focus-visible:outline-[#2556e0] dark:bg-[#182033] dark:text-[#e8edf6] dark:placeholder:text-[#98a3b8]/60 dark:focus-visible:outline-[#6b93ff] ${
      hasErr
        ? 'border-[#b42318] dark:border-[#ff8d82]'
        : 'border-[#dde3ec] dark:border-[#26304a]'
    }`;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={compact ? 'grid gap-4' : 'grid gap-5'}
      aria-label="Patient registration form"
    >
      {errors.form && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#b42318]/30 bg-[#fde4e1] px-3.5 py-2.5 text-sm text-[#b42318] dark:border-[#ff8d82]/30 dark:bg-[#3a1512] dark:text-[#ff8d82]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errors.form}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${uid}-name`}
            className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
          >
            Full legal name *
          </label>
          <input
            id={`${uid}-name`}
            type="text"
            required
            autoComplete="name"
            placeholder="e.g. Kavya Rao"
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
            className={inputCls(errors.name)}
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name && (
            <p className="mt-1 text-xs text-[#b42318] dark:text-[#ff8d82]">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${uid}-email`}
            className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
          >
            Email address (portal login) *
          </label>
          <input
            id={`${uid}-email`}
            type="email"
            required
            autoComplete="email"
            placeholder="kavya.rao@example.com"
            value={form.email}
            onChange={(e) => updateField('email', e.target.value)}
            className={inputCls(errors.email)}
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email && (
            <p className="mt-1 text-xs text-[#b42318] dark:text-[#ff8d82]">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor={`${uid}-phone`}
            className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
          >
            Mobile number *
          </label>
          <input
            id={`${uid}-phone`}
            type="tel"
            required
            autoComplete="tel"
            placeholder="+91 98450 77889"
            value={form.phone}
            onChange={(e) => updateField('phone', e.target.value)}
            className={inputCls(errors.phone)}
            aria-invalid={Boolean(errors.phone)}
          />
          {errors.phone && (
            <p className="mt-1 text-xs text-[#b42318] dark:text-[#ff8d82]">
              {errors.phone}
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor={`${uid}-dob`}
              className="block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
            >
              Date of birth {mode === 'self' ? '*' : ''}
            </label>
            {computedAge !== null && (
              <span className="font-mono-tabular text-xs text-[#2556e0] dark:text-[#6b93ff]">
                {computedAge} yrs
              </span>
            )}
          </div>
          <input
            id={`${uid}-dob`}
            type="date"
            max={isoDateOffset(0)}
            value={form.dob ?? ''}
            onChange={(e) => updateField('dob', e.target.value)}
            className={inputCls(errors.dob)}
            aria-invalid={Boolean(errors.dob)}
          />
          {errors.dob && (
            <p className="mt-1 text-xs text-[#b42318] dark:text-[#ff8d82]">
              {errors.dob}
            </p>
          )}
        </div>

        {mode === 'staff' && (
          <div>
            <label
              htmlFor={`${uid}-age`}
              className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
            >
              Or age (if DOB unknown)
            </label>
            <input
              id={`${uid}-age`}
              type="number"
              min={0}
              max={125}
              placeholder="e.g. 34"
              value={form.age ?? ''}
              onChange={(e) => updateField('age', e.target.value)}
              className={inputCls(errors.age)}
              aria-invalid={Boolean(errors.age)}
            />
            {errors.age && (
              <p className="mt-1 text-xs text-[#b42318] dark:text-[#ff8d82]">
                {errors.age}
              </p>
            )}
          </div>
        )}

        <div className={mode === 'self' ? 'grid grid-cols-2 gap-3' : ''}>
          <div>
            <label
              htmlFor={`${uid}-gender`}
              className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
            >
              Gender *
            </label>
            <select
              id={`${uid}-gender`}
              value={form.gender}
              onChange={(e) => updateField('gender', e.target.value as Gender)}
              className={inputCls(errors.gender)}
            >
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          {mode === 'self' && (
            <div>
              <label
                htmlFor={`${uid}-blood`}
                className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
              >
                Blood group *
              </label>
              <select
                id={`${uid}-blood`}
                value={form.blood}
                onChange={(e) =>
                  updateField('blood', e.target.value as BloodGroup)
                }
                className={inputCls(errors.blood)}
              >
                {BLOOD_GROUPS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {mode === 'staff' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor={`${uid}-blood-staff`}
              className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
            >
              Blood group *
            </label>
            <select
              id={`${uid}-blood-staff`}
              value={form.blood}
              onChange={(e) =>
                updateField('blood', e.target.value as BloodGroup)
              }
              className={inputCls(errors.blood)}
            >
              {BLOOD_GROUPS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor={`${uid}-em-name`}
              className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
            >
              Emergency contact name
            </label>
            <input
              id={`${uid}-em-name`}
              type="text"
              placeholder="Optional"
              value={form.emergencyContactName ?? ''}
              onChange={(e) =>
                updateField('emergencyContactName', e.target.value)
              }
              className={inputCls()}
            />
          </div>
          <div>
            <label
              htmlFor={`${uid}-em-phone`}
              className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
            >
              Emergency contact phone
            </label>
            <input
              id={`${uid}-em-phone`}
              type="tel"
              placeholder="Optional"
              value={form.emergencyContactPhone ?? ''}
              onChange={(e) =>
                updateField('emergencyContactPhone', e.target.value)
              }
              className={inputCls(errors.emergencyContactPhone)}
            />
            {errors.emergencyContactPhone && (
              <p className="mt-1 text-xs text-[#b42318] dark:text-[#ff8d82]">
                {errors.emergencyContactPhone}
              </p>
            )}
          </div>
        </div>
      )}

      {mode === 'self' && !compact && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${uid}-em-name`}
              className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
            >
              Emergency contact name
            </label>
            <input
              id={`${uid}-em-name`}
              type="text"
              placeholder="Spouse, parent, or guardian (optional)"
              value={form.emergencyContactName ?? ''}
              onChange={(e) =>
                updateField('emergencyContactName', e.target.value)
              }
              className={inputCls()}
            />
          </div>
          <div>
            <label
              htmlFor={`${uid}-em-phone`}
              className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
            >
              Emergency contact phone
            </label>
            <input
              id={`${uid}-em-phone`}
              type="tel"
              placeholder="+91 98450 00001"
              value={form.emergencyContactPhone ?? ''}
              onChange={(e) =>
                updateField('emergencyContactPhone', e.target.value)
              }
              className={inputCls(errors.emergencyContactPhone)}
            />
            {errors.emergencyContactPhone && (
              <p className="mt-1 text-xs text-[#b42318] dark:text-[#ff8d82]">
                {errors.emergencyContactPhone}
              </p>
            )}
          </div>
        </div>
      )}

      <div>
        <label
          htmlFor={`${uid}-hist`}
          className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
        >
          Medical history &amp; known allergies
        </label>
        <textarea
          id={`${uid}-hist`}
          rows={2}
          placeholder="Chronic conditions, current medications, or drug allergies (leave blank if none)"
          value={form.hist ?? ''}
          onChange={(e) => updateField('hist', e.target.value)}
          className={inputCls()}
        />
      </div>

      {mode === 'self' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${uid}-pw`}
                className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
              >
                Create portal password *
              </label>
              <div className="relative">
                <input
                  id={`${uid}-pw`}
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="Min 8 chars, upper, lower & number"
                  value={form.password ?? ''}
                  onChange={(e) => updateField('password', e.target.value)}
                  className={`${inputCls(errors.password)} pr-10`}
                  aria-invalid={Boolean(errors.password)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#5b6678] hover:text-[#101828] dark:text-[#98a3b8] dark:hover:text-[#e8edf6]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-[#b42318] dark:text-[#ff8d82]">
                  {errors.password}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${uid}-cpw`}
                className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
              >
                Confirm password *
              </label>
              <div className="relative">
                <input
                  id={`${uid}-cpw`}
                  type={showConfirm ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  value={form.confirmPassword ?? ''}
                  onChange={(e) =>
                    updateField('confirmPassword', e.target.value)
                  }
                  className={`${inputCls(errors.confirmPassword)} pr-10`}
                  aria-invalid={Boolean(errors.confirmPassword)}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={
                    showConfirm
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#5b6678] hover:text-[#101828] dark:text-[#98a3b8] dark:hover:text-[#e8edf6]"
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-[#b42318] dark:text-[#ff8d82]">
                  {errors.confirmPassword}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#5b6678] dark:text-[#98a3b8]">
            {[
              { ok: pwStrength.checks.minLength, label: '8+ characters' },
              { ok: pwStrength.checks.hasUpper, label: 'Uppercase letter' },
              { ok: pwStrength.checks.hasLower, label: 'Lowercase letter' },
              { ok: pwStrength.checks.hasDigit, label: 'Number' },
            ].map((item) => (
              <span
                key={item.label}
                className={`inline-flex items-center gap-1 ${
                  item.ok
                    ? 'text-[#0a7a45] dark:text-[#5fdb9b]'
                    : 'text-[#5b6678] dark:text-[#98a3b8]'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                {item.label}
              </span>
            ))}
          </div>

          <div>
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#101828] dark:text-[#e8edf6]">
              <input
                type="checkbox"
                checked={Boolean(form.consent)}
                onChange={(e) => updateField('consent', e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#dde3ec] accent-[#2556e0] dark:border-[#26304a] dark:accent-[#6b93ff]"
              />
              <span className="text-xs leading-relaxed text-[#5b6678] dark:text-[#98a3b8]">
                I consent to Vitalis Health creating my patient record for
                appointment scheduling, prescriptions, and clinical billing.
              </span>
            </label>
            {errors.consent && (
              <p className="mt-1 text-xs text-[#b42318] dark:text-[#ff8d82]">
                {errors.consent}
              </p>
            )}
          </div>
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-[#2556e0] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e46bd] whitespace-nowrap shrink-0 dark:bg-[#6b93ff] dark:text-[#0b0f17] dark:hover:bg-[#82a5ff]"
        >
          {mode === 'self'
            ? 'Complete patient registration'
            : 'Create patient record'}
        </button>

        {onSwitchToLogin && (
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-xs font-medium text-[#2556e0] hover:underline dark:text-[#6b93ff]"
          >
            Already registered? Sign in
          </button>
        )}
      </div>
    </form>
  );
}
