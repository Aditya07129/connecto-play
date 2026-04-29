# PlayConnect API Documentation

## Base URL
`http://localhost/api` (via Nginx) or `http://localhost:4000/api` (direct)

## Authentication
All protected endpoints require a Bearer JWT token:
```
Authorization: Bearer <accessToken>
```

---

## Auth Endpoints

### POST /api/auth/register
Register a new user.
```json
{
  "email": "user@example.com",
  "password": "password123",
  "role": "PLAYER",         // PLAYER | SPONSOR | VENUE_OWNER
  "displayName": "John Doe"
}
```
**Response (201):** `{ user, accessToken, refreshToken }`

### POST /api/auth/login
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```
**Response:** `{ user, accessToken, refreshToken }`

### GET /api/auth/me
🔒 **Auth Required**
Returns current user with profile, sports, and sponsor info.

---

## Profile Endpoints

### GET /api/profiles/sports
List all 12 supported sports.

### GET /api/profiles/nearby?lat=19.076&lng=72.877&radius=50&sportId=...&skillLevel=ADVANCED
🔒 **Auth Required**
Returns nearby players with distance in km.

### GET /api/profiles/:id
Get user profile with recent matches.

### PUT /api/profiles
🔒 **Auth Required**
Update profile (displayName, bio, latitude, longitude, city, phone).

### POST /api/profiles/sports
🔒 **Auth Required**
```json
{
  "sports": [
    { "sportId": "uuid", "skillLevel": "ADVANCED" }
  ]
}
```

---

## Venue Endpoints

### GET /api/venues?sportId=...&minPrice=...&maxPrice=...&page=1&limit=20
List venues with pagination.

### GET /api/venues/nearby?lat=19.076&lng=72.877&radius=50&sportId=...
🔒 **Auth Required**
Returns nearby venues sorted by distance.

### GET /api/venues/:id
Get venue with available slots.

### GET /api/venues/:id/slots?date=2026-04-01
Get available time slots for a venue.

### POST /api/venues
🔒 **Auth Required** | 🔐 VENUE_OWNER only
```json
{
  "name": "Cricket Ground",
  "sportId": "uuid",
  "latitude": 19.076,
  "longitude": 72.877,
  "address": "123 Street, Mumbai",
  "pricePerHour": 2500,
  "description": "Professional ground",
  "images": []
}
```

### POST /api/venues/:id/slots
🔒 **Auth Required** | 🔐 VENUE_OWNER only
```json
{
  "date": "2026-04-01",
  "slots": [
    { "startTime": "09:00", "endTime": "10:00" },
    { "startTime": "10:00", "endTime": "11:00" }
  ]
}
```

---

## Booking + Payment Endpoints

### POST /api/bookings (or /api/payments/create-order)
🔒 **Auth Required**
Create booking and Razorpay order.
```json
{
  "venueSlotId": "uuid",
  "matchId": null,
  "idempotencyKey": "uuid-v4"  // Client-generated for idempotency
}
```
**Response (201):**
```json
{
  "booking": { "id": "...", "status": "PENDING", ... },
  "razorpayOrderId": "order_xxx",
  "amount": 250000,  // in paise
  "currency": "INR"
}
```

### POST /api/bookings/verify (or /api/payments/verify)
🔒 **Auth Required**
Verify Razorpay payment and confirm booking.
```json
{
  "razorpayOrderId": "order_xxx",
  "razorpayPaymentId": "pay_xxx",
  "razorpaySignature": "signature_hex"
}
```
**Response:** `{ success: true, booking: { status: "CONFIRMED" } }`

### GET /api/bookings/my
🔒 **Auth Required**
List user's bookings with payment details.

### PUT /api/bookings/:id/cancel
🔒 **Auth Required**
Cancel booking and release slot.

---

## Match Endpoints

### GET /api/matches?sportId=...&status=OPEN&page=1&limit=20
List matches with filters.

### GET /api/matches/nearby?lat=...&lng=...&radius=50&sportId=...
🔒 **Auth Required**
Nearby open matches with distance.

### POST /api/matches
🔒 **Auth Required**
```json
{
  "sportId": "uuid",
  "title": "Weekend Cricket",
  "description": "Friendly match",
  "latitude": 19.076,
  "longitude": 72.877,
  "scheduledAt": "2026-04-01T10:00:00Z",
  "maxPlayers": 22,
  "venueId": null
}
```

### POST /api/matches/:id/join
```json
{ "team": "TEAM_A" }  // TEAM_A | TEAM_B | NONE
```

### POST /api/matches/:id/leave
### PUT /api/matches/:id/status
```json
{ "status": "IN_PROGRESS" }
```

---

## Scorecard Endpoints

### GET /api/scorecards/:matchId
Get live scorecard for a match.

### PUT /api/scorecards/:matchId
🔒 **Auth Required** (participants only)
```json
{
  "scoreData": { /* sport-specific JSON */ },
  "version": 0  // Optimistic lock version
}
```
Emits `score:update` via Socket.IO to match subscribers.

---

## Chat Endpoints

### GET /api/chats
🔒 **Auth Required**
Get user's chats + community chats.

### GET /api/chats/:id/messages?page=1&limit=50
🔒 **Auth Required**

### POST /api/chats/direct
🔒 **Auth Required**
```json
{ "userId": "uuid" }
```

---

## Sponsor Endpoints

### GET /api/sponsors/list
List all sponsors.

### GET /api/sponsors/players?sportName=Cricket&minSkill=ADVANCED
🔒 **Auth Required** | 🔐 SPONSOR only

### POST /api/sponsors/request
🔒 **Auth Required**
```json
{ "sponsorId": "uuid", "message": "I'd love sponsorship!" }
```

---

## AI Endpoints

### GET /api/ai/player-match?sportId=...&radiusKm=100
🔒 **Auth Required**
Returns nearby players scored by: sport match (30%), skill proximity (25%), distance (25%), activity (20%).

### GET /api/ai/match-suggestions
🔒 **Auth Required**
Match recommendations based on sport preference, distance, fill rate, timing.

### GET /api/ai/venue-suggestions?sportId=...&radiusKm=50
🔒 **Auth Required**
Venue recommendations scored by: distance (40%), price (30%), popularity (30%).

### GET /api/ai/sponsor-match
🔒 **Auth Required** | 🔐 SPONSOR
Player recommendations for sponsors by: performance (40%), activity (30%), sport match (30%).

### GET /api/ai/performance/:userId?
🔒 **Auth Required**
Performance analytics: total matches, participation rate, consistency score, sport breakdown, monthly activity.

---

## Socket.IO Events

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `chat:join` | `{ chatId }` | Join chat room |
| `chat:leave` | `{ chatId }` | Leave chat room |
| `chat:message` | `{ chatId, content }` | Send message |
| `chat:typing` | `{ chatId }` | Typing indicator |
| `score:subscribe` | `{ matchId }` | Subscribe to score updates |

### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `chat:message` | `{ id, content, sender, ... }` | New message |
| `chat:typing` | `{ userId, chatId }` | User is typing |
| `score:update` | `{ matchId, scoreData, version }` | Live score update |

---

## Health Check
### GET /api/health
```json
{ "status": "ok", "timestamp": "...", "service": "playconnect-api" }
```
