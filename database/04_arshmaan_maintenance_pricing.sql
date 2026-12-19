CREATE TABLE IF NOT EXISTS public.audit_logs (
    id SERIAL PRIMARY KEY,
    user_name varchar(150),
    action varchar(50) NOT NULL,
    target varchar(150) NOT NULL,
    target_id integer,
    old_status varchar(50),
    new_status varchar(50),
    details text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.equipment_availability (
    id SERIAL PRIMARY KEY,
    equipment_id varchar(100) UNIQUE NOT NULL,
    equipment_name varchar(150) NOT NULL,
    availability_status varchar(30) DEFAULT 'Available',
    maintenance_reason text,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.maintenance_schedules (
    id SERIAL PRIMARY KEY,
    equipment_id varchar(100) NOT NULL,
    equipment_name varchar(150) NOT NULL,
    maintenance_type varchar(50) DEFAULT 'Preventive',
    description text,
    scheduled_date date NOT NULL,
    next_due_date date,
    status varchar(30) DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Completed')),
    assigned_technician varchar(150),
    estimated_cost numeric(10,2) DEFAULT 0 CHECK (estimated_cost >= 0),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.work_orders (
    id SERIAL PRIMARY KEY,
    equipment_id varchar(100) NOT NULL,
    equipment_name varchar(150) NOT NULL,
    issue_title varchar(200) NOT NULL,
    description text,
    priority varchar(30) DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
    status varchar(30) DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Completed')),
    assigned_technician varchar(150),
    repair_cost numeric(10,2) DEFAULT 0 CHECK (repair_cost >= 0),
    reported_date date DEFAULT CURRENT_DATE,
    completed_date date,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.maintenance_history (
    id SERIAL PRIMARY KEY,
    equipment_id varchar(100) NOT NULL,
    equipment_name varchar(150) NOT NULL,
    maintenance_type varchar(50),
    description text,
    maintenance_date date NOT NULL,
    technician varchar(150),
    maintenance_cost numeric(10,2) DEFAULT 0,
    work_order_id integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.pricing_rules (
    id SERIAL PRIMARY KEY,
    equipment_id varchar(100) NOT NULL,
    equipment_name varchar(150) NOT NULL,
    base_price numeric(10,2) NOT NULL CHECK (base_price >= 0),
    demand_level varchar(30) DEFAULT 'Normal',
    utilization_rate numeric(5,2) DEFAULT 0 CHECK (utilization_rate >= 0 AND utilization_rate <= 100),
    price_multiplier numeric(5,2) DEFAULT 1.00,
    final_price numeric(10,2),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
