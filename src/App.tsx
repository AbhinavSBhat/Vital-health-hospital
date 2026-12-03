import { useEffect, useState } from 'react';
import {
  HospitalDB,
  Invoice,
  InvoiceItem,
  Medication,
  PatientRegistrationInput,
  Prescription,
  RegistrationResult,
  Role,
  SessionUser,
} from './types/hospital';
import {
  SESSION_KEY,
  THEME_KEY,
  appendAudit,
  authenticateUser,
  bookAppointment,
  cancelAppointment,
  createInvoice,
  issuePrescription,
  loadDatabase,
  registerPatientByStaff,
  registerPatientSelf,
  saveDatabase,
  seedDatabase,
  settleInvoice,
  toggleUserStatus,
} from './lib/hospitalStore';
import {
  logInWithSupabase,
  logOutWithSupabase,
  signUpWithSupabase,
} from './lib/supabaseClient';
import {
  loadHospitalDBFromSupabase,
  resetHospitalDBInSupabase,
  syncAppointmentToSupabase,
  syncAuditEntryToSupabase,
  syncInvoiceToSupabase,
  syncPatientRegistrationToSupabase,
  syncPrescriptionToSupabase,
  syncUserStatusToSupabase,
} from './lib/supabaseStore';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { PortalShell } from './components/PortalShell';
import {
  EmergencyModal,
  InvoiceModal,
  PrescriptionModal,
} from './components/ClinicalModals';

interface ToastItem {
  id: number;
  message: string;
  isError: boolean;
}

