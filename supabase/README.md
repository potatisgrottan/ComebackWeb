# Supabase Setup (Stage 2)

Follow these steps once to enable magic-link sign-in and private cloud sync.

## 1. Create a Supabase project
1. Go to [supabase.com](https://supabase.com) and create a free project (choose an EU region such as **Stockholm** `eu-north-1`).
2. Save the database password somewhere safe (it is not needed in this web app).

## 2. Create the table & Row-Level Security (RLS)
1. Open **SQL Editor** in your Supabase project.
2. Paste the contents of [`supabase/migrations/0001_init.sql`](migrations/0001_init.sql) and click **Run**.
3. This creates `public.comeback_state` with strict RLS so only your authenticated user (`auth.uid() = user_id`) can read or write your row.

## 3. Configure Authentication (Magic Link)
1. Open **Authentication → Sign In / Providers → Email** and make sure **Email** is enabled (default).
2. Open **Authentication → URL Configuration**:
   - Set **Site URL** to your Vercel production URL (e.g. `https://your-app.vercel.app`).
   - Under **Redirect URLs**, add:
     - `https://your-app.vercel.app`
     - `https://your-app.vercel.app/**`
     - `http://localhost:5173` (for local testing)
3. *(Optional)* Restrict sign-ups to yourself after signing in the first time: under **Authentication → Sign In / Providers → User Signups**, toggle off **Allow new users to sign up**.

## 4. Environment variables
Copy your **Project URL** and **anon / publishable key** from **Project Settings → API** (never use the `service_role` key in the frontend!).

- **Local dev:** copy `.env.example` to `.env.local` and fill in:
  ```env
  VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
  VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
  ```
- **Vercel:** open your Vercel project → **Settings → Environment Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then trigger a redeploy.
- **Vercel Build Settings:** switch Framework Preset to **Vite**, Build Command `npm run build`, Output Directory `dist` (also configured in `vercel.json`).

## 5. Migrate your existing local data
1. Open the app on your Android phone at your existing Vercel URL.
2. Make a quick JSON export under **Mer → Backup & integritet** just in case.
3. Open **Mer → Konto & molnsynk**, enter your email, and tap **Skicka magisk länk**.
4. Open the email on your phone and tap the login link.
5. Back in the app, review the **Migrera lokal data till ditt konto** summary card and tap **Migrera & aktivera synk**. Your local copy stays intact in `comeback-olle-v1` and a safety snapshot is saved in `comeback-olle-v1-safety-backup`.
