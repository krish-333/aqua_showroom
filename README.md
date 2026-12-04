# Aqua Ceramics — Vercel showroom demo

## Local preview
Install Node.js 20 or newer. Run `npm ci`, then `npm run dev` and visit http://localhost:3000. The build serves Three.js and Meshoptimizer locally. WebGL is required for the walkthrough, while the catalogue and cart can run without it. Run `npm test` for backend validation tests.

## GitHub + Vercel
1. Create a GitHub repository and upload the CONTENTS of this folder (package.json and vercel.json must be at repository root).
2. In Vercel select Add New > Project and import the repository.
3. Framework preset: Other. Root directory: repository root. Output directory: public. No build command is needed. Deploy.
4. Open the deployment URL. The catalogue and order endpoints are serverless functions under /api.

## Optional persistent orders
Create a Supabase project. Run schema.sql in its SQL editor. In Vercel project Settings > Environment Variables add SUPABASE_URL (project URL) and SUPABASE_SERVICE_ROLE_KEY (server-only service role key). Redeploy. Never commit the key or expose it in browser code. For local use, set those variables in your shell before running npm run dev. Orders are stored in public.orders, visible in the Supabase table editor. Without credentials the demo returns an explicitly non-persistent confirmation. Use fictitious delivery details during demos.

## Catalogue and assets

The showroom includes six Jaquar fixtures across the sanitaryware, fittings, and spa suites. See [asset status](ASSET-STATUS.md) for their original attachments and the outstanding categories. The API and order validator read `lib/catalog.js`. Keep `lib/products.json` in sync when updating the sample catalogue. Each catalogue ID maps to a GLB in `public/models/`. Prices are illustrative.

Use WASD or arrow keys to walk and drag to look. The four on-screen controls work with touch. Tap a fixture or its label to open its detail page. The cart is stored in the browser. Checkout simulates an order.

## Limitations
No real payment, admin authentication, stock reservation, delivery calculation, or production abuse protection. Razorpay integration needs merchant credentials, verified server-side payment signatures and webhooks. Do not accept real orders with this demo. Vercel deployment and browser rendering require verification. Vercel Hobby is intended for personal non-commercial use; choose an appropriate plan for client/commercial hosting.
