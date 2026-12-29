# FoodBridge – Smart Food Donation, Redistribution and Disaster Relief Management System

FoodBridge is a full-stack web platform that reduces food wastage and coordinates rapid emergency food relief by connecting restaurants, hotels, cafes, bakeries, marriage halls, caterers, and supermarkets with verified NGOs, orphanages, old-age homes, homeless shelters, volunteers, and disaster relief coordinators.

> **100% Free Redistribution Policy:** All food donated through FoodBridge is strictly free of cost. Buying or selling food is never supported.

---

## Key Features

- **Role-Based Access Control (5 Roles):** `ADMIN`, `RESTAURANT`, `NGO`, `VOLUNTEER`, `DISASTER_COORDINATOR` with JWT authentication and bcrypt password hashing.
- **Restaurant / Food Donor Module:** Upload surplus food with food safety rules (preparation time, storage method, safe collection deadline, allergens, mandatory safety acknowledgment), manage NGO requests, cancel unpicked donations, and view ratings/reputation.
- **NGO & Beneficiary Management:** Discover nearby food on an interactive OpenStreetMap/Leaflet map, filter by category/dietary type/distance/urgency, reserve exact or partial quantities atomically without race conditions, manage beneficiaries (orphanages, shelters, old-age homes, permitted government hospitals), and confirm deliveries.
- **Live Tracking & QR Handover Verification:** Generates a unique cryptographic QR token (`FBQR-...`) upon request approval. Supports camera QR scanning (`html5-qrcode`) and manual verification for pickup and delivery, preventing duplicate scans and logging timestamps. Includes opt-in live volunteer GPS updates via Socket.IO and OSRM route visualization.
- **Disaster Relief Distribution:** Admin-verified Disaster Relief Coordinators publish official emergency alerts (Flood, Earthquake, Cyclone, Landslide, etc.), NGOs submit emergency food requests, restaurants contribute food, and volunteers claim relief deliveries.
- **FoodBridge AI Assistant (Google Gemini):** Multilingual (`English`, `Telugu`, `Hindi`) role-aware assistant connected to authorized read-only database lookups. Gracefully reports when `GEMINI_API_KEY` is not yet configured.
- **Real-Time Notifications & Impact Analytics:** Socket.IO in-app notifications, optional Nodemailer emails, Recharts analytics dashboards, and Admin audit logs & complaint handling.

---

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts, Leaflet & React-Leaflet, `html5-qrcode`, React Hot Toast, Socket.IO Client
- **Backend:** Node.js, Express.js, Mongoose ODM, Socket.IO, JWT, bcryptjs, Multer, QRCode, Nodemailer, Cloudinary, Google Gemini API
- **Database:** MongoDB (Local MongoDB or MongoDB Atlas)

---

## Folder Structure

```text
FoodBridge/
├── .vscode/
│   ├── extensions.json
│   ├── launch.json          # Ctrl+F5 Run Without Debugging configuration
│   └── tasks.json           # Full-stack dev, build, seed, and test tasks
├── client/                  # React + Vite + Tailwind frontend
│   ├── src/
│   │   ├── components/      # Navbar, Footer, FloatingChatbot, StatusBadge, ProtectedRoute
│   │   ├── context/         # AuthContext, SocketContext
│   │   ├── pages/           # All 20 application pages
│   │   ├── services/        # Axios API client & media URL helper
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── server/                  # Express + Mongoose + Socket.IO backend
│   ├── config/              # DB, Cloudinary, Nodemailer, Food Safety rules
│   ├── controllers/         # REST API controllers
│   ├── middleware/          # Auth, RBAC, Multer uploads, rate limiters, error handler
│   ├── models/              # 15+ Mongoose schemas with 2dsphere geo indexes
│   ├── routes/              # Express route definitions
│   ├── seeds/               # Realistic demo data seed script (isDemoData: true)
│   ├── services/            # Gemini AI service with safe DB intent queries
│   ├── sockets/             # Socket.IO rooms & live GPS events
│   ├── tests/               # Automated integration tests
│   ├── utils/               # Geo Haversine, QR tokens, audit logs, expiry job
│   ├── app.js
│   ├── server.js
│   └── package.json
├── .env.example
├── .gitignore
├── package.json             # Root orchestration scripts
└── README.md
```

