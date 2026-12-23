# FocusMate — Student Study Accountability Platform

> **"Study Together. Stay Focused. Achieve More."**

FocusMate is a full-stack **MERN** productivity and study accountability platform that helps students build consistent study habits through server-verified Pomodoro timers, real-time virtual study rooms, daily & weekly study goals, study streaks, group challenges, social accountability, and Recharts productivity analytics.

---

## Features

- **Authentication & Security** — JWT auth (Bearer header + HttpOnly cookie), bcrypt password hashing, forgot/reset password flow, protected routes, profile editing, avatar uploads (Cloudinary with local disk fallback), password change, role-based access (`student` / `admin`), Helmet, CORS, rate limiting, and XSS + Mongo operator sanitization.
- **Personalized Overview Dashboard** — Live KPIs from MongoDB: today's study time, daily goal progress bar, current & longest streaks, total verified sessions, 7-day Recharts area chart, active challenges, joined study rooms, streak reminders, and recent activity.
- **Persistent Pomodoro Focus Timer** — Customizable focus/short break/long break durations, automatic cycle transitions, browser & audio chime notifications, task linking, and timer persistence across navigation via React Context. All focus durations are **server-verified against wall-clock elapsed time** (sessions ≥ 15 min qualify for streaks).
- **Real-Time Virtual Study Rooms** — Public & private rooms (with 8-char invite codes), live participant presence, studying/on-break/idle status indicators, Socket.IO room chat with typing indicators & MongoDB history, host-controlled synchronized shared timer, invite notifications, and creator/admin permissions.
- **Study Planner (Goals & Tasks)** — Create daily/weekly minute goals (auto-updated from completed sessions), manage tasks with subjects, priorities, deadlines, estimated times, filtering, search, completion toggles, and visual progress bars.
- **Study Streak System** — Consistent UTC-based qualification rule (`≥ 15 min` verified focus session per day), current & longest streaks, 90-day activity heatmap, weekly consistency score, milestone achievement badges, and streak reminders.
- **Group Study Challenges** — Create and join challenges (`minutes`, `sessions`, or `streak_days`), track personal and collective group progress, view challenge leaderboards, and earn XP + completion badges.
- **Productivity Analytics** — Recharts suite featuring daily study hours, monthly trend bars, subject-wise donut breakdown, weekday productivity bar chart, goal & task completion rates, and date range filters (`7d`, `14d`, `30d`, `90d`, `1y`).
- **Social, Leaderboard & Notifications** — Verified global and following leaderboards, student search, public/private student profiles, follow/unfollow, activity feed, room invitations, and real-time Socket.IO notification center.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, React Router 7, Axios, Context API, Recharts, Socket.IO Client, Lucide React |
| **Backend** | Node.js, Express 4, MongoDB, Mongoose 8, Socket.IO 4, JWT, bcryptjs, express-validator, Helmet, express-rate-limit, Multer, Cloudinary, Nodemailer, xss |
| **Deployment** | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database), Cloudinary (Media) |

---

## Project Architecture

```text
FocusMate/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Reusable UI primitives & layout shell
│   │   ├── context/         # Auth, Socket, Timer, Notification, Toast contexts
│   │   ├── pages/           # Landing, Auth, Dashboard & all feature pages
│   │   ├── services/        # Axios API client & domain service modules
│   │   └── utils/           # Constants, formatters, audio chime helper
│   ├── vercel.json          # SPA rewrite rules for Vercel
│   └── vite.config.js       # Vite dev proxy & chunk splitting
├── server/                  # Express + Socket.IO backend
│   ├── config/              # Env loader, MongoDB connector, Cloudinary config
│   ├── controllers/         # Request handlers for all REST resources
│   ├── middleware/          # Auth/RBAC, validation, rate limiter, upload, errors
│   ├── models/              # 12 Mongoose schemas with indexes & references
│   ├── routes/              # Modular Express routers
│   ├── services/            # Streak, achievement, challenge, analytics, email, notif
│   ├── sockets/             # Authenticated Socket.IO handlers (presence/chat/timer)
│   ├── tests/               # Node built-in end-to-end API integration tests
│   └── utils/               # ApiError, asyncHandler, JWT, sanitize, dateUtils, seed
├── render.yaml              # Render Blueprint for backend deployment
└── package.json             # Root convenience scripts
```

---

## Database Models (MongoDB / Mongoose)

1. `User` — credentials, profile, academic details, preferences, cached stats, password reset tokens.
2. `StudySession` — server-verified focus & break sessions with pause tracking & streak qualification flag.
3. `StudyRoom` — public/private collaborative rooms, invite code, members & live statuses, shared timer.
4. `RoomMessage` — persisted room chat & system messages.
5. `StudyTask` — personal study tasks with priority, deadline, estimated minutes, and completion state.
6. `StudyGoal` — daily & weekly study minute targets synced with verified sessions.
7. `Challenge` — group challenges with metric, target, timeframe, and collective progress.
8. `ChallengeParticipation` — unique per-user challenge progress & badge award state.
9. `Notification` — real-time & persisted user notifications (invites, follows, badges, challenges).
10. `Achievement` — badge catalog definitions with category, threshold, and XP reward.
11. `UserAchievement` — unlocked badge records per student.
12. `Follow` — directed student follower/following relationships.

---

## Getting Started (Local Setup)

