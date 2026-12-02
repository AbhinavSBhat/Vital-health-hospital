import { useEffect, useState } from 'react';
import { PhoneCall, Printer, X, CheckCircle2, Clock } from 'lucide-react';
import { Invoice, Prescription } from '../types/hospital';
import { formatInr } from '../lib/hospitalStore';

export function EmergencyModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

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
        aria-labelledby="sos-title"
        className="w-full max-w-md rounded-xl border border-[#dde3ec] bg-white p-6 shadow-xl dark:border-[#26304a] dark:bg-[#121826]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#fde4e1] text-[#b42318] dark:bg-[#3a1512] dark:text-[#ff8d82]">
              <PhoneCall className="h-5 w-5" />
            </div>
            <div>
              <h3
                id="sos-title"
                className="text-xl font-semibold text-[#101828] dark:text-[#e8edf6]"
              >
                Emergency line
              </h3>
              <p className="text-xs text-[#5b6678] dark:text-[#98a3b8]">
                Ambulance and trauma triage, open around the clock
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close emergency dialog"
            className="rounded-lg border border-[#dde3ec] p-1.5 text-[#5b6678] hover:text-[#101828] dark:border-[#26304a] dark:text-[#98a3b8] dark:hover:text-[#e8edf6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-[#dde3ec] bg-[#f6f8fb] p-4 dark:border-[#26304a] dark:bg-[#182033]">
          <div className="text-xs text-[#5b6678] dark:text-[#98a3b8]">
            Call toll-free
          </div>
          <a
            href="tel:1800900"
            className="font-display font-mono-tabular mt-1 inline-block text-3xl font-semibold text-[#b42318] hover:underline dark:text-[#ff8d82]"
          >
            1-800-900
          </a>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[#5b6678] dark:text-[#98a3b8]">
          <strong className="font-semibold text-[#101828] dark:text-[#e8edf6]">
            Emergency entrance:
          </strong>{' '}
          Gate 2, 100 Feet Road, HAL 2nd Stage, Bengaluru. Cardiac cath-lab and
          neuro-trauma teams are on standby.
        </p>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#2556e0] px-4 py-2 text-sm font-medium text-white hover:bg-[#1e46bd] dark:bg-[#6b93ff] dark:text-[#0b0f17]"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}

export function InvoiceModal({
  invoice,
  onClose,
  onPay,
}: {
  invoice: Invoice | null;
  onClose: () => void;
  onPay: (invoiceId: string, method: string) => void;
}) {
  const [method, setMethod] = useState('UPI');

  if (!invoice) return null;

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
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#dde3ec] bg-white p-6 shadow-xl dark:border-[#26304a] dark:bg-[#121826]"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-semibold text-[#101828] dark:text-[#e8edf6]">
              Invoice {invoice.id}
            </h3>
            <p className="mt-0.5 text-xs text-[#5b6678] dark:text-[#98a3b8]">
              {invoice.pn} · {invoice.pid} · {invoice.date}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
              invoice.paid
                ? 'text-[#0a7a45] dark:text-[#5fdb9b]'
                : 'text-[#9a5b00] dark:text-[#f5bd5c]'
            }`}
          >
            {invoice.paid ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Clock className="h-4 w-4" />
            )}
            {invoice.paid ? 'Paid' : 'Unpaid'}
          </span>
        </div>

        <div className="mt-4 overflow-x-auto rounded-lg border border-[#dde3ec] dark:border-[#26304a]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#dde3ec] bg-[#f6f8fb] text-xs text-[#5b6678] dark:border-[#26304a] dark:bg-[#182033] dark:text-[#98a3b8]">
              <tr>
                <th className="px-4 py-2.5 font-medium">Item</th>
                <th className="px-4 py-2.5 font-medium">Type</th>
                <th className="px-4 py-2.5 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dde3ec] dark:divide-[#26304a]">
              {invoice.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="px-4 py-2.5 text-[#101828] dark:text-[#e8edf6]">
                    {item.d}
                  </td>
                  <td className="px-4 py-2.5 text-[#5b6678] dark:text-[#98a3b8]">
                    {item.c}
                  </td>
                  <td className="font-mono-tabular px-4 py-2.5 text-right font-medium text-[#101828] dark:text-[#e8edf6]">
                    {formatInr(item.a)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center justify-between text-base font-semibold text-[#101828] dark:text-[#e8edf6]">
          <span>Total</span>
          <span className="font-mono-tabular">{formatInr(invoice.total)}</span>
        </div>

        {invoice.paid ? (
          <div className="mt-4 rounded-lg bg-[#dff5e9] px-3.5 py-2.5 text-xs font-medium text-[#0a7a45] dark:bg-[#0f2e20] dark:text-[#5fdb9b]">
            Receipt {invoice.rcpt} · {invoice.method} · {invoice.paidAt}
          </div>
        ) : (
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              aria-label="Payment method"
              className="flex-1 rounded-lg border border-[#dde3ec] bg-[#f6f8fb] px-3 py-2 text-sm text-[#101828] dark:border-[#26304a] dark:bg-[#182033] dark:text-[#e8edf6]"
            >
              <option>UPI</option>
              <option>Credit / debit card</option>
              <option>Cash at counter</option>
              <option>Health insurance</option>
            </select>
            <button
              type="button"
              onClick={() => onPay(invoice.id, method)}
              className="rounded-lg bg-[#2556e0] px-4 py-2 text-sm font-medium text-white hover:bg-[#1e46bd] whitespace-nowrap shrink-0 dark:bg-[#6b93ff] dark:text-[#0b0f17]"
            >
              Confirm payment
            </button>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#dde3ec] px-4 py-2 text-sm font-medium text-[#101828] hover:bg-[#f6f8fb] dark:border-[#26304a] dark:text-[#e8edf6] dark:hover:bg-[#182033]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function PrescriptionModal({
  rx,
  onClose,
}: {
  rx: Prescription | null;
  onClose: () => void;
}) {
  if (!rx) return null;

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
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#dde3ec] bg-white p-6 shadow-xl dark:border-[#26304a] dark:bg-[#121826]"
      >
        <div>
          <h3 className="text-xl font-semibold text-[#101828] dark:text-[#e8edf6]">
            {rx.dn}
          </h3>
          <p className="mt-0.5 font-mono-tabular text-xs text-[#5b6678] dark:text-[#98a3b8]">
            Prescription {rx.id} · {rx.date}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 border-y border-[#dde3ec] py-3 text-sm sm:grid-cols-2 dark:border-[#26304a]">
          <div>
            <span className="block text-xs text-[#5b6678] dark:text-[#98a3b8]">
              Patient
            </span>
            <span className="font-semibold text-[#101828] dark:text-[#e8edf6]">
              {rx.pn}
            </span>{' '}
            <span className="font-mono-tabular text-xs text-[#5b6678] dark:text-[#98a3b8]">
              ({rx.pid})
            </span>
          </div>
          <div>
            <span className="block text-xs text-[#5b6678] dark:text-[#98a3b8]">
              Diagnosis
            </span>
            <span className="font-semibold text-[#101828] dark:text-[#e8edf6]">
              {rx.dx}
            </span>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-lg border border-[#dde3ec] dark:border-[#26304a]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#dde3ec] bg-[#f6f8fb] text-xs text-[#5b6678] dark:border-[#26304a] dark:bg-[#182033] dark:text-[#98a3b8]">
              <tr>
                <th className="px-3.5 py-2 font-medium">Medicine</th>
                <th className="px-3.5 py-2 font-medium">Dose</th>
                <th className="px-3.5 py-2 font-medium">Frequency</th>
                <th className="px-3.5 py-2 font-medium">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dde3ec] dark:divide-[#26304a]">
              {rx.meds.map((m, idx) => (
                <tr key={idx}>
                  <td className="px-3.5 py-2.5 font-semibold text-[#101828] dark:text-[#e8edf6]">
                    {m.n}
                  </td>
                  <td className="px-3.5 py-2.5 text-[#5b6678] dark:text-[#98a3b8]">
                    {m.d}
                  </td>
                  <td className="px-3.5 py-2.5 text-[#5b6678] dark:text-[#98a3b8]">
                    {m.f}
                  </td>
                  <td className="px-3.5 py-2.5 text-[#5b6678] dark:text-[#98a3b8]">
                    {m.t}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 rounded-lg border border-[#dde3ec] bg-[#f6f8fb] p-3.5 text-xs text-[#101828] dark:border-[#26304a] dark:bg-[#182033] dark:text-[#e8edf6]">
          {rx.note}
        </p>

        <div className="no-print mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#dde3ec] px-4 py-2 text-sm font-medium text-[#101828] hover:bg-[#f6f8fb] dark:border-[#26304a] dark:text-[#e8edf6] dark:hover:bg-[#182033]"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#2556e0] px-4 py-2 text-sm font-medium text-white hover:bg-[#1e46bd] dark:bg-[#6b93ff] dark:text-[#0b0f17]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
