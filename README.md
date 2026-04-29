<div align="center">

# 🏆 ConnectoPlay

**A production-grade, full-stack sports community platform**  
Find players · Create matches · Book venues · Chat in real-time · Get AI-powered recommendations

[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://postgresql.org)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docker.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

</div>

---

## ✨ Features

| Category | Feature |
|---|---|
| 👤 **Players** | Location-based discovery with distance · Skill-level filtering · Player profiles |
| ⚽ **Matches** | Create & join matches · Real-time scorecards · Optimistic locking |
| 🏟️ **Venues** | Venue listings · Time-slot booking · Availability calendar |
| 💳 **Payments** | Razorpay integration · Distributed Redis lock for concurrency · Idempotency keys |
| 💬 **Chat** | Socket.IO real-time messaging · Direct & community chats · Typing indicators |
| 🤖 **AI Engine** | Player matching · Match suggestions · Venue recommendations · Performance analytics |
| 🗺️ **Maps** | Google Maps integration · Haversine distance · Bounding-box optimized queries |
| 🎯 **Sponsors** | Sponsor profiles · Player discovery · Sponsorship request flow |

---

## 🏗️ Architecture

```
┌───────────────────────────────────────────────────────────────┐
│                        Nginx  (Port 80)                        │
│   /api/*  ──► :4000      /socket.io/*  ──► :4000    /* ──► :5173 │
└───────────────────────────────────────────────────────────────┘
          │                        │                    │
   ┌──────▼──────┐         ┌───────▼──────┐     ┌──────▼──────┐
   │  Express API │         │  Socket.IO   │     │  React +    │
   │  + Prisma   │◄────────┤  Server      │     │  Vite +     │
   │  ORM        │         │  + Redis Pub/Sub   │  Tailwind   │
   └──────┬──────┘         └──────────────┘     └─────────────┘
          │
     ┌────┴────┐
     │         │
 ┌───▼───┐ ┌───▼───┐
 │Postgres│ │ Redis │
 │ :5432  │ │ :6379 │
 └────────┘ └───────┘
```

### Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router v7, Recharts |
| **Backend** | Node.js 20, Express 4, Socket.IO 4, Prisma ORM 5 |
| **Database** | PostgreSQL 16 (16 Prisma models) |
| **Cache / Locks** | Redis 7 (Pub/Sub, distributed SETNX locks, session caching) |
| **Payments** | Razorpay (orders, HMAC signature verification) |
| **Maps** | Google Maps JavaScript API + Haversine formula |
| **Infrastructure** | Docker, Docker Compose, Nginx reverse proxy |

---

## 🚀 Quick Start

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) + Docker Compose
- Node.js 20+ *(only for local development)*
- A [Razorpay test account](https://dashboard.razorpay.com/) *(optional for payments)*
- A [Google Maps API key](https://console.cloud.google.com/) *(optional for maps)*

### 1 · Clone & Configure

```bash
git clone https://github.com/Aditya07129/connecto-play.git
cd connecto-play

# Copy environment template and fill in your keys
cp .env.example .env
```

Edit `.env`:
```env
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_secret
```

### 2 · Run with Docker (recommended)

```bash
docker-compose up --build
```

> **First run** seeds the database automatically with demo users and sports data.

| Service | URL |
|---|---|
| 🌐 App (via Nginx) | http://localhost |
| ⚛️ Frontend (direct) | http://localhost:5173 |
| 🔌 API | http://localhost:4000/api |
| ❤️ Health Check | http://localhost:4000/api/health |

### 3 · Local Development (no Docker)

```bash
# Start only Postgres & Redis via Docker
docker-compose up postgres redis -d

# --- Backend ---
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
node prisma/seed.js
npm run dev            # http://localhost:4000

# --- Frontend (new terminal) ---
cd frontend
npm install
npm run dev            # http://localhost:5173
```

---

## 👤 Demo Accounts

| Role | Email | Password |
|---|---|---|
| 🎮 Player | player1@playconnect.com | password123 |
| 🎮 Player | player2@playconnect.com | password123 |
| 🎮 Player | player3@playconnect.com | password123 |
| 🏟️ Venue Owner | venue@playconnect.com | password123 |
| 🎯 Sponsor | sponsor@playconnect.com | password123 |

---

## 💳 Payment Flow

```
User selects slot
       │
       ▼
POST /bookings ──────────► Acquire Redis Lock (SETNX)
       │                        │
       ▼                        ▼
Create Booking (PENDING)   Check Slot Availability
       │                        │
       ▼                        ▼
Create Razorpay Order      Mark Slot Reserved
       │
       ▼
Frontend opens Razorpay Checkout
       │
   ┌───┴───┐
   │       │
Success  Failure
   │       │
   ▼       ▼
POST /verify    Booking → CANCELLED
   │            Slot → Released
   ▼            Lock → Released
Verify HMAC Signature
   │
   ▼
Booking → CONFIRMED · Lock Released
```

**Concurrency guarantees:**
- Redis `SETNX` distributed lock — prevents double-booking
- Prisma `$transaction` — atomic DB writes
- `version` field on slots — optimistic locking
- Client-supplied idempotency key — safe retries

---

## 🤖 AI Recommendation Engine

### Player Matching
```
Score = 0.30 × sportMatch
      + 0.25 × skillProximity
      + 0.25 × distanceScore
      + 0.20 × activityScore
```

### Match Suggestions
```
Score = 0.30 × sportPreference
      + 0.30 × distanceScore
      + 0.20 × fillRate
      + 0.20 × timeProximity
```

### Venue Recommendations
```
Score = 0.40 × distance
      + 0.30 × priceScore
      + 0.30 × popularityScore
      + availabilityBonus
```

### Performance Analytics
- Participation rate, monthly activity, consistency score
- Sport-specific breakdown with completion rates
- Recharts radar chart visualization

---

## 🗺️ Google Maps Features

- **Haversine formula** — precise km distance from lat/lng pairs
- **Bounding-box pre-filter** — fast DB query before exact distance calc
- **3 marker types** — Players (indigo) · Venues (emerald) · Matches (amber)
- **Smart filters** — sport, skill level, availability, radius
- **Dark map theme** — consistent with the app's dark-mode design

---

## 📁 Project Structure

```
connecto-play/
├── docker-compose.yml
├── nginx/
│   └── nginx.conf
├── .env.example
├── API_DOCS.md
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma        ← 16 models
│   │   └── seed.js
│   └── src/
│       ├── index.js             ← Entry point + Socket.IO bootstrap
│       ├── app.js               ← Express setup, middlewares
│       ├── socket.js            ← All Socket.IO event handlers
│       ├── config/              ← env, database, redis clients
│       ├── middleware/          ← auth, roleGuard, validate, errorHandler
│       ├── validators/          ← Joi schemas
│       ├── services/            ← Business logic layer
│       ├── controllers/         ← Request handlers
│       ├── routes/              ← API routing
│       └── utils/               ← haversine, scoreSchemas, logger
└── frontend/
    ├── Dockerfile
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── lib/                 ← axios client, socket.io client
        ├── contexts/            ← AuthContext
        ├── components/          ← Layout, shared components
        └── pages/               ← 10 feature pages
```

---

## 📖 API Documentation

Full API reference is in [`API_DOCS.md`](./API_DOCS.md), including:

- Auth (register, login, refresh)
- Profiles & nearby discovery
- Venues, slots, bookings & payments
- Matches, scorecards
- Chat (REST + Socket.IO events)
- Sponsors
- AI recommendations & analytics

---

## 🧪 Manual Testing Checklist

- [ ] `GET /api/health` — verify API is live
- [ ] Register → Login → JWT flow
- [ ] Update profile with lat/lng → nearby discovery
- [ ] Create venue → add slots → book with Razorpay (test mode)
- [ ] Create match → join as second player
- [ ] Real-time chat via Socket.IO
- [ ] AI recommendations endpoint
- [ ] Concurrent booking attempt (Redis lock prevents double-booking)

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'feat: add your feature'`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">
  Built with ❤️ by <a href="https://github.com/Aditya07129">Aditya</a>
</div>
