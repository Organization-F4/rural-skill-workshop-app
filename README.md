# 🌾 Rural Skill Workshop Locator & Registration Platform

A full-stack mobile application that helps rural communities discover, register for, and manage skill development workshops. Built with React Native (both Expo and CLI), Node.js backend, and REST APIs.

---

## 📌 Project Overview

The Rural Skill Workshop platform connects workshop organizers with participants in rural areas. Organizers can create and manage workshops, while participants can browse, register, and receive notifications about upcoming skill development events.

### Key Features

- 🔐 Authentication & Role Management (Organizer / Participant)
- 🗺️ Workshop Discovery with Search & Filtering
- 📋 Workshop Registration & Attendance Tracking
- 🔔 Push Notifications for registered users
- 📊 Organizer Dashboard with attendance summary
- ✏️ Edit / Delete workshop management
- 📧 Email & SMS notification services

---

## 🗂️ Folder Structure

```
rural-skill-workshop-app/
├── backend/              # Node.js + Express REST API
├── frontend/             # Expo (React Native) Frontend
├── RuralSkillApp/        # React Native CLI Frontend
├── .gitignore
└── README.md
```

---

## 🔧 Tech Stack

### Backend
| Technology | Purpose |
|---|---|
| Node.js | Runtime environment |
| Express.js | REST API framework |
| MongoDB | Database |
| JWT | Authentication tokens |
| Nodemailer | Email notifications |

### Frontend (Expo)
| Technology | Purpose |
|---|---|
| React Native (Expo) | Cross-platform mobile app |
| React Navigation | Native stack navigation |
| AsyncStorage | Local data persistence |
| Axios | API communication |

### Frontend (React Native CLI)
| Technology | Purpose |
|---|---|
| React Native CLI | Native mobile app |
| React Navigation | Stack & tab navigation |
| AsyncStorage | Local data persistence |
| Axios | API communication |

---

## 📁 Detailed Folder Breakdown

### `/backend`
REST API server handling all business logic.

```
backend/
├── controllers/      # Route logic (auth, workshop, users)
├── models/           # MongoDB schemas
├── routes/           # API endpoints
├── middleware/       # JWT auth + role check
├── utils/            # Email, SMS, push notification helpers
├── tests/            # End-to-end API tests (npm test)
├── seed.js           # Demo data (npm run seed)
└── server.js         # Entry point
```

**API Endpoints:**

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Logged in |
| GET | `/api/workshops?search=&skillType=&upcoming=true` | Public (includes `registeredCount`, `seatsLeft`) |
| GET | `/api/workshops/:id` | Public (logged-in users also get `myRegistration`) |
| POST | `/api/workshops` | Organizer |
| GET | `/api/workshops/my` | Organizer (own workshops) |
| PUT | `/api/workshops/:id` | Organizer who owns it (registered users get notified) |
| DELETE | `/api/workshops/:id` | Organizer who owns it (registered users get notified) |
| POST | `/api/workshops/:id/register` | Participant (checks seats + date) |
| GET | `/api/workshops/my-registrations` | Participant |
| DELETE | `/api/workshops/registrations/:regId` | The participant, or the workshop's organizer |
| GET | `/api/workshops/:id/registrations` | Organizer who owns it |
| PATCH | `/api/workshops/registrations/:regId/attendance` | Organizer who owns it |
| GET | `/api/workshops/:id/attendance-summary` | Organizer who owns it |
| GET | `/api/notifications` | Logged in |
| PATCH | `/api/notifications/:id/read` | Owner |
| PATCH | `/api/notifications/read-all` | Logged in |
| POST / DELETE | `/api/notifications/token` | Logged in (save / remove Expo push token) |

---

### `/frontend` (Expo)
Original frontend built with Expo framework.

```
frontend/
├── screens/
│   ├── LoginScreen.js
│   ├── RegisterScreen.js
│   ├── WorkshopListScreen.js
│   ├── WorkshopDetailsScreen.js
│   ├── MyRegistrationsScreen.js
│   ├── CreateWorkshopScreen.js
│   ├── EditWorkshopScreen.js
│   ├── OrganizerDashboard.js
│   ├── RegisteredUsersScreen.js
│   └── NotificationScreen.js
├── components/
│   ├── AppHeader.js          # Back, notifications, logout
│   └── WorkshopForm.js       # Shared create/edit form
├── context/
│   └── AuthContext.js        # Auth state management
├── utils/
│   ├── registerPush.js       # Expo push token + local notifications
│   └── ui.js                 # Cross-platform alerts, date helpers
├── navigation/
│   └── AppNavigator.js       # App routing
└── config.js                 # API URL config
```

