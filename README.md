# Connectify – Real-Time Chat Application

A modern full-stack MERN real-time chat application with a glassmorphic Ping-Chat-inspired UI, private & group chats, WebRTC audio/video calling, Google Sign-In, media & voice messaging, read receipts, reactions, and a built-in Gemini AI assistant.

## Features
- **Authentication:** Register/Login with bcrypt + JWT, 2-step Sign Up (with Bio), and **Google OAuth 2.0** (`Continue with Google`)
- **Real-Time Messaging:** Instant 1-to-1 and **Group Chats** powered by Socket.IO (multi-tab safe presence)
- **Rich Interactions:** Read receipts (sent/seen ticks), typing indicators, unread badges, **Replies**, **Emoji Reactions**, **Edit**, **Delete for Everyone**, **Pin**, and **Star** messages
- **Media & Voice Notes:** Upload images, PDFs, and documents (up to 10 MB) with in-chat Lightbox viewer, plus **Voice Message** recording
- **WebRTC Audio & Video Calls:** Peer-to-peer calling with incoming call modal, mute/unmute, camera toggle, and call timer
- **Right Info Sidebar:** Contact/Group details, Shared Media gallery, Files, Starred messages, and Clear Chat history
- **Connectify AI Assistant:** Built-in Gemini AI chat assistant right inside the app (optional `GEMINI_API_KEY`)
- **UX & PWA:** Dark/Light theme toggle, notification sound toggle, Outfit typography, responsive mobile layout, Error Boundary, 404 page, and installable PWA manifest + service worker

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios, Socket.IO Client, Lucide React
- **Backend:** Node.js, Express, MongoDB (Mongoose), Socket.IO, JWT, bcryptjs
- **Optional Integrations:** Google OAuth 2.0, Google Gemini API (`gemini-3.8-flash`)

## Local Setup

### 1. Install dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment variables
Copy `backend/.env.example` to `backend/.env` and fill in your values:
```env
PORT=5000
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@YOUR-CLUSTER.mongodb.net/connectify
JWT_SECRET=replace_this_with_a_long_random_secret
CLIENT_URL=http://localhost:5173

# Optional: Google OAuth 2.0
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback

# Optional: Gemini AI Assistant
GEMINI_API_KEY=your-gemini-api-key
```

Create `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000
```

> Never commit `.env` files. `.gitignore` already excludes them.

### 3. Run locally
Terminal 1:
```bash
cd backend
npm run dev
```
Terminal 2:
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173`.

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login with email/password |
| GET | `/api/auth/google` | Start Google OAuth |
| GET | `/api/auth/google/callback` | Google OAuth callback |
| GET | `/api/users/me` | Get current user profile |
| PATCH | `/api/users/me` | Update profile (name, about, avatar) |
| GET | `/api/users?search=` | Search users |
| GET | `/api/conversations` | List conversations & groups |
| POST | `/api/conversations/:userId` | Open 1-to-1 conversation |
| POST | `/api/conversations/group` | Create group chat |
| PATCH | `/api/conversations/:conversationId/group` | Update group / members |
| GET | `/api/messages/:conversationId` | Load message history |
| POST | `/api/messages/:conversationId/seen` | Mark messages as seen |
| POST | `/api/upload` | Upload image, audio, or file |
| POST | `/api/ai/chat` | Chat with Connectify AI |

## Deployment
- **Backend (Render):** Root directory `backend`, build `npm install`, start `npm start`. Set `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (exact Vercel origin), and optional Google/Gemini env vars.
- **Frontend (Vercel):** Root directory `frontend`, framework Vite. Set `VITE_API_URL` to your Render URL.
