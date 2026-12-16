# 🎬 Netflix Clone — Enterprise MEAN Stack Platform

A production-grade Netflix streaming platform built with **Angular 22**, **Node.js 24 LTS**, **Express 5**, **MongoDB 8**, and **TypeScript 6**, featuring an enterprise **3-Server OAuth 2.0 PKCE** zero-trust architecture.

---

## 🚀 Architecture Overview

The system is decoupled into three dedicated services to ensure zero-trust security and high scalability:

```
┌─────────────────────────────────────────────────────────┐
│                   AUTH SERVER (:3001)                   │
│   - OAuth 2.0 + PKCE Authorization Server               │
│   - RS256 JWT Token Signing & Public JWKS Endpoint      │
│   - Password Hashing (Bcrypt 12 rounds)                 │
│   - Server-Rendered EJS Login & Registration Forms      │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│                    API SERVER (:3000)                   │
│   - Pure REST API (Content, Profiles, Watchlist, Search)│
│   - JWT Verification via /oauth/jwks                    │
│   - Signed Cloudinary CDN Video URLs (planned)          │
│   - Zero password or private key storage                │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│                    CLIENT APP (:4200)                   │
│   - Angular 22 Single Page Application (SPA)            │
│   - Zoneless Change Detection & Signal Stores           │
│   - Cookie-based sessions, no tokens in JS              │
└─────────────────────────────────────────────────────────┘
```

---

## 🛠️ Technology Stack

| Layer         | Technology       | Version  | Description                                               |
| ------------- | ---------------- | -------- | --------------------------------------------------------- |
| **Frontend**  | Angular          | `22.x`   | Signals, Zoneless change detection, Standalone components |
| **Runtime**   | Node.js          | `24 LTS` | Native type stripping (`--strip-types`), native ESM       |
| **Backend**   | Express          | `5.x`    | Native async error handling, modern security pipelines    |
| **Database**  | MongoDB          | `8.x`    | High-throughput document store with Mongoose 9 ODM        |
| **Caching**   | Redis            | `8.x`    | OAuth sessions, token blocklist, login lockout, key cache |
| **Media CDN** | Cloudinary       | Latest   | HLS adaptive bitrate streaming, signed streaming tokens   |
| **Infra**     | Docker & Compose | Latest   | Local MongoDB 8 & Redis 8 container persistence           |

---

## 🏗️ 5-Layer Backend Module Pattern

All backend feature modules follow a strict 5-layer separation of concerns:

```
Routes ➔ Controller ➔ Service ➔ Repository ➔ Model
```

- **Routes**: Route path definitions and middleware bindings.
- **Controller**: Request extraction and HTTP response formatting.
- **Service**: Pure business logic (framework & DB agnostic).
- **Repository**: Encapsulates all Mongoose queries and database operations.
- **Model**: Mongoose schema, validation rules, and indexes.

---

## ⚡ Quick Start & Local Setup

### 1. Prerequisites

- **Node.js**: `v24.x+` (with native `--strip-types` support)
- **Docker Desktop**: Running locally
- **npm**: `v10.x+`

### 2. Installation

```powershell
# Clone the repository
git clone https://github.com/abhiramcherukuri/netflix-clone-fullstack.git
cd netflix-clone-fullstack

# Install all dependencies across workspaces
npm install
```

### 3. Environment Setup

Create your local `.env` file from `.env.example`:

- **Windows (PowerShell)**:
  ```powershell
  Copy-Item .env.example .env
  ```
- **macOS / Linux (Bash)**:
  ```bash
  cp .env.example .env
  ```

### 4. Start Local Infrastructure (MongoDB & Redis)

```powershell
npm run infra
```

### 5. Start Development Servers

To start all services concurrently:

```powershell
npm run dev
```

Or run individual services in separate terminals:

- `npm run auth` — Auth Server on `http://localhost:3001`
- `npm run api` — API Server on `http://localhost:3000`
- `npm run client` — Angular SPA on `http://localhost:4200`

The Angular dev server proxies `/oauth` to the Auth Server and `/api` to the API Server (`client/proxy.conf.json`), so the app calls everything on its own origin.

### 6. Add Sample Content

```powershell
npm run seed -w api-server
```

This adds 30 invented titles (two unpublished) with placeholder artwork. It is safe to run twice and refuses to run in production.

### 7. Run the Tests

```powershell
npm test
```

---

## 🔒 Security Principles

**Implemented**

- **OAuth 2.0 PKCE**: RFC 7636 public client protection against authorization code interception.
- **Zero Credential Exposure**: Passwords are only entered on Auth Server pages, never in Angular.
- **Password Hashing**: Bcrypt with 12 rounds.
- **Signed Tokens**: The Auth Server signs access tokens with RS256 and publishes its public key at `/oauth/jwks`. The API Server checks signature, issuer, audience and expiry.
- **HttpOnly Cookie Tokens**: Angular never sees a token. Access tokens last 15 minutes and refresh tokens 7 days, with rotation.
- **Double-Submit Anti-CSRF**: State-changing API requests, token refresh and sign-out require the `X-XSRF-TOKEN` header.
- **Session Revocation**: Sign-out blocklists the access token. A password reset ends every session of the account.
- **Login Lockout**: 5 failed passwords for one email and IP lock sign-in for 15 minutes.
- **Fail-Fast Validation**: Environment variables are strictly validated at boot time via **Zod**.
- **Role Checks**: Only admins can create, update or delete content, and users see published content only.

**Not yet covered**: email verification is not required to sign in, and there is no production deployment setup.

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
