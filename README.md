# Aqua Ceramics — Vercel showroom demo

## Local preview
Install Node.js 20 or newer. Run `npm run dev` and visit http://localhost:3000. No npm dependencies are needed. Three.js is loaded from a CDN, so internet and WebGL are required. Run `npm test` for backend validation tests.

## GitHub + Vercel
1. Create a GitHub repository and upload the CONTENTS of this folder (package.json and vercel.json must be at repository root).
2. In Vercel select Add New > Project and import the repository.
3. Framework preset: Other. Root directory: repository root. Output directory: public. No build command is needed. Deploy.
4. Open the deployment URL. The catalogue and order endpoints are serverless functions under /api.

## Optional persistent orders
Create a Supabase project. Run schema.sql in its SQL editor. In Vercel project Settings > Environment Variables add SUPABASE_URL (project URL) and SUPABASE_SERVICE_ROLE_KEY (server-only service role key). Redeploy. Never commit the key or expose it in browser code. For local use, set those variables in your shell before running npm run dev. Orders are stored in public.orders, visible in the Supabase table editor. Without credentials the demo returns an explicitly non-persistent confirmation. Use fictitious delivery details during demos.

## Catalogue and assets
Edit lib/products.json to change the sample catalogue. The renderer generates illustrative ceramic models procedurally. It does not yet load external GLB files. For production, store product photos and optimized GLBs in object storage and migrate the catalogue to PostgreSQL; add a GLTFLoader and admin upload workflow. The sample products/prices are not verified retailer data.

## Limitations
No real payment, admin authentication, stock reservation, delivery calculation, or production abuse protection. Razorpay integration needs merchant credentials, verified server-side payment signatures and webhooks. Do not accept real orders with this demo. Vercel deployment and browser rendering require verification. Vercel Hobby is intended for personal non-commercial use; choose an appropriate plan for client/commercial hosting.

## Expanded concept demo
21 display fixtures covering 17 bath categories plus a lighting example (four sanitaryware subtypes). Use collection selector to jump to a fixture. All models are illustrative, not manufacturer assets. See ASSET-STATUS.md. Browser and hosted deployment not verified. Deploy from root using `vercel --prod`; checkout is simulated. Existing Supabase integration is optional.