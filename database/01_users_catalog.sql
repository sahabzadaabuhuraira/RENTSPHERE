CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  phone VARCHAR(30),
  role VARCHAR(25) NOT NULL CHECK (
    role IN ('customer', 'rental_staff', 'technician', 'manager', 'admin')
  ),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS equipment_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS equipment_items (
  id SERIAL PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES equipment_categories(id) ON DELETE RESTRICT,
  name VARCHAR(150) NOT NULL,
  brand VARCHAR(100),
  model VARCHAR(100),
  specifications TEXT,
  base_daily_rate NUMERIC(10, 2) NOT NULL CHECK (base_daily_rate >= 0),
  security_deposit_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (security_deposit_amount >= 0),
  demand_multiplier NUMERIC(5, 2) NOT NULL DEFAULT 1.00 CHECK (demand_multiplier > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS equipment_photos (
  id SERIAL PRIMARY KEY,
  equipment_id INTEGER NOT NULL REFERENCES equipment_items(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  caption VARCHAR(200),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS equipment_units (
  id SERIAL PRIMARY KEY,
  equipment_id INTEGER NOT NULL REFERENCES equipment_items(id) ON DELETE CASCADE,
  serial_number VARCHAR(100) NOT NULL UNIQUE,
  qr_code_value VARCHAR(150) NOT NULL UNIQUE,
  status VARCHAR(25) NOT NULL DEFAULT 'available' CHECK (
    status IN ('available', 'reserved', 'rented', 'maintenance', 'damaged', 'retired')
  ),
  condition_notes TEXT,
  total_usage_hours NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (total_usage_hours >= 0),
  purchase_date DATE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_equipment_items_category ON equipment_items(category_id);
CREATE INDEX IF NOT EXISTS idx_equipment_units_equipment ON equipment_units(equipment_id);
CREATE INDEX IF NOT EXISTS idx_equipment_units_status ON equipment_units(status);
