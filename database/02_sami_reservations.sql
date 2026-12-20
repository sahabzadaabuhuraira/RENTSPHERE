CREATE TABLE IF NOT EXISTS public.reservations (
    id SERIAL PRIMARY KEY,
    customer_id integer NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    start_date date NOT NULL,
    end_date date NOT NULL,
    status varchar(30) NOT NULL DEFAULT 'Pending'
        CHECK (status IN ('Pending', 'Confirmed', 'Active', 'Completed', 'Cancelled')),
    total_estimated numeric(12,2) NOT NULL DEFAULT 0 CHECK (total_estimated >= 0),
    deposit_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT reservations_date_range_check CHECK (end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS public.reservation_items (
    id SERIAL PRIMARY KEY,
    reservation_id integer NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
    equipment_id integer NOT NULL REFERENCES public.equipment_items(id) ON DELETE RESTRICT,
    equipment_unit_id integer REFERENCES public.equipment_units(id) ON DELETE SET NULL,
    daily_rate numeric(12,2) NOT NULL DEFAULT 0 CHECK (daily_rate >= 0),
    subtotal numeric(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_reservations_customer ON public.reservations(customer_id);
CREATE INDEX IF NOT EXISTS idx_reservations_dates ON public.reservations(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_reservation_items_unit ON public.reservation_items(equipment_unit_id);
