const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export async function login(email: string, password: string) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error('Invalid credentials');
  return res.json();
}

export async function register(email: string, password: string, name: string, role?: string) {
  const res = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, name, role }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Registration failed');
  }
  return res.json();
}

export async function getUsers() {
  const res = await fetch(`${API_URL}/users`);
  return res.json();
}

export async function updateUser(id: number, data: { name?: string; role?: string }) {
  const res = await fetch(`${API_URL}/users/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function deleteUser(id: number) {
  const res = await fetch(`${API_URL}/users/${id}`, {
    method: 'DELETE',
  });
  return res.json();
}

export async function getDeliveries() {
  const res = await fetch(`${API_URL}/deliveries`);
  return res.json();
}

export async function createDelivery(data: any) {
  const res = await fetch(`${API_URL}/deliveries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function updateDeliveryStatus(id: number, status: string) {
  const res = await fetch(`${API_URL}/deliveries/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  return res.json();
}

export async function getVehicles() {
  const res = await fetch(`${API_URL}/vehicles`);
  return res.json();
}

export async function createVehicle(data: any) {
  const res = await fetch(`${API_URL}/vehicles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function getDeliveryByToken(token: string) {
  const res = await fetch(`${API_URL}/track/${token}`);
  if (!res.ok) throw new Error('Delivery not found');
  return res.json();
}
