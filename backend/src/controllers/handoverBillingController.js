const pool = require('../config/db');
const svc = require('../services/handoverBillingService');

const userId = (req) => req.user?.id || null;

async function qrLookup(req, res) {
  const unit = await svc.findUnit(req.params.qrCodeId);
  if (!unit) return res.status(404).json({ error: 'QR code not found' });
  res.json(unit);
}

async function handover(req, res) {
  const data = {
    ...req.body,
    checklist: typeof req.body.checklist === 'string' ? JSON.parse(req.body.checklist) : req.body.checklist,
  };
  const result = await svc.createHandover(data, req.files || [], userId(req));
  res.status(201).json(result);
}

async function returnUnit(req, res) {
  const data = {
    ...req.body,
    checklist: typeof req.body.checklist === 'string' ? JSON.parse(req.body.checklist) : req.body.checklist,
  };
  const result = await svc.createReturn(data, req.files || [], userId(req));
  res.status(201).json(result);
}

async function comparison(req, res) {
  const { rows } = await pool.query(
    `SELECT h.checklist AS before_checklist, h.notes AS before_notes,
            r.checklist AS after_checklist, r.notes AS after_notes,
            (SELECT json_agg(photo_url) FROM condition_photos WHERE handover_id = h.id) AS before_photos,
            (SELECT json_agg(photo_url) FROM condition_photos WHERE return_id = r.id) AS after_photos
     FROM return_checklists r
     JOIN handover_checklists h ON h.id = r.handover_id
     WHERE r.id = $1`,
    [req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Return not found' });
  res.json(rows[0]);
}

async function damageAssessment(req, res) {
  const b = req.body;
  const { rows } = await pool.query(
    `INSERT INTO damage_assessments(return_id, description, proposed_amount, assessed_by)
     VALUES($1, $2, $3, $4) RETURNING *`,
    [req.params.returnId, b.description, b.proposedAmount, userId(req)]
  );
  res.status(201).json(rows[0]);
}

async function approve(req, res) {
  res.json(await svc.approveDamage(req.params.id, req.body, userId(req)));
}

async function payment(req, res) {
  res.status(201).json(await svc.recordPayment({ ...req.body, receivedBy: userId(req) }));
}

async function ledger(req, res) {
  const { rows } = await pool.query(
    `SELECT c.id, c.full_name, c.email,
            COALESCE((
              SELECT json_agg(
                json_build_object(
                  'invoiceId', i.id,
                  'reservationId', i.reservation_id,
                  'total', i.total_amount,
                  'status', i.status,
                  'issuedAt', i.issued_at
                ) ORDER BY i.issued_at DESC
              ) FROM invoices i WHERE i.customer_id = c.id
            ), '[]') AS invoices,
            COALESCE((
              SELECT SUM(CASE WHEN p.payment_type = 'Refund' THEN -p.amount ELSE p.amount END)
              FROM payments p WHERE p.customer_id = c.id
            ), 0) AS net_paid,
            COALESCE((SELECT SUM(i.total_amount) FROM invoices i WHERE i.customer_id = c.id), 0) AS invoiced
     FROM customers c WHERE c.id = $1`,
    [req.params.customerId]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Customer not found' });
  const x = rows[0];
  res.json({ ...x, outstanding_balance: Number(x.invoiced) - Number(x.net_paid) });
}

async function invoice(req, res) {
  const { rows } = await pool.query(
    `SELECT i.*, c.full_name, c.email, c.phone
     FROM invoices i JOIN customers c ON c.id = i.customer_id
     WHERE i.id = $1`,
    [req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Invoice not found' });
  res.json(rows[0]);
}

module.exports = {
  qrLookup,
  handover,
  returnUnit,
  comparison,
  damageAssessment,
  approve,
  payment,
  ledger,
  invoice,
};
