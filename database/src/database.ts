declare global {
  interface Window {
    initSqlJs: any;
  }
}

let db: any = null;
let dbReady = false;
let initPromise: Promise<void> | null = null;

const DB_NAME = 'rastrocarga_db';
const DB_STORE = 'database';

async function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE);
      }
    };
  });
}

async function loadFromIndexedDB(): Promise<Uint8Array | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readonly');
    const store = tx.objectStore(DB_STORE);
    const request = store.get('data');
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

async function saveToIndexedDB(data: Uint8Array): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    const store = tx.objectStore(DB_STORE);
    const request = store.put(data, 'data');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function initDatabase(): Promise<void> {
  if (dbReady) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (!window.initSqlJs) {
      throw new Error('sql.js not loaded. Add <script src="https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.11.0/sql-wasm.js"></script> to index.html');
    }

    const SQL = await window.initSqlJs({
      locateFile: (file: string) => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.11.0/${file}`
    });

    const savedData = await loadFromIndexedDB();
    if (savedData) {
      db = new SQL.Database(savedData);
    } else {
      db = new SQL.Database();
      createTables();
      seedDefaultData();
      await saveDatabase();
    }

    dbReady = true;
  })();

  return initPromise;
}

function createTables(): void {
  if (!db) return;

  db.run(`
    CREATE TABLE IF NOT EXISTS organizations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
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

  db.run(`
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

  db.run(`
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

  db.run(`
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

  db.run(`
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

  db.run(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_users_org ON users(org_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_deliveries_org ON deliveries(org_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_deliveries_token ON deliveries(share_token)`);
}

function seedDefaultData(): void {
  if (!db) return;

  const orgCheck = db.exec("SELECT id FROM organizations WHERE id = 1");
  if (orgCheck.length === 0) {
    db.run("INSERT INTO organizations (name) VALUES ('Matriz')");
  }

  const userCheck = db.exec("SELECT id FROM users WHERE email = 'admin@rastrocarga.com.br'");
  if (userCheck.length === 0) {
    db.run(
      "INSERT INTO users (email, password_hash, name, role, org_id) VALUES (?, ?, ?, ?, ?)",
      ['admin@rastrocarga.com.br', 'admin123', 'Administrador', 'GESTOR', 1]
    );
  }
}

export async function saveDatabase(): Promise<void> {
  if (!db) return;
  const data = db.export();
  await saveToIndexedDB(data);
}

export function getDb(): any {
  if (!db) throw new Error('Database not initialized');
  return db;
}

export async function withRetry<T>(
  operation: () => T,
  maxRetries: number = 3,
  delayMs: number = 100
): Promise<T> {
  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return operation();
    } catch (error: any) {
      lastError = error;
      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export const UserRole = {
  ADMIN_GLOBAL: 'ADMIN_GLOBAL',
  GESTOR: 'GESTOR',
  MOTORISTA: 'MOTORISTA',
  CLIENTE: 'CLIENTE',
} as const;

export function findUserByEmail(email: string) {
  const stmt = getDb().prepare('SELECT * FROM users WHERE email = ?');
  stmt.bind([email]);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

export async function createUser(data: { email: string; passwordHash: string; name: string; role?: string; orgId?: number }) {
  const stmt = getDb().prepare(
    'INSERT INTO users (email, password_hash, name, role, org_id) VALUES (?, ?, ?, ?, ?)'
  );
  stmt.run([data.email, data.passwordHash, data.name, data.role || 'CLIENTE', data.orgId || 1]);
  stmt.free();
  await saveDatabase();
  return findUserByEmail(data.email);
}

export function getAllDeliveries(orgId?: number) {
  let query = 'SELECT * FROM deliveries';
  const params: any[] = [];
  if (orgId) {
    query += ' WHERE org_id = ?';
    params.push(orgId);
  }
  query += ' ORDER BY created_at DESC';
  
  const stmt = getDb().prepare(query);
  if (params.length) stmt.bind(params);
  
  const results: any[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

export function createDelivery(data: any) {
  const stmt = getDb().prepare(`
    INSERT INTO deliveries (org_id, vehicle_id, driver_id, origin_address, dest_address, dest_lat, dest_lng, geofence_radius_m, planned_polyline, status, share_token)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run([
    data.orgId || 1,
    data.vehicleId || null,
    data.driverId || null,
    data.originAddress || null,
    data.destAddress || null,
    data.destLat || null,
    data.destLng || null,
    data.geofenceRadiusM || 200,
    data.plannedPolyline || null,
    data.status || 'PENDENTE',
    data.shareToken || null,
  ]);
  stmt.free();
  saveDatabase();
}

export function updateDeliveryStatus(id: number, status: string) {
  const stmt = getDb().prepare('UPDATE deliveries SET status = ? WHERE id = ?');
  stmt.run([status, id]);
  stmt.free();
  saveDatabase();
}

export function findDeliveryByToken(token: string) {
  const stmt = getDb().prepare('SELECT * FROM deliveries WHERE share_token = ?');
  stmt.bind([token]);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

export function getAllVehicles(orgId?: number) {
  let query = 'SELECT * FROM vehicles';
  const params: any[] = [];
  if (orgId) {
    query += ' WHERE org_id = ?';
    params.push(orgId);
  }
  
  const stmt = getDb().prepare(query);
  if (params.length) stmt.bind(params);
  
  const results: any[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

export function createVehicle(data: any) {
  const stmt = getDb().prepare(`
    INSERT INTO vehicles (org_id, plate, model, pairing_code, status)
    VALUES (?, ?, ?, ?, ?)
  `);
  stmt.run([
    data.orgId || 1,
    data.plate,
    data.model || null,
    data.pairingCode || null,
    data.status || 'IDLE',
  ]);
  stmt.free();
  saveDatabase();
}

export function saveLocationPing(sessionId: number, data: { lat: number; lng: number; speed?: number; accuracy?: number; heading?: number }) {
  const stmt = getDb().prepare(`
    INSERT INTO location_pings (session_id, lat, lng, speed, accuracy, heading)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  stmt.run([
    sessionId,
    data.lat,
    data.lng,
    data.speed || null,
    data.accuracy || null,
    data.heading || null,
  ]);
  stmt.free();
  saveDatabase();
}

export function getLocationPings(sessionId: number, limit: number = 100) {
  const stmt = getDb().prepare(`
    SELECT * FROM location_pings 
    WHERE session_id = ? 
    ORDER BY created_at DESC 
    LIMIT ?
  `);
  stmt.bind([sessionId, limit]);
  
  const results: any[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}
