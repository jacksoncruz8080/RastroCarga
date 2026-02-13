
-- Enable PostGIS
CREATE EXTENSION IF NOT EXISTS postgis;

-- Organizations
CREATE TABLE organizations (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Users
CREATE TYPE user_role AS ENUM ('ADMIN_GLOBAL', 'GESTOR', 'MOTORISTA', 'CLIENTE');
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Vehicles
CREATE TABLE vehicles (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id),
  plate VARCHAR(20) NOT NULL,
  model VARCHAR(100),
  pairing_code VARCHAR(10),
  paired_device_id TEXT,
  last_ping_at TIMESTAMP,
  last_location GEOGRAPHY(POINT, 4326),
  status VARCHAR(50) DEFAULT 'IDLE'
);

-- Deliveries
CREATE TYPE delivery_status AS ENUM ('PENDENTE', 'EM_ROTA', 'CHEGOU', 'ENTREGUE', 'CANCELADO', 'DESVIO');
CREATE TABLE deliveries (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id),
  vehicle_id INT REFERENCES vehicles(id),
  driver_id INT REFERENCES users(id),
  origin_address TEXT,
  dest_address TEXT,
  dest_location GEOGRAPHY(POINT, 4326) NOT NULL,
  geofence_radius_m INT DEFAULT 200,
  planned_polyline TEXT,
  status delivery_status DEFAULT 'PENDENTE',
  share_token VARCHAR(255) UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tracking Sessions
CREATE TABLE tracking_sessions (
  id SERIAL PRIMARY KEY,
  delivery_id INT REFERENCES deliveries(id),
  vehicle_id INT REFERENCES vehicles(id),
  driver_id INT REFERENCES users(id),
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ended_at TIMESTAMP,
  status VARCHAR(50) DEFAULT 'ACTIVE'
);

-- Location Pings
CREATE TABLE location_pings (
  id BIGSERIAL PRIMARY KEY,
  session_id INT REFERENCES tracking_sessions(id),
  location GEOGRAPHY(POINT, 4326) NOT NULL,
  speed FLOAT,
  accuracy FLOAT,
  heading FLOAT,
  created_at TIMESTAMP NOT NULL
);

-- Alerts
CREATE TABLE alerts (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id),
  delivery_id INT REFERENCES deliveries(id),
  type VARCHAR(50), -- DESVIO, OFFLINE, GEOFENCE
  message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Proof of Delivery
CREATE TABLE proof_of_delivery (
  id SERIAL PRIMARY KEY,
  delivery_id INT UNIQUE REFERENCES deliveries(id),
  receiver_name VARCHAR(255),
  signature_base64 TEXT,
  photo_urls TEXT[],
  location GEOGRAPHY(POINT, 4326),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_org_id ON users(org_id);
CREATE INDEX idx_vehicle_org ON vehicles(org_id);
CREATE INDEX idx_pings_session ON location_pings(session_id, created_at);
CREATE INDEX idx_deliveries_org ON deliveries(org_id);
CREATE INDEX idx_location_gist ON location_pings USING GIST (location);
