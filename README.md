# ELORA Clothing - MERN store

## 1. Backend
cd server && cp .env.example .env   # set MONGO_URI and JWT_SECRET
npm install && npm run dev          # http://localhost:5000

## 2. Frontend
cd client && npm install && npm run dev   # http://localhost:5173  (proxies /api to :5000)

## 3. Try it
1. Open /seller/login -> "Create a store" -> add products in the Products tab.
2. Open "View storefront" (/shop/<your-slug>) in a private window and place an order.
3. Back in the dashboard: Orders (change status) and Analytics.

Production: set VITE_API_URL in client (e.g. https://api.example.com/api) and CLIENT_URL in server/.env.
