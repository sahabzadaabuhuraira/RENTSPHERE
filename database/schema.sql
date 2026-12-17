-- Arfa / RentSphere Module 3 schema
-- If the shared team schema already defines users, customers, equipment_units,
-- and reservations, keep those definitions and run only the module tables below.
CREATE TABLE IF NOT EXISTS customers (
  id BIGSERIAL PRIMARY KEY, full_name VARCHAR(160) NOT NULL,
  email VARCHAR(255) UNIQUE, phone VARCHAR(40), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS equipment_units (
  id BIGSERIAL PRIMARY KEY, serial_number VARCHAR(100) UNIQUE NOT NULL,
  qr_code_id VARCHAR(150) UNIQUE NOT NULL, daily_rate NUMERIC(12,2) NOT NULL CHECK (daily_rate >= 0),
  current_status VARCHAR(20) NOT NULL DEFAULT 'Available'
    CHECK (current_status IN ('Available','Reserved','Rented','Maintenance','Damaged','Retired'))
);
CREATE TABLE IF NOT EXISTS reservations (
  id BIGSERIAL PRIMARY KEY, customer_id BIGINT NOT NULL REFERENCES customers(id),
  start_date DATE NOT NULL, end_date DATE NOT NULL, status VARCHAR(30) NOT NULL DEFAULT 'Confirmed',
  CHECK (end_date >= start_date)
);
CREATE TABLE IF NOT EXISTS reservation_items (
  id BIGSERIAL PRIMARY KEY, reservation_id BIGINT NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  equipment_unit_id BIGINT NOT NULL REFERENCES equipment_units(id), UNIQUE(reservation_id,equipment_unit_id)
);
CREATE TABLE IF NOT EXISTS handover_checklists (
  id BIGSERIAL PRIMARY KEY, reservation_id BIGINT NOT NULL REFERENCES reservations(id),
  equipment_unit_id BIGINT NOT NULL REFERENCES equipment_units(id), customer_id BIGINT NOT NULL REFERENCES customers(id),
  checked_out_by BIGINT, checklist JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT, checked_out_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS return_checklists (
  id BIGSERIAL PRIMARY KEY, handover_id BIGINT NOT NULL UNIQUE REFERENCES handover_checklists(id),
  equipment_unit_id BIGINT NOT NULL REFERENCES equipment_units(id), checked_in_by BIGINT,
  checklist JSONB NOT NULL DEFAULT '{}'::jsonb, notes TEXT, returned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  has_damage BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE TABLE IF NOT EXISTS condition_photos (
  id BIGSERIAL PRIMARY KEY, handover_id BIGINT REFERENCES handover_checklists(id) ON DELETE CASCADE,
  return_id BIGINT REFERENCES return_checklists(id) ON DELETE CASCADE,
  photo_url TEXT NOT NULL, caption TEXT, captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((handover_id IS NOT NULL) OR (return_id IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS damage_assessments (
  id BIGSERIAL PRIMARY KEY, return_id BIGINT NOT NULL REFERENCES return_checklists(id) ON DELETE CASCADE,
  description TEXT NOT NULL, proposed_amount NUMERIC(12,2) NOT NULL CHECK (proposed_amount >= 0),
  approved_amount NUMERIC(12,2), status VARCHAR(20) NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending','Approved','Rejected')),
  assessed_by BIGINT, approved_by BIGINT, approval_note TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS invoices (
  id BIGSERIAL PRIMARY KEY, reservation_id BIGINT NOT NULL REFERENCES reservations(id),
  customer_id BIGINT NOT NULL REFERENCES customers(id), handover_id BIGINT REFERENCES handover_checklists(id),
  return_id BIGINT REFERENCES return_checklists(id), rental_days INTEGER NOT NULL DEFAULT 1,
  daily_rate NUMERIC(12,2) NOT NULL, rental_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  late_days INTEGER NOT NULL DEFAULT 0, late_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
  damage_fee NUMERIC(12,2) NOT NULL DEFAULT 0, deposit_applied NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0, status VARCHAR(20) NOT NULL DEFAULT 'Unpaid',
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS payments (
  id BIGSERIAL PRIMARY KEY, invoice_id BIGINT REFERENCES invoices(id), customer_id BIGINT NOT NULL REFERENCES customers(id),
  payment_type VARCHAR(20) NOT NULL CHECK (payment_type IN ('Deposit','Rental','LateFee','Damage','Refund')),
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0), method VARCHAR(30) NOT NULL DEFAULT 'Cash',
  reference VARCHAR(150), notes TEXT, received_by BIGINT, paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_handover_unit ON handover_checklists(equipment_unit_id);
CREATE INDEX IF NOT EXISTS idx_return_date ON return_checklists(returned_at);
CREATE INDEX IF NOT EXISTS idx_invoice_customer ON invoices(customer_id);
CREATE INDEX IF NOT EXISTS idx_payment_customer ON payments(customer_id);
