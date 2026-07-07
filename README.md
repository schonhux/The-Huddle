# The Huddle

The Huddle is a full-stack sports hub built by **Schon Huxley** and **Zachary Sloan**. It brings games, teams, favorites, watchlists, admin tools, and an AI matchup assistant into one clean sports dashboard.

The project started from our earlier Game Day Hub idea and grew into a more complete React, Express, and MongoDB application. The goal was to make a sports app that feels useful right away: users can browse current slates, save the teams they care about, track games, and ask the Huddle AI assistant what is worth watching.

## Built By

| Name | Email |
| --- | --- |
| Schon Huxley | schonhux@iastate.edu |
| Zachary Sloan | zsloan@iastate.edu |

## What The App Does

- Shows a polished sports home page with current games and featured events
- Lets users browse NBA, MLB, NHL, NFL, and PGA content
- Supports account sign up, login, and protected user features
- Lets users favorite teams and manage saved teams
- Lets users add games to a personal watchlist
- Provides a dashboard with favorites, watchlist games, and saved sports context
- Includes admin-only tools for managing teams and games
- Uses MongoDB Atlas to persist users, teams, games, favorites, watchlists, and featured events
- Includes a floating AI assistant that answers matchup and slate questions using app data

## Tech Stack

### Frontend

- React
- Vite
- JavaScript
- CSS
- Axios/fetch-style API calls

### Backend

- Node.js
- Express
- MongoDB Atlas
- Mongoose
- JWT authentication
- Gemini API support for the AI assistant

## Core Features

### Authentication and RBAC

Users can create accounts and log in. The app supports normal user accounts and admin accounts. Admin-only routes are protected so only admins can add, edit, or delete sports data.

### Games CRUD

Admins can add, edit, delete, and view games. Game records include league, matchup title, teams, status, start time, venue, broadcast, image, tags, and storyline notes.

### Teams CRUD

Admins can add, edit, delete, and view teams. Team records include league, abbreviation, city, team name, conference, division, logo path, and team colors.

### Favorites CRUD

Users can favorite and remove teams. Favorites are saved in MongoDB and are used on the dashboard and by the AI assistant.

### Watchlist CRUD

Users can save and remove games from their watchlist. Watchlist data is connected to the user account and shown in the dashboard.

### Dashboard

The dashboard brings together the user’s saved teams, watchlist games, and sports board context. It is meant to feel like the user’s personal sports hub.

### Huddle AI Assistant

The AI assistant is a floating widget that reads app context from the backend. It can answer questions about what to watch, matchup angles, playoff context, and saved teams. When a Gemini API key is configured, it uses Gemini for stronger responses.

## Project Structure

```txt
ah-6/
├── backend/
│   ├── api/
│   │   ├── data/
│   │   ├── middleware/
│   │   ├── models/
│   │   └── routes/
│   ├── config/
│   ├── scripts/
│   └── server.js
├── frontend/
│   ├── public/
│   └── src/
│       ├── api/
│       ├── assets/
│       ├── auth/
│       ├── components/
│       ├── pages/
│       └── utils/
└── Documents/
```

## Local Setup

Clone the project, then install backend and frontend dependencies separately.

### Backend

```bash
cd backend
npm install
npm start
```

The backend runs on:

```txt
http://localhost:5050
```

Health check:

```txt
http://localhost:5050/api/health
```

### Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on:

```txt
http://localhost:5173
```

## Environment Variables

Create a `backend/.env` file:

```env
PORT=5050
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER_URL/the-huddle?retryWrites=true&w=majority
JWT_SECRET=your_jwt_secret
ADMIN_CODE=your_admin_code
GEMINI_API_KEY=your_optional_gemini_key
GEMINI_MODEL=gemini-2.5-flash
```

Create a `frontend/.env` file:

```env
VITE_API_BASE_URL=http://localhost:5050/api
```

The `.env` files are intentionally ignored by Git so secrets do not get pushed publicly.

## Seed Data

Once MongoDB is connected, seed the sports data:

```bash
cd backend
npm run seed
```

The seed data loads teams, games, and featured sports events so the app has useful content immediately.

## Notes

This repository is a portfolio-ready version of our final project. It keeps the full-stack app structure, core CRUD functionality, documents, and final project assets together while keeping private environment variables out of Git.
