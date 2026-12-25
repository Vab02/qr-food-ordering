# Deployment Guide — QR Food Ordering System

This guide takes your finished app from localhost to production safely.

---

## 1. Run Automated Tests Locally

```bash
cd backend
mvn test
```

Tests run against an in-memory **H2** database (MySQL compatibility mode), so no live MySQL server is required.

---

## 2. Database Setup (Production MySQL)

1. Provision a managed MySQL 8 instance (for example: Railway, Aiven, PlanetScale-compatible MySQL, RDS, or your own server).
2. Run [`backend/sql/schema.sql`](../backend/sql/schema.sql) **once** to create the 4 tables (`food_item`, `restaurant_table`, `orders`, `order_item`).
3. Use a dedicated MySQL user with only the privileges needed on `qr_restaurant` (not `root`).
4. Enable SSL in `DB_URL` (replace `useSSL=false` with `sslMode=REQUIRED` if your host supports it).

---

## 3. Required Environment Variables (Backend)

| Variable | Example | Notes |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `prod` | Enables `ddl-auto=validate` and disables SQL logging |
| `PORT` | `8080` | Server port |
| `APP_FRONTEND_URL` | `https://menu.yourrestaurant.com` | Used for **QR links** and **CORS** |
| `DB_URL` | `jdbc:mysql://host:3306/qr_restaurant?serverTimezone=UTC` | Production JDBC URL |
| `DB_USERNAME` | `qr_app_user` | Non-root DB user |
| `DB_PASSWORD` | *(strong random secret)* | Never commit to Git |
| `KITCHEN_USERNAME` | `kitchen` | Kitchen login |
| `KITCHEN_PASSWORD` | *(strong random secret)* | Never commit to Git |
| `ADMIN_USERNAME` | `admin` | Admin login |
| `ADMIN_PASSWORD` | *(strong random secret)* | Never commit to Git |

---

## 4. Build & Deploy the Backend

### Option A: Executable JAR
```bash
cd backend
mvn -DskipTests package
java -jar target/qr-order-0.0.1-SNAPSHOT.jar
```

### Option B: Docker
Using [`backend/Dockerfile`](../backend/Dockerfile):
```bash
cd backend
docker build -t qr-order-backend .
docker run -p 8080:8080 \
  -e SPRING_PROFILES_ACTIVE=prod \
  -e APP_FRONTEND_URL=https://menu.yourrestaurant.com \
  -e DB_URL=... \
  -e DB_USERNAME=... \
  -e DB_PASSWORD=... \
  -e KITCHEN_USERNAME=kitchen \
  -e KITCHEN_PASSWORD=... \
  -e ADMIN_USERNAME=admin \
  -e ADMIN_PASSWORD=... \
  qr-order-backend
```

Verify with:
```bash
curl https://api.yourrestaurant.com/api/health
```

---

## 5. Build & Deploy the Frontend (React + Vite)

1. If frontend and backend are on **different domains**, set `VITE_API_BASE_URL` before building:
   ```bash
   cd frontend
   VITE_API_BASE_URL=https://api.yourrestaurant.com npm run build
   ```
2. Upload the generated `frontend/dist/` folder to Vercel, Netlify, Cloudflare Pages, or Nginx.
3. **Important (SPA routing):** configure your static host to serve `index.html` for unknown paths so refreshing `/menu?token=...`, `/track/...`, `/kitchen`, or `/admin` never returns `404`.
   - **Nginx example:**
     ```nginx
     location / {
         try_files $uri /index.html;
     }
     ```
   - **Netlify `_redirects`:** `/* /index.html 200`

---

## 6. Pre-Launch Checklist

- [ ] Strong unique passwords set for `DB_PASSWORD`, `KITCHEN_PASSWORD`, and `ADMIN_PASSWORD`
- [ ] Both frontend and backend served over **HTTPS**
- [ ] `APP_FRONTEND_URL` points to the real public HTTPS URL **before** printing table QR codes
- [ ] Test scanning a real printed QR code on an iPhone and Android phone
- [ ] Confirm `GET /api/admin/menu` returns `401` without login and `403` for the kitchen account
- [ ] Place one end-to-end test order and move it through `PREPARING` → `SERVED`
