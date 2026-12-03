import { useEffect, useState, type FormEvent } from 'react';
import { X, AlertCircle } from 'lucide-react';
import {
  PatientRegistrationInput,
  RegistrationResult,
  Role,
  SessionUser,
} from '../types/hospital';
import { DEMO_CREDENTIALS } from '../lib/hospitalStore';
import { PatientRegistrationForm } from './PatientRegistrationForm';

interface AuthModalProps {
  open: boolean;
  initialRole: Role;
  initialMode: 'login' | 'register';
  onClose: () => void;
  onLogin: (identifier: string, password: string, role: Role) => string | null;
  onRegisterSelf: (input: PatientRegistrationInput) => RegistrationResult;
  onQuickEnterPortal: (user: SessionUser, goToBook?: boolean) => void;
}

const ROLES: Role[] = ['PATIENT', 'DOCTOR', 'STAFF', 'ADMIN'];

export function AuthModal({
  open,
  initialRole,
  initialMode,
  onClose,
  onLogin,
  onRegisterSelf,
  onQuickEnterPortal,
}: AuthModalProps) {
  const [role, setRole] = useState<Role>(initialRole);
  const [mode, setMode] = useState<'login' | 'register'>(
    initialRole === 'PATIENT' ? initialMode : 'login'
  );
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setRole(initialRole);
      setMode(initialRole === 'PATIENT' ? initialMode : 'login');
      setError(null);
      setIdentifier('');
      setPassword('');
    }
  }, [open, initialRole, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleRoleChange = (nextRole: Role) => {
    setRole(nextRole);
    if (nextRole !== 'PATIENT') setMode('login');
    setError(null);
  };

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    const err = onLogin(identifier, password, role);
    if (err) {
      setError(err);
    }
  };

  const fillDemo = () => {
    setIdentifier(DEMO_CREDENTIALS[role].user);
    setPassword(DEMO_CREDENTIALS[role].pw);
    setError(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#05080f]/60 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className={`w-full max-h-[90vh] overflow-y-auto rounded-xl border border-[#dde3ec] bg-white p-6 shadow-xl dark:border-[#26304a] dark:bg-[#121826] ${
          mode === 'register' && role === 'PATIENT' ? 'max-w-2xl' : 'max-w-md'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="auth-modal-title"
              className="text-2xl font-semibold text-[#101828] dark:text-[#e8edf6]"
            >
              {mode === 'register' && role === 'PATIENT'
                ? 'New patient registration'
                : 'Portal sign in'}
            </h2>
            <p className="mt-1 text-sm text-[#5b6678] dark:text-[#98a3b8]">
              {mode === 'register' && role === 'PATIENT'
                ? 'Create your patient ID and secure portal account.'
                : 'Choose your role portal, then enter your credentials.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg border border-[#dde3ec] p-2 text-[#5b6678] transition-colors hover:bg-[#f6f8fb] hover:text-[#101828] dark:border-[#26304a] dark:text-[#98a3b8] dark:hover:bg-[#182033] dark:hover:text-[#e8edf6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Select portal role"
          className="mt-5 grid grid-cols-4 gap-1 rounded-lg bg-[#f6f8fb] p-1 dark:bg-[#182033]"
        >
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={role === r}
              onClick={() => handleRoleChange(r)}
              className={`rounded-md py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                role === r
                  ? 'bg-white text-[#101828] shadow-xs dark:bg-[#121826] dark:text-[#e8edf6]'
                  : 'text-[#5b6678] hover:text-[#101828] dark:text-[#98a3b8] dark:hover:text-[#e8edf6]'
              }`}
            >
              {r[0] + r.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {role === 'PATIENT' && (
          <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg border border-[#dde3ec] bg-[#f6f8fb] p-1 dark:border-[#26304a] dark:bg-[#182033]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-[#2556e0] text-white dark:bg-[#6b93ff] dark:text-[#0b0f17]'
                  : 'text-[#5b6678] hover:text-[#101828] dark:text-[#98a3b8] dark:hover:text-[#e8edf6]'
              }`}
            >
              Existing patient sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-[#2556e0] text-white dark:bg-[#6b93ff] dark:text-[#0b0f17]'
                  : 'text-[#5b6678] hover:text-[#101828] dark:text-[#98a3b8] dark:hover:text-[#e8edf6]'
              }`}
            >
              New patient registration
            </button>
          </div>
        )}

        {mode === 'register' && role === 'PATIENT' ? (
          <div className="mt-5">
            <PatientRegistrationForm
              mode="self"
              compact
              onSubmit={onRegisterSelf}
              onEnterPortal={(user) => onQuickEnterPortal(user, false)}
              onBookNow={(user) => onQuickEnterPortal(user, true)}
              onSwitchToLogin={() => setMode('login')}
            />
          </div>
        ) : (
          <form onSubmit={handleLoginSubmit} className="mt-5 grid gap-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg bg-[#fde4e1] px-3 py-2 text-xs font-medium text-[#b42318] dark:bg-[#3a1512] dark:text-[#ff8d82]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-identifier"
                className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
              >
                Email or admin ID
              </label>
              <input
                id="login-identifier"
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full rounded-lg border border-[#dde3ec] bg-[#f6f8fb] px-3 py-2 text-sm text-[#101828] focus-visible:outline-2 focus-visible:outline-[#2556e0] dark:border-[#26304a] dark:bg-[#182033] dark:text-[#e8edf6] dark:focus-visible:outline-[#6b93ff]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-medium text-[#5b6678] dark:text-[#98a3b8]"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[#dde3ec] bg-[#f6f8fb] px-3 py-2 text-sm text-[#101828] focus-visible:outline-2 focus-visible:outline-[#2556e0] dark:border-[#26304a] dark:bg-[#182033] dark:text-[#e8edf6] dark:focus-visible:outline-[#6b93ff]"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#2556e0] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e46bd] dark:bg-[#6b93ff] dark:text-[#0b0f17] dark:hover:bg-[#82a5ff]"
            >
              Enter {role.toLowerCase()} portal
            </button>

            <button
              type="button"
              onClick={fillDemo}
              className="w-full rounded-lg border border-[#dde3ec] px-4 py-2 text-sm font-medium text-[#101828] transition-colors hover:bg-[#f6f8fb] dark:border-[#26304a] dark:text-[#e8edf6] dark:hover:bg-[#182033]"
            >
              Fill demo {role.toLowerCase()} login
            </button>

            <p className="text-xs text-[#5b6678] dark:text-[#98a3b8]">
              Hospital records sync with your Vitalis Health backend database.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
