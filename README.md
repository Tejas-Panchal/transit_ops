# TransitOps — Smart Transport Operations Platform

## Prerequisites

- Node.js 18+
- npm 9+

## Quick Start

```bash
# Server
cd server
npm install
npm run seed     # creates DB + seed data
npm run dev      # starts on :5000

# Client (separate terminal)
cd client
npm install
npm run dev      # starts on :5173, proxies /api to :5000
```

## Default Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@transitops.com | admin123 |
| Fleet Manager | fleet@transitops.com | fleet123 |
| Driver | driver@transitops.com | driver123 |
| Safety Officer | safety@transitops.com | safety123 |
| Financial Analyst | finance@transitops.com | finance123 |

## Environment

No `.env` required — JWT secret defaults to `transitops-secret-key`, SQLite stores at `server/transitops.db`.
