-- =====================================================================
-- RentSphere - Clean Updated PostgreSQL Schema (Production / Deployment)
-- =====================================================================

-- 1. USERS (Authentication & Role-Based Access Control)
-- Customer self-registration defaults to 'customer'.
-- Staff/technician/manager/admin accounts are provisioned by admin/SQL.
CREATE TABLE IF NOT EXISTS public.users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  phone VARCHAR(40),
  role VARCHAR(30) NOT NULL DEFAULT 'customer'
    CHECK (role IN ('customer', 'staff', 'operator', 'technician', 'manager', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CUSTOMERS (Billing / Booking Profiles)
CREATE TABLE IF NOT EXISTS public.customers (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  phone VARCHAR(40),
  address TEXT,
  id_document_number VARCHAR(80),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. CATEGORIES (Equipment Classification)
CREATE TABLE IF NOT EXISTS public.categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. EQUIPMENT_ITEMS (Catalog Master Records)
CREATE TABLE IF NOT EXISTS public.equipment_items (
  id SERIAL PRIMARY KEY,
  category_id INTEGER REFERENCES public.categories(id) ON DELETE SET NULL,
  name VARCHAR(160) NOT NULL,
  brand VARCHAR(100),
  model VARCHAR(100),
  specifications TEXT,
  base_daily_rate NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (base_daily_rate >= 0),
  security_deposit_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (security_deposit_amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. EQUIPMENT_PHOTOS (Catalog Gallery Images)
CREATE TABLE IF NOT EXISTS public.equipment_photos (
  id SERIAL PRIMARY KEY,
  equipment_id INTEGER NOT NULL REFERENCES public.equipment_items(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  caption VARCHAR(200),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. EQUIPMENT_UNITS (Individual Serial-Numbered Physical Units + QR)
CREATE TABLE IF NOT EXISTS public.equipment_units (
  id SERIAL PRIMARY KEY,
  equipment_id INTEGER NOT NULL REFERENCES public.equipment_items(id) ON DELETE CASCADE,
  serial_number VARCHAR(100) UNIQUE NOT NULL,
  qr_code_value VARCHAR(160) UNIQUE NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'reserved', 'rented', 'maintenance', 'damaged', 'retired')),
  condition_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. RESERVATIONS (Samiullah's Module: Bookings, Extensions, Refunds, Contracts)
CREATE TABLE IF NOT EXISTS public.reservations (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Confirmed', 'Active', 'Completed', 'Cancelled')),
  total_estimated NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_estimated >= 0),
  deposit_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  refund_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (refund_amount >= 0),
  refund_reason TEXT,
  contract_number VARCHAR(60),
  extended_count INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT reservations_check CHECK (end_date >= start_date)
);

-- 8. RESERVATION_ITEMS (Multi-item & Quantity Support; nullable unit until assigned)
CREATE TABLE IF NOT EXISTS public.reservation_items (
  id SERIAL PRIMARY KEY,
  reservation_id INTEGER NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
  equipment_id INTEGER NOT NULL REFERENCES public.equipment_items(id) ON DELETE RESTRICT,
  equipment_unit_id INTEGER REFERENCES public.equipment_units(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  daily_rate NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (daily_rate >= 0),
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. RENTAL_OPERATIONS / HANDOVERS (Arfa's Module: QR Check-out, Return, Damage)
CREATE TABLE IF NOT EXISTS public.rental_handovers (
  id SERIAL PRIMARY KEY,
  reservation_id INTEGER NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
  equipment_unit_id INTEGER REFERENCES public.equipment_units(id) ON DELETE SET NULL,
  handover_type VARCHAR(20) NOT NULL CHECK (handover_type IN ('checkout', 'return')),
  condition_status VARCHAR(40),
  damage_notes TEXT,
  damage_fee NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (damage_fee >= 0),
  late_fee NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (late_fee >= 0),
  handled_by VARCHAR(120),
  handled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. PAYMENTS / INVOICES (Arfa's Module: Billing & Deposit Settlement)
CREATE TABLE IF NOT EXISTS public.payments (
  id SERIAL PRIMARY KEY,
  reservation_id INTEGER NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  payment_type VARCHAR(30) NOT NULL DEFAULT 'rental'
    CHECK (payment_type IN ('deposit', 'rental', 'damage_fee', 'late_fee', 'refund')),
  payment_method VARCHAR(40) DEFAULT 'cash',
  status VARCHAR(30) NOT NULL DEFAULT 'paid'
    CHECK (status IN ('pending', 'paid', 'refunded', 'failed')),
  reference_number VARCHAR(100),
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. MAINTENANCE_SCHEDULES (Arshmaan's Module: Preventive Maintenance)
CREATE TABLE IF NOT EXISTS public.maintenance_schedules (
  id SERIAL PRIMARY KEY,
  equipment_id VARCHAR(60),
  equipment_name VARCHAR(160) NOT NULL,
  maintenance_type VARCHAR(80) NOT NULL DEFAULT 'Preventive',
  scheduled_date DATE,
  next_due_date DATE,
  frequency_days INTEGER DEFAULT 30,
  status VARCHAR(30) NOT NULL DEFAULT 'Scheduled'
    CHECK (status IN ('Scheduled', 'In Progress', 'Completed', 'Overdue')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. WORK_ORDERS (Arshmaan's Module: Corrective Repairs & Analytics Feed)
-- Uses equipment_id + equipment_name + repair_cost (matches WorkOrders.jsx & analyticsRoutes.js)
CREATE TABLE IF NOT EXISTS public.work_orders (
  id SERIAL PRIMARY KEY,
  equipment_id VARCHAR(60) NOT NULL,
  equipment_name VARCHAR(160) NOT NULL,
  issue_title VARCHAR(200) NOT NULL,
  description TEXT,
  priority VARCHAR(20) NOT NULL DEFAULT 'Medium'
    CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  status VARCHAR(30) NOT NULL DEFAULT 'Open'
    CHECK (status IN ('Open', 'In Progress', 'Completed')),
  assigned_technician VARCHAR(120),
  repair_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (repair_cost >= 0),
  reported_date DATE DEFAULT CURRENT_DATE,
  completed_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. PRICING_RULES (Arshmaan's Module: Seasonal / Dynamic / Discount Pricing)
CREATE TABLE IF NOT EXISTS public.pricing_rules (
  id SERIAL PRIMARY KEY,
  equipment_id VARCHAR(60),
  rule_name VARCHAR(120) NOT NULL,
  rule_type VARCHAR(40) NOT NULL DEFAULT 'seasonal'
    CHECK (rule_type IN ('seasonal', 'weekend', 'long_term', 'discount', 'surcharge')),
  multiplier NUMERIC(6,2) NOT NULL DEFAULT 1.00,
  discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
  start_date DATE,
  end_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. AUDIT_LOGS (Verified exact columns matching your DB & AuditLogs.jsx)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id SERIAL PRIMARY KEY,
  user_name VARCHAR(120),
  action VARCHAR(80) NOT NULL,
  target VARCHAR(80),
  target_id INTEGER,
  old_status VARCHAR(40),
  new_status VARCHAR(40),
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =====================================================================
-- Helpful Indexes for Availability, Analytics & Join Performance
-- =====================================================================
CREATE INDEX IF NOT EXISTS idx_equipment_units_equipment_id
  ON public.equipment_units(equipment_id);

CREATE INDEX IF NOT EXISTS idx_equipment_units_status
  ON public.equipment_units(status);

CREATE INDEX IF NOT EXISTS idx_reservations_customer_id
  ON public.reservations(customer_id);

CREATE INDEX IF NOT EXISTS idx_reservations_dates_status
  ON public.reservations(start_date, end_date, status);

CREATE INDEX IF NOT EXISTS idx_reservation_items_reservation_id
  ON public.reservation_items(reservation_id);

CREATE INDEX IF NOT EXISTS idx_reservation_items_unit_id
  ON public.reservation_items(equipment_unit_id);

CREATE INDEX IF NOT EXISTS idx_work_orders_equipment_id
  ON public.work_orders(equipment_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
  ON public.audit_logs(created_at DESC);
