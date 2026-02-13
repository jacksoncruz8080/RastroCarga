
# RastroCarga Pro - Enterprise Tracking SaaS

## Tech Stack
- **Backend**: NestJS, PostgreSQL + PostGIS, Socket.io
- **Web**: React 18+, Tailwind CSS, Leaflet
- **Mobile**: Flutter (Dart), SQLite/Hive for offline sync

## Getting Started

### 1. Database (Docker)
```bash
docker-compose up -d
# Includes PostgreSQL + PostGIS
```

### 2. Backend (NestJS)
```bash
cd backend
npm install
npm run start:dev
```

### 3. Web (React)
```bash
cd web
npm install
npm run dev
```

### 4. Mobile (Flutter)
```bash
cd mobile
flutter pub get
flutter run
```

## Environment Variables (.env)
- `DATABASE_URL`: postgresql://user:pass@localhost:5432/rastrocarga
- `JWT_SECRET`: your-secret-key
- `API_KEY`: (Injected by environment)
