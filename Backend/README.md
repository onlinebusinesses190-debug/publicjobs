# M-Pesa Backend

This folder is the standalone Express backend for Render.

## Render setup

1. Create a new Render **Web Service**.
2. Connect this repository.
3. Set **Root Directory** to `Backend`.
4. Set **Runtime** to `Node`.
5. Set **Build Command** to `npm install`.
6. Set **Start Command** to `npm start`.
7. Add the environment variables from `.env.example` in Render.
8. Deploy and verify `https://your-service.onrender.com/health`.

Use `https://your-service.onrender.com/api/ratiba/callback` as `MPESA_CALLBACK_URL`.

## Local run

```powershell
cd Backend
npm install
npm start
```

## Endpoints

- `GET /health`
- `POST /api/mpesa/subscribe`
- `POST /api/ratiba/callback`
