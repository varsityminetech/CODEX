# Kooj Ticketing

A Next.js 14 (App Router) starter for the Kooj Ticketing platform with TypeScript, Tailwind CSS, shadcn/ui, Supabase, and Razorpay integration points.

## Tech stack
- **Next.js 14 + App Router** with TypeScript.
- **Tailwind CSS** with shadcn/ui primitives for UI scaffolding.
- **Supabase** client/admin accessors for data storage and server actions.
- **Razorpay** payment order creation (webhook handling TBD).
- **PWA basics** with manifest + service worker for lightweight offline support of the check-in page.

## Folder structure
- `app/` – App Router pages and route handlers (API endpoints under `app/api`).
- `components/` – Shared UI (shadcn/ui) and layout shells.
- `lib/` – Environment guards, Supabase helpers, payments, tickets, WhatsApp stub, and HTTP utilities.
- `types/` – Shared TypeScript models for database entities.
- `public/` – Static assets, PWA manifest, icons, and service worker.

## Environment setup
1. Copy `.env.example` to `.env.local` and fill values:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
   - `WHATSAPP_API_TOKEN`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) to view the app.

> Note: If your npm registry requires authentication, set the correct registry or credentials before installing dependencies. The project targets the public npm registry by default.

## High-level flows
- **Organizer event management**: Organizer-scoped APIs under `/api/organizers/events` with ticket-type creation and stats. The dashboard UI lives at `/organizer` and `/organizer/events/[id]`.
- **Checkout**: Public checkout endpoint `/api/public/checkout/create-order` validates availability, creates pending orders/order items, and initiates a Razorpay order.
- **Payment**: Razorpay order creation is wired; webhook confirmation and final status updates are pending.
- **Ticket issuance & delivery**: Ticket PDFs generated via `/api/tickets/[id]/pdf` and WhatsApp delivery stub at `/api/tickets/[id]/send-whatsapp`.
- **Check-in**: `/check-in` uses QR scanning and `/api/check-in/scan` to validate and mark tickets as checked in, with offline-friendly messaging via the service worker.

## Scripts
- `npm run dev` – Start the development server.
- `npm run build` – Build the production bundle.
- `npm run lint` – Lint the codebase.

## Version control
- Work on feature branches branched from `work`, then open pull requests for review.
- Keep commits scoped and descriptive; prefer small commits that map to discrete changes (e.g., docs updates, route additions).
- After installing dependencies locally, commit the generated `package-lock.json` to keep installs reproducible.
- If your Git UI only shows an older `main` branch, confirm the active branch and recent commits via CLI:
  - `git branch -vv` to see the current branch and its upstream.
  - `git log --oneline --decorate --graph -20` to view the latest commits.
  - `git fetch origin` to pull down any remote updates if `main` looks stale.