---

### `/RuralSkillApp` (React Native CLI)
Rebuilt frontend using React Native CLI for better native performance.

```
RuralSkillApp/
├── android/              # Android native code
├── ios/                  # iOS native code
├── screens/
│   ├── LoginScreen.js
│   ├── RegisterScreen.js
│   ├── WorkshopListScreen.js
│   ├── WorkshopDetailsScreen.js
│   ├── MyRegistrationsScreen.js
│   ├── CreateWorkshopScreen.js
│   ├── EditWorkshopScreen.js
│   ├── OrganizerDashboard.js
│   ├── RegisteredUsersScreen.js
│   └── NotificationScreen.js
├── components/
│   ├── AppHeader.js
│   └── WorkshopForm.js
├── utils/
│   ├── registerPush.js   # No-op (no expo-notifications in CLI app)
│   └── ui.js
├── context/
│   └── AuthContext.js
├── navigation/
│   └── AppNavigator.js
├── config.js
├── App.js
└── package.json
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js >= 18
- npm or yarn
- MongoDB (local or Atlas)
- Android Studio / Xcode (for React Native CLI)

---

### 1. Clone the Repository

```bash
git clone https://github.com/Organization-F4/rural-skill-workshop-app.git
cd rural-skill-workshop-app
```

---

### 2. Backend Setup

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and fill it in (only `MONGO_URI` and `JWT_SECRET` are required):
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```
Optional keys: `ORGANIZER_CODE` (organizer signup needs this code), `EMAIL_USER`/`EMAIL_PASS` (real email),
`TWILIO_ACCOUNT_SID`/`TWILIO_AUTH_TOKEN`/`TWILIO_FROM` (real SMS). Without them email/SMS are printed in the console.

Load demo data (wipes the database in `MONGO_URI`!) and start the server:
```bash
npm run seed   # organizer@demo.com / participant@demo.com, password demo123
npm run dev
```

Run the API tests (needs a local MongoDB; uses and wipes the `rural-skill-test` database):
```bash
npm test
```

---

### 3. Frontend Setup (Expo)

```bash
cd frontend
npm install
npx expo start
```

Set your computer's IP in `frontend/config.js`, or pass it without editing:
```bash
EXPO_PUBLIC_API_URL=http://192.168.x.x:5000/api npx expo start
```
Press `w` to open it in the browser. Remote push needs an EAS project id (`npx eas init`); without it the app uses in-app + local notifications.

---

### 4. Frontend Setup (React Native CLI)

```bash
cd RuralSkillApp
npm install
```

`config.js` points to the deployed Render backend. For a local backend change it to:
```js
export const API_URL = 'http://YOUR_IP:5000/api';
```
Tests: `npm test`.

Run on Android:
```bash
npx react-native run-android
```

Run on iOS:
```bash
cd ios && pod install && cd ..
npx react-native run-ios
```

---


### Install on an Android phone (APK)

The APK is built in Expo's cloud (EAS Build), so Android Studio is not needed. It talks to the backend on Render.

```bash
cd frontend
npm install
npx eas-cli@latest login            # free Expo account
npx eas-cli@latest init             # once: links the project, adds projectId to app.json
npx eas-cli@latest build -p android --profile preview
```

When the build finishes (about 10-20 minutes), open the link or QR code it prints on the phone, download the `.apk` and install it (allow "Install unknown apps" for the browser when Android asks).


## 👥 Team & Branches

| Branch | Developer |
|---|---|
| `Nishant-workshop` | Nishant Singh |
| `Akanksha-workshop` | Akanksha |
| `Anjali-Workshop` | Anjali |
| `shristy-workshop` | Shristy |
| `dev` | Integration branch |
| `main` | Production branch |

---

## 🔄 Git Workflow

```
feature branch (Nishant-workshop)
        ↓
      dev branch
        ↓
     main branch
```

1. Work on your own branch
2. Merge to `dev` for integration testing
3. `main` is the final production branch

---

## 📄 License

This project is developed as part of a workshop training program.

---

> Built with ❤️ by Team F4
