# Alarm Clock — C++ REST API + React

A full-stack alarm clock web application.

## Tech Stack
- C++17 (cpp-httplib, nlohmann/json)
- React + Vite + Axios
- REST API, CORS, Web Audio API

## Features
- Real-time clock using system time
- Set, update and cancel alarm
- AM/PM support
- Custom alarm sound
- WAKE UP animation when alarm triggers

## How to Run

### Backend (C++)
```bash
cd backend
g++ -std=c++17 -pthread main.cpp -o clock_server
./clock_server
```

### Frontend (React)
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173
