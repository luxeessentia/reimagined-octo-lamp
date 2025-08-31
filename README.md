# Luxe Essentials — Scaffold

## What you have
- Single `product.html` template + `products.json` (scalable to 200+ products)
- Promo banner (sticky) loaded via partials/header.html
- Shop, Cart, Reviews, About, FAQ, Contact, Login, Register, Orders, Returns
- Serverless APIs:
  - `/api/create-checkout-session.js` (Stripe — uses STRIPE_SECRET_KEY from env)
  - `/api/reviews.js` (simple file-backed demo; use Supabase for production)
- Demo products (10) with Unsplash images in `products.json`

## How to run locally
1. `cd luxe-essentials`
2. (optional) `npm install` to get `serve` and `stripe` (for local testing of serverless functions you need a node server).
3. For quick static preview: `npx serve .` then open http://localhost:5000
4. Deploy to Vercel: push to GitHub, then import repo in Vercel.
5. Set env var in Vercel: `STRIPE_SECRET_KEY = sk_test_...`

## Replacing demo products with your 200 products
- Edit `products.json` and add items with same schema:
  - id, title, slug, price_cents, currency, images (array of URLs), category, colors, sizes, description, on_sale, sold
- Images can be local (assets/images/...) or remote (Unsplash or your uploaded images)
- No need to add product HTML files — product.html reads `?id=...` and renders dynamically.

## Reviews persistence
- The demo `/api/reviews` writes to `data/reviews.json`. On Vercel serverless this file is ephemeral.
- For persistent reviews use Supabase or another DB and update `api/reviews.js` accordingly.

