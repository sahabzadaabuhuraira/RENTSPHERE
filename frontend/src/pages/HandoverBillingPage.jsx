import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import api, { ASSET_BASE_URL } from '../api/client';

const errorMessage = (error) =>
  error.response?.data?.error || error.response?.data?.message || error.message || 'Request failed.';
const parseId = (value) => String(value ?? '').trim();

export default function HandoverBillingPage() {
  const [qr, setQr] = useState('');
  const [unit, setUnit] = useState(null);
  const [customerId, setCustomerId] = useState('');
  const [reservationId, setReservationId] = useState('');
  const [handoverId, setHandoverId] = useState('');
  const [ledger, setLedger] = useState(null);
  const [invoiceId, setInvoiceId] = useState('');
  const [invoice, setInvoice] = useState(null);
  const [payment, setPayment] = useState({ amount: '', paymentType: 'Rental', method: 'Cash', reference: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('Ready. Scan or enter an equipment QR code.');
  const [messageType, setMessageType] = useState('info');
  const [scannerOpen, setScannerOpen] = useState(false);
  const scannerRef = useRef(null);
  const lookupQrRef = useRef(null);

  const notify = (text, type = 'info') => {
    setMessage(text);
    setMessageType(type);
  };

  useEffect(() => {
    let mounted = true;
    fetch(`${ASSET_BASE_URL}/health`)
      .then((r) => {
        if (!mounted) return;
        if (r.ok) {
          setMessage('Connected to RentSphere API.');
          setMessageType('success');
        }
      })
      .catch(() => {
        if (!mounted) return;
        setMessage('API is not reachable on port 5000.');
        setMessageType('error');
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!scannerOpen) return undefined;
    let scanner;
    let cancelled = false;

    (async () => {
      try {
        scanner = new Html5Qrcode('qr-reader');
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 230, height: 230 } },
          async (decoded) => {
            if (cancelled) return;
            setQr(decoded);
            setScannerOpen(false);
            try {
              await scanner.stop();
            } catch {
              // ignore stop error
            }
            scannerRef.current = null;
            await lookupQrRef.current?.(decoded);
          },
          () => {}
        );
      } catch (error) {
        if (!cancelled) notify(`Camera could not start: ${error.message || 'Check permission.'}`, 'error');
      }
    })();

    return () => {
      cancelled = true;
      if (scannerRef.current) {
        scannerRef.current
          .stop()
          .catch(() => {})
          .finally(() => scannerRef.current?.clear().catch(() => {}));
        scannerRef.current = null;
      }
    };
  }, [scannerOpen]);

  async function lookupQr(value = qr) {
    const code = parseId(value);
    if (!code) return notify('Enter or scan a QR code ID first.', 'error');
    setBusy(true);
    try {
      const { data } = await api.get(`/operations/qr/${encodeURIComponent(code)}`);
      setUnit(data);
      setCustomerId(data.customer_id ? String(data.customer_id) : '');
      setReservationId(data.reservation_id ? String(data.reservation_id) : '');
      notify('Equipment found.', 'success');
    } catch (error) {
      setUnit(null);
      notify(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    lookupQrRef.current = lookupQr;
  });

  async function submitRecord(kind) {
    if (kind === 'handover') {
      if (!unit) return notify('Find an equipment unit before completing handover.', 'error');
      if (!parseId(customerId) || !parseId(reservationId)) {
        return notify('Customer ID and Reservation ID are required.', 'error');
      }
      if (!['available', 'reserved'].includes(String(unit.current_status).toLowerCase())) {
        return notify(`Unit cannot be checked out. Status: ${unit.current_status}.`, 'error');
      }
    } else if (!parseId(handoverId)) {
      return notify('Enter the handover record ID before completing a return.', 'error');
    }

    setBusy(true);
    const form = new FormData();
    if (kind === 'handover') {
      form.append('qrCodeId', qr.trim());
      form.append('customerId', customerId.trim());
      form.append('reservationId', reservationId.trim());
      form.append('checklist', JSON.stringify({ powerOn: true, accessoriesComplete: true, visibleDamage: false }));
      form.append('notes', 'Checked at handover');
    } else {
      form.append('handoverId', handoverId.trim());
      form.append('checklist', JSON.stringify({ powerOn: true, accessoriesComplete: true, visibleDamage: false }));
      form.append('hasDamage', 'false');
      form.append('depositApplied', '0');
      form.append('notes', 'Checked at return');
    }

    try {
      const { data } = await api.post(kind === 'handover' ? '/operations/handover' : '/operations/returns', form);
      if (kind === 'handover') {
        setHandoverId(String(data.id));
        notify(`Handover completed. ID: ${data.id}`, 'success');
      } else {
        setInvoice(data.invoice || null);
        setInvoiceId(data.invoice?.id ? String(data.invoice.id) : '');
        notify(`Return completed. Invoice #${data.invoice?.id ?? 'created'}.`, 'success');
        setUnit(null);
      }
    } catch (error) {
      notify(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function loadLedger() {
    if (!parseId(customerId)) return notify('Enter a customer ID.', 'error');
    setBusy(true);
    try {
      const { data } = await api.get(`/operations/customers/${encodeURIComponent(customerId.trim())}/ledger`);
      setLedger(data);
      notify('Ledger loaded.', 'success');
    } catch (error) {
      setLedger(null);
      notify(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function loadInvoice() {
    if (!parseId(invoiceId)) return notify('Enter an invoice ID.', 'error');
    setBusy(true);
    try {
      const { data } = await api.get(`/operations/invoices/${encodeURIComponent(invoiceId.trim())}`);
      setInvoice(data);
      notify('Invoice loaded.', 'success');
    } catch (error) {
      setInvoice(null);
      notify(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function recordPayment() {
    if (!parseId(customerId) || !parseId(invoiceId) || !(Number(payment.amount) > 0)) {
      return notify('Customer ID, Invoice ID, and amount > 0 are required.', 'error');
    }
    setBusy(true);
    try {
      await api.post('/operations/payments', {
        customerId: Number(customerId),
        invoiceId: Number(invoiceId),
        paymentType: payment.paymentType,
        amount: Number(payment.amount),
        method: payment.method,
        reference: payment.reference,
      });
      setPayment({ amount: '', paymentType: 'Rental', method: 'Cash', reference: '' });
      notify('Payment recorded.', 'success');
      if (ledger) await loadLedger();
    } catch (error) {
      notify(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="w-full px-6 lg:px-10 py-8 space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-black">Handover, Returns &amp; Billing</h1>
          <p className="text-sm text-slate-600">QR lookup, check-out/check-in, invoices, and payments.</p>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-teal-50 text-[#0d9488] border border-teal-200">
          Operations
        </span>
      </header>

      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-bold text-black">1. QR Equipment Lookup</h2>
        <div className="flex flex-wrap gap-2">
          <input
            value={qr}
            onChange={(e) => setQr(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && lookupQr()}
            placeholder="Enter equipment QR code value"
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm text-black"
          />
          <button disabled={busy} onClick={() => lookupQr()} className="px-4 py-2 rounded-lg bg-[#0d9488] text-white text-sm font-semibold">
            Find equipment
          </button>
          <button disabled={busy || scannerOpen} onClick={() => setScannerOpen(true)} className="px-4 py-2 rounded-lg bg-[#545454] text-white text-sm font-semibold">
            Scan with camera
          </button>
        </div>
        {scannerOpen && (
          <div className="space-y-2">
            <div id="qr-reader" />
            <button onClick={() => setScannerOpen(false)} className="px-3 py-1.5 rounded-lg border text-sm">
              Close scanner
            </button>
          </div>
        )}
        {unit && (
          <div className="flex flex-wrap gap-4 text-sm text-black pt-2">
            <b>{unit.serial_number}</b>
            <span>Rate: PKR {Number(unit.daily_rate).toLocaleString()}</span>
            <span>Status: {unit.current_status}</span>
            <span>Reservation: {unit.reservation_id || 'Not linked'}</span>
            <span>Customer: {unit.customer_id || 'Not linked'}</span>
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-bold text-black">2. Check-out / Handover</h2>
          <label className="block text-sm text-black">
            Customer ID
            <input value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </label>
          <label className="block text-sm text-black">
            Reservation ID
            <input value={reservationId} onChange={(e) => setReservationId(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </label>
          <button disabled={busy} onClick={() => submitRecord('handover')} className="px-4 py-2 rounded-lg bg-[#0d9488] text-white text-sm font-semibold">
            {busy ? 'Please wait…' : 'Complete handover'}
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-bold text-black">3. Check-in / Return</h2>
          <label className="block text-sm text-black">
            Handover record ID
            <input value={handoverId} onChange={(e) => setHandoverId(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </label>
          <button disabled={busy} onClick={() => submitRecord('return')} className="px-4 py-2 rounded-lg bg-[#545454] text-white text-sm font-semibold">
            {busy ? 'Please wait…' : 'Complete return invoice'}
          </button>
        </div>
      </section>

      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-bold text-black">4. Customer Ledger</h2>
        <div className="flex gap-2">
          <input value={customerId} onChange={(e) => setCustomerId(e.target.value)} placeholder="Customer ID" className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          <button disabled={busy} onClick={loadLedger} className="px-4 py-2 rounded-lg bg-[#545454] text-white text-sm font-semibold">
            Load ledger
          </button>
        </div>
        {ledger && (
          <div className="text-sm text-black space-y-2">
            <p>
              <b>{ledger.full_name}</b> — Invoiced: {ledger.invoiced} · Paid: {ledger.net_paid} · <b>Balance: {ledger.outstanding_balance}</b>
            </p>
            <pre className="p-3 rounded-lg bg-slate-50 overflow-x-auto text-xs">{JSON.stringify(ledger.invoices, null, 2)}</pre>
          </div>
        )}
      </section>

      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-bold text-black">5. Invoice &amp; Payment</h2>
        <div className="flex gap-2">
          <input value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)} placeholder="Invoice ID" className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          <button disabled={busy} onClick={loadInvoice} className="px-4 py-2 rounded-lg bg-[#545454] text-white text-sm font-semibold">
            Load invoice
          </button>
        </div>
        {invoice && <pre className="p-3 rounded-lg bg-slate-50 overflow-x-auto text-xs">{JSON.stringify(invoice, null, 2)}</pre>}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input type="number" min="0.01" step="0.01" value={payment.amount} onChange={(e) => setPayment((p) => ({ ...p, amount: e.target.value }))} placeholder="Amount" className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          <select value={payment.paymentType} onChange={(e) => setPayment((p) => ({ ...p, paymentType: e.target.value }))} className="px-3 py-2 rounded-lg border border-slate-300 text-sm">
            <option>Deposit</option>
            <option>Rental</option>
            <option>LateFee</option>
            <option>Damage</option>
            <option>Refund</option>
          </select>
          <select value={payment.method} onChange={(e) => setPayment((p) => ({ ...p, method: e.target.value }))} className="px-3 py-2 rounded-lg border border-slate-300 text-sm">
            <option>Cash</option>
            <option>Card</option>
            <option>Bank Transfer</option>
            <option>Online</option>
          </select>
          <input value={payment.reference} onChange={(e) => setPayment((p) => ({ ...p, reference: e.target.value }))} placeholder="Reference" className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
        </div>
        <button disabled={busy} onClick={recordPayment} className="px-4 py-2 rounded-lg bg-[#0d9488] text-white text-sm font-semibold">
          Record payment
        </button>
      </section>

      <section className={`rounded-xl border p-4 text-sm ${messageType === 'error' ? 'bg-red-50 border-red-200 text-red-800' : 'bg-teal-50 border-teal-200 text-[#0d9488]'}`}>
        <p role="status" aria-live="polite">{message}</p>
      </section>
    </main>
  );
}
