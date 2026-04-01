# SecurePay Backend Auth System

A high-security, production-level authentication backend built with Node.js, Express.js, and MySQL.

## 🛡️ Security Features
- **MVC Architecture**: Organized codebase for scalability and maintenance.
- **Enhanced Password Hashing**: Bcrypt (12 rounds) + **Pepper** (Environment-based secret).
- **Password History**: Prevents reuse of the last 3 passwords.
- **Brute-Force Protection**: 
  - API Rate Limiting (10 requests per 15 min for auth routes).
  - Account Lockout (15 min lock after 5 failed attempts).
- **Secure Verification**: Email-based OTP (6-digit, cryptographically secure, hashed in DB).
- **Strict JWT Strategy**: 
  - Short-lived Access Tokens (15 min).
  - Long-lived Refresh Tokens (7 days) stored in **HTTP-only, Secure, SameSite=Strict cookies**.
- **Input Sanitization**: 
  - Joi validation for strict password complexity rules.
  - `xss-clean` and `helmet` for header/XSS protection.
  - Parameterized queries via Sequelize ORM for SQL Injection prevention.

## 🚀 Getting Started

### 1. Requirements
- Node.js (v16+)
- MySQL Server

### 2. Installation
```bash
npm install
```

### 3. Environment Setup
Create a `.env` file in the root (a template has been provided):
```env
DB_NAME=securepay_db
DB_USER=root
DB_PASSWORD=yourpassword
PEPPER_KEY=your_secret_pepper
JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=...
SMTP_PASS=...
```

### 4. Running the App
```bash
# Development mode with model syncing
node index.js
```

## 📡 API Endpoints

### Auth Routes (`/api/auth`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/register` | Register user & send OTP |
| `POST` | `/verify-otp` | Verify 6-digit code to activate account |
| `POST` | `/login` | Secure login, issues JWT & Cookies |
| `POST` | `/change-password` | Update password (history check, Auth req) |
| `GET` | `/me` | Get current user profile (Auth req) |

## 🛠️ Tech Stack
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MySQL (Sequelize ORM)
- **Validation**: Joi
- **Auth**: JWT, Bcrypt, Nodemailer
- **Security**: Helmet, Express-Rate-Limit, CORS, XSS-Clean, Cookie-Parser
