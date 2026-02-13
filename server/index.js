import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:3002'],
  credentials: true
}));
app.use(express.json());

const DB_PATH = path.join(__dirname, '..', 'rastrocarga.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('busy_timeout = 5000');

function initTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS organizations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      org_id INTEGER,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'CLIENTE',
      name TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      org_id INTEGER,
      plate TEXT NOT NULL,
      model TEXT,
      pairing_code TEXT,
      paired_device_id TEXT,
      last_ping_at TEXT,
      last_lat REAL,
      last_lng REAL,
      status TEXT DEFAULT 'IDLE'
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS deliveries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      org_id INTEGER,
      vehicle_id INTEGER,
      driver_id INTEGER,
      origin_address TEXT,
      dest_address TEXT,
      dest_lat REAL,
      dest_lng REAL,
      geofence_radius_m INTEGER DEFAULT 200,
      planned_polyline TEXT,
      status TEXT DEFAULT 'PENDENTE',
      share_token TEXT UNIQUE,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS tracking_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      delivery_id INTEGER,
      vehicle_id INTEGER,
      driver_id INTEGER,
      started_at TEXT DEFAULT CURRENT_TIMESTAMP,
      ended_at TEXT,
      status TEXT DEFAULT 'ACTIVE'
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS location_pings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      speed REAL,
      accuracy REAL,
      heading REAL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.exec(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_users_org ON users(org_id)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_deliveries_org ON deliveries(org_id)`);
  db.exec(`CREATE INDEX IF NOT EXISTS idx_deliveries_token ON deliveries(share_token)`);
}

function seedDefaultData() {
  const org = db.prepare('SELECT id FROM organizations WHERE id = 1').get();
  if (!org) {
    db.prepare('INSERT INTO organizations (name) VALUES (?)').run('Matriz');
  }

  const admin = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@rastrocarga.com.br');
  if (!admin) {
    db.prepare('INSERT INTO users (email, password_hash, name, role, org_id) VALUES (?, ?, ?, ?, ?)')
      .run('admin@rastrocarga.com.br', 'admin123', 'Administrador', 'GESTOR', 1);
  }
}

initTables();
seedDefaultData();

const UserRole = {
  ADMIN_GLOBAL: 'ADMIN_GLOBAL',
  GESTOR: 'GESTOR',
  MOTORISTA: 'MOTORISTA',
  CLIENTE: 'CLIENTE',
};

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  
  if (user && user.password_hash === password) {
    res.json({ 
      id: user.id, 
      name: user.name, 
      email: user.email, 
      org_name: 'Matriz', 
      role: user.role 
    });
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

app.post('/api/auth/register', (req, res) => {
  const { email, password, name, role } = req.body;
  
  const validRoles = ['ADMIN_GLOBAL', 'GESTOR', 'MOTORISTA', 'CLIENTE'];
  const userRole = validRoles.includes(role) ? role : UserRole.CLIENTE;
  
  try {
    const result = db.prepare(
      'INSERT INTO users (email, password_hash, name, role, org_id) VALUES (?, ?, ?, ?, ?)'
    ).run(email, password, name, userRole, 1);
    
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    res.json(user);
  } catch (err) {
    const error = err;
    if (error.message.includes('UNIQUE constraint')) {
      res.status(400).json({ error: 'Email already exists' });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

app.get('/api/users', (req, res) => {
  const users = db.prepare('SELECT id, email, name, role, org_id, created_at FROM users ORDER BY created_at DESC').all();
  res.json(users);
});

app.patch('/api/users/:id', (req, res) => {
  const { id } = req.params;
  const { name, role } = req.body;
  
  if (name && role) {
    db.prepare('UPDATE users SET name = ?, role = ? WHERE id = ?').run(name, role, id);
  } else if (name) {
    db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, id);
  } else if (role) {
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
  }
  
  const user = db.prepare('SELECT id, email, name, role, org_id, created_at FROM users WHERE id = ?').get(id);
  res.json(user);
});

app.delete('/api/users/:id', (req, res) => {
  const { id } = req.params;
  
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ success: true });
});

app.get('/api/deliveries', (req, res) => {
  const deliveries = db.prepare('SELECT * FROM deliveries ORDER BY created_at DESC').all();
  res.json(deliveries);
});

app.post('/api/deliveries', (req, res) => {
  const { origin_address, dest_address, dest_lat, dest_lng, geofence_radius_m, status, share_token } = req.body;
  
  const result = db.prepare(`
    INSERT INTO deliveries (org_id, origin_address, dest_address, dest_lat, dest_lng, geofence_radius_m, status, share_token)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(1, origin_address, dest_address, dest_lat, dest_lng, geofence_radius_m || 200, status || 'PENDENTE', share_token);
  
  const delivery = db.prepare('SELECT * FROM deliveries WHERE id = ?').get(result.lastInsertRowid);
  res.json(delivery);
});

app.patch('/api/deliveries/:id', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  
  db.prepare('UPDATE deliveries SET status = ? WHERE id = ?').run(status, id);
  const delivery = db.prepare('SELECT * FROM deliveries WHERE id = ?').get(id);
  res.json(delivery);
});

app.get('/api/vehicles', (req, res) => {
  const vehicles = db.prepare('SELECT * FROM vehicles').all();
  res.json(vehicles);
});

app.post('/api/vehicles', (req, res) => {
  const { plate, model, pairing_code, status } = req.body;
  
  const result = db.prepare(
    'INSERT INTO vehicles (org_id, plate, model, pairing_code, status) VALUES (?, ?, ?, ?, ?)'
  ).run(1, plate, model, pairing_code, status || 'IDLE');
  
  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(result.lastInsertRowid);
  res.json(vehicle);
});

app.get('/api/track/:token', (req, res) => {
  const { token } = req.params;
  const delivery = db.prepare('SELECT * FROM deliveries WHERE share_token = ?').get(token);
  
  if (delivery) {
    res.json(delivery);
  } else {
    res.status(404).json({ error: 'Delivery not found' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Database: ${DB_PATH}`);
});