### Prerequisites
- Node.js `>= 18`
- MongoDB running locally (or a MongoDB Atlas URI)

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy the example files and fill in your values:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

#### Server (`server/.env`)
| Variable | Description | Default / Example |
| --- | --- | --- |
| `NODE_ENV` | Runtime mode | `development` |
| `PORT` | Backend server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/focusmate` |
| `JWT_SECRET` | Strong random signing secret | *(required in production)* |
| `JWT_EXPIRES_IN` | JWT expiration duration | `7d` |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated | `http://localhost:5173` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name *(optional locally)* | — |
| `CLOUDINARY_API_KEY` | Cloudinary API key *(optional locally)* | — |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret *(optional locally)* | — |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | SMTP settings for password reset emails *(optional in dev)* | — |
| `MIN_STREAK_SESSION_MINUTES` | Minimum focus minutes to qualify a day's streak | `15` |

#### Client (`client/.env`)
| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Backend REST API base URL | `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | Backend Socket.IO server URL | `http://localhost:5000` |

### 3. Seed Demo Data (Optional)
```bash
npm run seed
```
Demo account credentials:
- **Email:** `priyanshu@focusmate.app`
- **Password:** `Password@123`

### 4. Run the Application
In two terminals:
```bash
npm run dev:server
npm run dev:client
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/health`

### 5. Run Tests & Production Build
```bash
npm test --prefix server
npm run build --prefix client
```

---

## REST API Reference

All protected routes require `Authorization: Bearer <token>` (or `fm_token` HttpOnly cookie).

- **Auth (`/api/auth`)**: `POST /register`, `POST /login`, `POST /logout`, `GET /me`, `POST /forgot-password`, `POST /reset-password/:token`, `PUT /change-password`
- **Users (`/api/users`)**: `PUT /profile`, `PUT /preferences`, `POST /avatar`, `GET /search`, `GET /achievements`, `GET /profile/:username`, `GET /admin/all` *(admin)*
- **Dashboard (`/api/dashboard`)**: `GET /`
- **Sessions (`/api/sessions`)**: `POST /start`, `POST /:id/pause`, `POST /:id/resume`, `POST /:id/complete`, `POST /:id/cancel`, `GET /active`, `GET /stats`, `GET /`
- **Rooms (`/api/rooms`)**: `GET /`, `POST /`, `POST /join-code`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `POST /:id/join`, `POST /:id/leave`, `POST /:id/invite`, `GET /:id/messages`, `POST /:id/messages`
- **Tasks (`/api/tasks`)**: `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`
- **Goals (`/api/goals`)**: `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`
- **Streaks (`/api/streaks`)**: `GET /`
- **Challenges (`/api/challenges`)**: `GET /`, `POST /`, `GET /:id`, `POST /:id/join`, `POST /:id/leave`, `DELETE /:id`
- **Analytics (`/api/analytics`)**: `GET /?range=7d|14d|30d|90d|365d`
- **Leaderboard (`/api/leaderboard`)**: `GET /?period=daily|weekly|monthly|all_time&metric=minutes|sessions|streak&scope=global|following`
- **Social (`/api/social`)**: `POST /follow/:userId`, `GET /feed`
- **Notifications (`/api/notifications`)**: `GET /`, `PATCH /read-all`, `PATCH /:id/read`, `DELETE /:id`

### Socket.IO Events
- Client → Server: `room:join`, `room:leave`, `room:status`, `chat:send`, `chat:typing`, `timer:action`
- Server → Client: `room:participants`, `room:updated`, `room:deleted`, `chat:message`, `chat:typing`, `timer:sync`, `notification:new`

---

## Deployment

### 1. Database — MongoDB Atlas
Create a free cluster on MongoDB Atlas, allow network access (`0.0.0.0/0` for Render free tier), copy your connection string, and set it as `MONGO_URI`.

### 2. Backend — Render
1. Push this repo to GitHub.
2. Create a new **Blueprint** or **Web Service** on Render pointing to `render.yaml` (`rootDir: server`).
3. Configure `MONGO_URI`, `CLIENT_URL` (your Vercel URL), and optional Cloudinary/SMTP variables.
4. Health check is preconfigured at `/api/health`.

### 3. Frontend — Vercel
1. Import the repo in Vercel and set **Root Directory** to `client`.
2. Add environment variables:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
   - `VITE_SOCKET_URL=https://<your-render-service>.onrender.com`
3. Deploy! SPA routes are handled via `client/vercel.json`.

---

## Security Highlights

- Bcrypt password hashing (12 salt rounds) and automatic token invalidation on password change.
- Strict server-side Pomodoro verification using wall-clock timestamps & pause accounting.
- Recursive request sanitization stripping MongoDB `$` / `.` operator keys + `xss` output sanitization.
- Authorization checks on private study rooms, host-only room deletion, and shared timer controls.
- Profile privacy toggle respected in public profiles, leaderboards, and activity feeds.

---

## Future Improvements

- Push / Web email digests for daily streak reminders
- Ambient focus soundscapes (lo-fi, rain, white noise) inside study rooms
- AI-powered weekly study habit summaries and smart goal recommendations
- Calendar sync (Google Calendar / iCal export) for study tasks & deadlines
- Optional WebRTC audio/video study cams for accountability circles

---

## License

MIT © Priyanshu Kumar