---

## Database Collections

1. `Users`
2. `Restaurants`
3. `NGOs`
4. `Volunteers`
5. `Donations`
6. `FoodRequests`
7. `Beneficiaries`
8. `Pickups`
9. `Deliveries`
10. `Disasters`
11. `EmergencyRequests`
12. `Notifications`
13. `ChatHistories`
14. `Reviews`
15. `AuditLogs`
16. `Complaints`

---

## First-Time Setup Instructions

### 1. Prerequisites
- **Node.js** v18+ (tested on Node v24)
- **MongoDB** (either [MongoDB Community Server](https://www.mongodb.com/try/download/community) locally on `127.0.0.1:27017` OR a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)
- **Visual Studio Code**

### 2. Install Dependencies
Open the `FoodBridge` folder in VS Code and run:
```bash
npm run install-all
```

### 3. Configure Environment Variables
Copy `.env.example` values into `server/.env` (a default development `server/.env` is included for local setup):
- **Required:**
  - `MONGODB_URI`: Local `mongodb://127.0.0.1:27017/foodbridge` or your MongoDB Atlas URI
  - `JWT_SECRET`: Strong secret string for signing JWT tokens
- **Optional External Integrations:**
  - `GEMINI_API_KEY`: Create at [Google AI Studio](https://aistudio.google.com/apikey) to enable conversational Gemini responses in FoodBridge AI Assistant.
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: From [Cloudinary](https://cloudinary.com/). If omitted, uploads safely fall back to local `server/uploads/` storage.
  - `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`: SMTP credentials for Nodemailer email notifications.

### 4. Seed Optional Demo Data (Recommended for Presentations)
Once MongoDB is running:
```bash
npm run seed
```
Demo accounts created (password: `Password@123`):
- **Admin:** `admin@foodbridge.demo`
- **Restaurant:** `restaurant@foodbridge.demo`
- **NGO:** `ngo@foodbridge.demo`
- **Volunteer:** `volunteer@foodbridge.demo`
- **Disaster Coordinator:** `coordinator@foodbridge.demo`

---

## Running in VS Code (`Ctrl+F5`)

1. Open the `FoodBridge` folder in **Visual Studio Code** (`File -> Open Folder...` -> select `C:\Users\ranga\.gemini\antigravity\scratch\FoodBridge`).
2. Press **`Ctrl+F5`** (*Run -> Run Without Debugging*), or open **Run and Debug** (`Ctrl+Shift+D`) and choose:
   - **`Run FoodBridge Demo (Instant Start + Browser)`** *(Recommended if MongoDB is not installed locally yet)* — launches `scripts/startAll.js --demo`, starts a temporary in-memory MongoDB, seeds all 5 demo accounts (`Password@123`), starts both backend (`:5000`) and frontend (`:5173`), and opens `http://localhost:5173` in your default browser once both are ready.
   - **`Run FoodBridge (Persistent MongoDB + Browser)`** — connects to your persistent MongoDB (`MONGODB_URI` in `server/.env`), starts backend + frontend, and opens `http://localhost:5173`.
3. Alternatively, open the VS Code Terminal (`Ctrl+\``) and run `npm run dev:demo` (temporary demo DB) or `npm run dev` (requires local MongoDB or Atlas).

---

## Testing & Verification

Run the automated backend integration test suite (uses `mongodb-memory-server` so it runs cleanly without touching your production database):
```bash
npm test
```

Build the frontend for production:
```bash
npm run build
```

---

## Deployment Notes

- **Database:** Provision a MongoDB Atlas cluster and copy the connection string into `MONGODB_URI`.
- **Backend (Render):** Deploy the `server/` directory as a Web Service (`npm install`, start command `npm start`) with all environment variables configured.
- **Frontend (Vercel):** Deploy the `client/` directory (`npm run build`, output `dist/`) and set `VITE_API_URL` and `VITE_SOCKET_URL` to your Render backend URL.
