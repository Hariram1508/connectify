# Connectify – Real-Time Chat Application

An intermediate MERN-stack one-to-one chat application built with React, Tailwind CSS, Node.js, Express, MongoDB, Socket.IO and JWT.

## Features
- Register and login with hashed passwords and JWT authentication
- Search registered users
- One-to-one conversations
- Real-time message delivery using Socket.IO
- Persisted message history in MongoDB
- Online presence and typing indicators
- Responsive chat interface
- Protected REST API routes

## Requirements
- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- Git

## 1. Install dependencies

Open a terminal in the project root:

```bash
cd backend
npm install
cd ../frontend
npm install
```

## 2. Configure environment variables

Create `backend/.env` from `backend/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@YOUR-CLUSTER.mongodb.net/connectify
JWT_SECRET=replace_this_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
```

Create `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000
```

Never commit `.env` files. `.gitignore` already excludes them.

## 3. Run locally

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

Open http://localhost:5173. Register two accounts in two different browser sessions to test chatting.

## 4. How the app works
1. React sends registration/login requests to Express.
2. Express validates credentials and stores password hashes in MongoDB.
3. The API returns a JWT. The frontend stores it in localStorage for this learning project.
4. The frontend connects to Socket.IO with the JWT.
5. When a user opens a conversation, the socket joins that conversation room.
6. New messages are saved to MongoDB, then emitted to the room.
7. The recipient receives the message immediately; history is loaded from the REST API.

## 5. API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| GET | `/api/users` | Search users |
| GET | `/api/conversations` | List conversations |
| POST | `/api/conversations/:userId` | Create/open conversation |
| GET | `/api/messages/:conversationId` | Load message history |

All endpoints except register/login require `Authorization: Bearer <token>`.

## 6. GitHub

From the project root:

```bash
git init
git add .
git commit -m "Build Connectify real-time chat app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/connectify.git
git push -u origin main
```

Create an empty GitHub repository named `connectify` first. Do not upload `.env`.

## 7. Deployment

### Backend – Render
- Push the project to GitHub.
- In Render, create a **Web Service** and select the repository.
- Set **Root Directory** to `backend`.
- Build command: `npm install`
- Start command: `npm start`
- Add environment variables:
  - `MONGO_URI` = your MongoDB Atlas connection string
  - `JWT_SECRET` = a long random secret
  - `CLIENT_URL` = your deployed frontend URL, e.g. `https://your-app.vercel.app`
  - `NODE_ENV` = `production`
- Deploy and copy the Render service URL, e.g. `https://connectify-api.onrender.com`.

### Frontend – Vercel
- Import the same GitHub repository into Vercel.
- Set **Root Directory** to `frontend`.
- Framework preset: Vite.
- Add environment variable:
  - `VITE_API_URL` = your Render backend URL, without a trailing slash.
- Deploy.
- Copy the Vercel URL and update Render's `CLIENT_URL` to that exact URL, then redeploy the backend.

### MongoDB Atlas
- Create a free cluster and database user.
- In Network Access, allow your deployment to connect (for a learning demo you may temporarily allow `0.0.0.0/0`; use stronger network restrictions for production).
- Copy the Node.js connection string and replace the username, password and database name.
- Ensure the password is URL-encoded if it contains special characters.

## Troubleshooting
- **MongoDB connection error:** check `MONGO_URI`, database user password, and Atlas Network Access.
- **CORS error:** `CLIENT_URL` must exactly match the deployed frontend origin, including `https://`, with no trailing slash.
- **API URL not configured:** set `VITE_API_URL` in Vercel and redeploy.
- **Socket not connecting:** check that `VITE_API_URL` points to the backend and Render is running.
- **Changes not visible:** restart the local dev server or redeploy after changing environment variables.

## Security notes
This is an educational intermediate project. For production, use secure HttpOnly cookies instead of localStorage JWT storage, add rate limiting, validation, email verification, password reset, message pagination, moderation/reporting and robust logging. Do not expose secrets in frontend variables.