export default function App() {
  const [db, setDb] = useState<HospitalDB>(() => loadDatabase());
  const [me, setMe] = useState<SessionUser | null>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as SessionUser) : null;
    } catch {
      return null;
    }
  });

  const [dark, setDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  const [tab, setTab] = useState('home');
  const [authModal, setAuthModal] = useState<{
    open: boolean;
    role: Role;
    mode: 'login' | 'register';
  }>({ open: false, role: 'PATIENT', mode: 'login' });

  const [sosOpen, setSosOpen] = useState(false);
  const [activeInvoiceId, setActiveInvoiceId] = useState<string | null>(null);
  const [activeRx, setActiveRx] = useState<Prescription | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [dark]);

  useEffect(() => {
    let active = true;
    void loadHospitalDBFromSupabase().then((remoteDb) => {
      if (active && remoteDb) {
        setDb(remoteDb);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const updateDb = (next: HospitalDB) => {
    setDb(next);
    saveDatabase(next);
  };

  const pushToast = (message: string, isError = false) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, isError }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const persistMe = (user: SessionUser | null) => {
    setMe(user);
    try {
      if (user) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore
    }
  };

  const handleLogin = (
    identifier: string,
    password: string,
    role: Role
  ): string | null => {
    const res = authenticateUser(db, identifier, password, role);
    updateDb(res.db);
    if (res.db.log[0]) {
      void syncAuditEntryToSupabase(res.db.log[0]);
    }
    if (res.error || !res.user) {
      return res.error || 'Unable to sign in.';
    }
    void logInWithSupabase(identifier.trim(), password);
    persistMe(res.user);
    setTab('home');
    setAuthModal((prev) => ({ ...prev, open: false }));
    pushToast(`Welcome, ${res.user.name}.`);
    return null;
  };

  const handleLogout = () => {
    if (me) {
      const next = appendAudit(db, 'LOGOUT', 'Signed out.', me.role, me.name);
      updateDb(next);
      if (next.log[0]) {
        void syncAuditEntryToSupabase(next.log[0]);
      }
    }
    void logOutWithSupabase();
    persistMe(null);
    setTab('home');
    pushToast('Signed out.');
  };

  const handleRegisterSelf = (
    input: PatientRegistrationInput
  ): RegistrationResult => {
    const { db: nextDb, result } = registerPatientSelf(db, input);
    if (result.ok && result.patient) {
      updateDb(nextDb);
      const createdUser = nextDb.users.find((u) => u.pid === result.patient?.pid);
      if (createdUser) {
        void syncPatientRegistrationToSupabase({
          patient: result.patient,
          user: createdUser,
          audit: nextDb.log[0],
        });
      }
      if (input.password) {
        void signUpWithSupabase({
          email: result.patient.email,
          password: input.password,
          fullName: result.patient.name,
          phone: result.patient.phone,
        });
      }
      pushToast(`Registered ${result.patient.pid} (${result.patient.name}).`);
    } else if (result.errorMessage) {
      pushToast(result.errorMessage, true);
    }
    return result;
  };

  const handleRegisterStaff = (
    input: PatientRegistrationInput
  ): RegistrationResult => {
    const { db: nextDb, result } = registerPatientByStaff(db, me, input);
    updateDb(nextDb);
    if (result.ok && result.patient) {
      const createdUser = nextDb.users.find((u) => u.pid === result.patient?.pid);
      if (createdUser) {
        void syncPatientRegistrationToSupabase({
          patient: result.patient,
          user: createdUser,
          audit: nextDb.log[0],
        });
      }
      pushToast(`Registered ${result.patient.pid}.`);
    } else if (result.errorMessage) {
      if (nextDb.log[0] && nextDb !== db) {
        void syncAuditEntryToSupabase(nextDb.log[0]);
      }
      pushToast(result.errorMessage, true);
    }
    return result;
  };

  const handleQuickEnterPortal = (user: SessionUser, goToBook = false) => {
    persistMe(user);
    setTab(goToBook ? 'book' : 'home');
    setAuthModal((prev) => ({ ...prev, open: false }));
    pushToast(`Signed in as ${user.name}.`);
  };

  const handleBookAppointment = (params: {
    pid: string;
    doc: string;
    date: string;
    slot: string;
    reason: string;
  }): boolean => {
    const res = bookAppointment(db, me, params);
    if (res.error || !res.appointment) {
      pushToast(res.error || 'Could not book appointment.', true);
      return false;
    }
    updateDb(res.db);
    void syncAppointmentToSupabase({
      appointment: res.appointment,
      audit: res.db.log[0],
    }).then(({ conflict }) => {
      if (conflict) {
        pushToast('That slot was just taken. Pick another time.', true);
        void loadHospitalDBFromSupabase().then((remoteDb) => {
          if (remoteDb) setDb(remoteDb);
        });
      }
    });
    pushToast(
      `Booked ${res.appointment.id} for ${params.date} at ${params.slot}.`
    );
    setTab('home');
    return true;
  };

  const handleCancelAppointment = (id: string) => {
    const res = cancelAppointment(db, me, id);
    if (res.error) {
      pushToast(res.error, true);
      return;
    }
    updateDb(res.db);
    const updatedAppt = res.db.appts.find((a) => a.id === id);
    if (updatedAppt) {
      void syncAppointmentToSupabase({
        appointment: updatedAppt,
        audit: res.db.log[0],
      });
    }
    pushToast(`${id} cancelled.`);
  };

  const handleIssuePrescription = (params: {
    aptId: string;
    diagnosis: string;
    meds: Medication[];
    note: string;
  }): boolean => {
    const res = issuePrescription(db, me, params);
    if (res.error || !res.rx) {
      pushToast(res.error || 'Could not issue prescription.', true);
      return false;
    }
    updateDb(res.db);
    void syncPrescriptionToSupabase({
      rx: res.rx,
      appointmentId: params.aptId,
      audit: res.db.log[0],
    });
    pushToast(`Prescription ${res.rx.id} attached to the patient record.`);
    setTab('home');
    return true;
  };

  const handleCreateInvoice = (params: {
    pid: string;
    items: InvoiceItem[];
  }): boolean => {
    const res = createInvoice(db, me, params);
    if (res.error || !res.invoice) {
      pushToast(res.error || 'Could not generate invoice.', true);
      return false;
    }
    updateDb(res.db);
    void syncInvoiceToSupabase({
      invoice: res.invoice,
      audit: res.db.log[0],
    });
    pushToast(`Invoice ${res.invoice.id} created.`);
    return true;
  };

  const handleSettleInvoice = (invoiceId: string, method: string) => {
    const res = settleInvoice(db, me, invoiceId, method);
    if (res.error || !res.invoice) {
      pushToast(res.error || 'Payment failed.', true);
      return;
    }
    updateDb(res.db);
    void syncInvoiceToSupabase({
      invoice: res.invoice,
      audit: res.db.log[0],
    });
    pushToast(`Payment received. Receipt ${res.invoice.rcpt}`);
  };

  const handleToggleUser = (userId: string) => {
    const res = toggleUserStatus(db, me, userId);
    if (res.error) {
      pushToast(res.error, true);
      return;
    }
    updateDb(res.db);
    const updatedUser = res.db.users.find((u) => u.id === userId);
    if (updatedUser) {
      void syncUserStatusToSupabase({
        userId,
        active: updatedUser.active,
        audit: res.db.log[0],
      });
    }
  };

  const handleResetDemo = () => {
    const baseline = appendAudit(
      seedDatabase(),
      'DATABASE_RESET',
      'Baseline restored.',
      me?.role || 'ADMIN',
      me?.name || 'Admin'
    );
    updateDb(baseline);
    void resetHospitalDBInSupabase(baseline);
    pushToast('Baseline data restored.');
  };

  const activeInvoice: Invoice | null = activeInvoiceId
    ? db.inv.find((i) => i.id === activeInvoiceId) ?? null
    : null;

  return (
    <>
      <div
        aria-live="polite"
        className="no-print fixed right-4 top-4 z-[99] grid max-w-sm gap-2"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-lg px-4 py-2.5 text-sm font-medium shadow-lg ${
              t.isError
                ? 'bg-[#b42318] text-white dark:bg-[#ff8d82] dark:text-[#0b0f17]'
                : 'bg-[#101828] text-white dark:bg-[#e8edf6] dark:text-[#0b0f17]'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>

      {me ? (
        <PortalShell
          db={db}
          me={me}
          tab={tab}
          dark={dark}
          onChangeTab={setTab}
          onToggleTheme={() => setDark((d) => !d)}
          onLogout={handleLogout}
          onBookAppointment={handleBookAppointment}
          onCancelAppointment={handleCancelAppointment}
          onIssuePrescription={handleIssuePrescription}
          onRegisterPatientStaff={handleRegisterStaff}
          onCreateInvoice={handleCreateInvoice}
          onToggleUser={handleToggleUser}
          onResetDemo={handleResetDemo}
          onShowInvoice={(inv) => setActiveInvoiceId(inv.id)}
          onShowRx={(rx) => setActiveRx(rx)}
        />
      ) : (
        <LandingPage
          db={db}
          dark={dark}
          onToggleTheme={() => setDark((d) => !d)}
          onOpenPortal={(role, mode = 'login') =>
            setAuthModal({ open: true, role, mode })
          }
          onOpenSos={() => setSosOpen(true)}
          onRegisterSelf={handleRegisterSelf}
          onQuickEnterPortal={handleQuickEnterPortal}
        />
      )}

      <AuthModal
        open={authModal.open}
        initialRole={authModal.role}
        initialMode={authModal.mode}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onLogin={handleLogin}
        onRegisterSelf={handleRegisterSelf}
        onQuickEnterPortal={handleQuickEnterPortal}
      />

      <EmergencyModal open={sosOpen} onClose={() => setSosOpen(false)} />

      <InvoiceModal
        invoice={activeInvoice}
        onClose={() => setActiveInvoiceId(null)}
        onPay={handleSettleInvoice}
      />

      <PrescriptionModal
        rx={activeRx}
        onClose={() => setActiveRx(null)}
      />
    </>
  );
}
