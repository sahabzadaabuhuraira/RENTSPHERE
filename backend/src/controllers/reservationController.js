const svc = require('../services/reservationService');

async function index(req, res) {
  const staff = svc.isStaffUser(req.user);
  const customerId = staff
    ? req.query.customerId
    : await svc.resolveCustomerId(req.user);

  const rows = await svc.listReservations({
    status: req.query.status,
    customerId,
  });
  res.json(rows);
}

async function show(req, res) {
  const row = await svc.getReservationById(req.params.id);
  if (!row) return res.status(404).json({ message: 'Reservation not found' });

  if (!svc.isStaffUser(req.user)) {
    const myCustomerId = await svc.resolveCustomerId(req.user);
    if (String(row.customer_id) !== String(myCustomerId)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
  }

  res.json(row);
}

async function store(req, res) {
  const created = await svc.createReservation(req.body, req.user);
  res.status(201).json(created);
}

async function updateStatus(req, res) {
  const { status } = req.body;
  if (!status) return res.status(400).json({ message: 'status is required' });
  const updated = await svc.updateReservationStatus(req.params.id, status, req.user);
  res.json(updated);
}

async function availability(req, res) {
  const rows = await svc.getUnitAvailability(req.params.unitId);
  res.json(rows);
}

async function extend(req, res) {
  const { end_date } = req.body;
  if (!end_date) return res.status(400).json({ message: 'end_date is required' });
  const updated = await svc.extendReservation(req.params.id, end_date, req.user);
  res.json(updated);
}

async function quotation(req, res) {
  const doc = await svc.getDocument(req.params.id, 'quotation');
  if (!doc) return res.status(404).json({ message: 'Reservation not found' });
  res.json(doc);
}

async function contract(req, res) {
  const doc = await svc.getDocument(req.params.id, 'contract');
  if (!doc) return res.status(404).json({ message: 'Reservation not found' });
  res.json(doc);
}


module.exports = { index, show, store, updateStatus, availability, extend, quotation, contract };
