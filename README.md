# 🚀 BuildPulse - Enterprise Microservice Health & Build Monitor (MERN Stack)

BuildPulse is an enterprise-grade monitoring dashboard and deployment detection engine built on the **MERN** stack (MongoDB, Express, React, Node.js). It continuously polls microservice health endpoints, automatically detects new releases via `buildTime` changes, delivers rich **Google Chat Cards v2** alerts, and streams real-time updates to connected browsers using WebSockets.

---

## 🌟 Key Features

- **Robust MERN Architecture**:
  - **MongoDB**: Persists users, services, deployment history, and system settings via Mongoose models.
  - **Express & Node.js**: Clean modular REST API and background polling daemon.
  - **React 18 + Vite**: Lightning-fast dashboard styled with glassmorphism and Tailwind CSS.
  - **Socket.io**: Real-time two-way synchronization for instant UI card updates on polling passes and deployment events.
- **Authentication & Role-Based Access Control (RBAC)**:
  - **Admin**: Full access to add/edit/delete endpoints, toggle polling, update webhook configurations, trigger manual checks, and manage user roles.
  - **Viewer**: Read-only dashboard access to view health status, latency, deployment logs, and filter services.
  - **JWT Session Tokens**: Secure bcrypt password hashing and token expiration.
- **Microservice Build & Health Tracking**:
  - Detects changes in `buildTime` and records old vs new timestamps.
  - Non-blocking async queries with 12s abort timeouts.
  - Zero false alerts on application restarts or newly registered services.
- **Google Chat Cards v2 Notifications**:
  - Interactive cards featuring status pills, latency metrics, custom badges, and direct links to service frontend UIs.
  - Text fallbacks for older chat clients.

---

## 👥 Default User Credentials

| Role | Email | Password | Permissions |
|---|---|---|---|
| **Admin** | `admin@buildpulse.io` | `adminpassword123` | Full CRUD, Webhooks, Settings, User Management |
| **Viewer** | `viewer@buildpulse.io` | `viewerpassword123` | Read-only Dashboard & Deployment logs |

*(You can also register a new account on the `/register` page; the first account created automatically receives Admin privileges).*

---

## ⚡ Quick Start

### 1. Prerequisites
Ensure MongoDB is running (e.g., local MongoDB container on port `7005` or default `27017`).

### 2. Install Dependencies
```bash
# In the root directory:
npm run seed     # Seeds 26 microservices and default users into MongoDB
npm run dev      # Launches both Express API (port 5000) and Vite React Client (port 3036)
```

### 3. Access the Web Dashboard
Open your browser at **`http://localhost:3036`**.

---

## 📁 Project Structure

```
BuildPulse/
├── client/                     # React 18 + Vite Frontend
│   ├── src/
│   │   ├── components/         # Navbar, ProtectedRoute
│   │   ├── context/            # AuthContext, SocketContext
│   │   ├── pages/              # Dashboard, Services, Deployments, Settings, Login, Register
│   │   ├── services/           # Axios API client with JWT interceptor
│   │   ├── App.jsx             # Router and layout definitions
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── server/                     # Node.js + Express Backend
│   ├── config/                 # MongoDB connection (db.js)
│   ├── controllers/            # Auth, Services, History, Settings controllers
│   ├── middleware/             # JWT auth & RBAC middleware (authMiddleware.js)
│   ├── models/                 # User, Service, Deployment, Setting Mongoose models
│   ├── routes/                 # Express route definitions
│   ├── scripts/                # Database seed & API integration tests
│   ├── services/               # MonitorEngine polling loop & Google Chat Notifier
│   └── server.js               # Express + Socket.io entry point
│
├── docker-compose.yml          # Containerized deployment spec
├── start-dev.bat               # Windows quick-launch script
└── package.json                # Root orchestration scripts
```

---

## 🧪 Running Automated Tests

Run the backend integration test suite:
```bash
npm test --prefix server
```
This tests:
1. Public health check endpoint
2. Admin authentication and JWT generation
3. Viewer authentication and JWT generation
4. Authenticated microservices query
5. 401 Unauthorized protection on private endpoints
6. 403 Forbidden enforcement on viewer-attempted admin mutations
7. Dashboard KPI aggregation calculations
