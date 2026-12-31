# Vercel + Supabase Deployment Guide

Everything in **Our Little Universe** connects through one central environment hub (`src/lib/envConfig.ts` & `.env.example`). Firebase has been completely removed.

## 1. Set up Supabase (2 minutes)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the full contents of **`supabase/schema.sql`**, and click **Run**.
   - This creates all tables (`site_settings`, `scenes`, `memories`, `media_assets`, `audio_tracks`, `couple_bucket_list`, `love_reasons`, `quiz_questions`, `wish_lanterns`, `bouquet_notes`, `time_capsule_messages`, `notifications`, `site_versions`, `admin_users`).
   - Creates public Storage buckets **`universe-media`** and **`universe-audio`**.
   - Enables **Row Level Security** & **Realtime live updates**.
   - Seeds your exact dates (`31 July 2023`, `18 April` online Nikah, `1st–7th` meetups, `16–18 Nov BWP`, `12 Aug 2026`, Murree, late nights, 2027 promises).
3. Go to **Authentication → Users → Add user**:
   - Email: `admin@am.com`
   - Password: *(set your chosen password here)*
   - Enable **Auto Confirm User** and click **Create user**.

## 2. Deploy on Vercel (2 minutes)
1. Push this project to GitHub and import it into [vercel.com](https://vercel.com).
2. Vercel automatically detects Vite and uses `vercel.json` for SPA routes, PWA Service Worker caching, and security headers.
3. Add these **Environment Variables** in Vercel → **Project Settings → Environment Variables**:
   - `VITE_SUPABASE_URL` — from Supabase → Project Settings → API
   - `VITE_SUPABASE_ANON_KEY` — from Supabase → Project Settings → API
   - `VITE_GOOGLE_MAPS_API_KEY` — from Google Cloud Console (restrict to `https://your-app.vercel.app/*`)
   - `VITE_ADMIN_EMAIL` — `admin@am.com`
   - Optional: `VITE_ENABLE_PASSCODE`, `VITE_PASSCODE_VALUE`, `VITE_COUNTDOWN_TARGET`, `VITE_TIME_CAPSULE_DATE`, `VITE_APP_URL`
4. Click **Deploy**.

## 3. Instant Live Updates & PWA
- Open `https://your-app.vercel.app/#/admin` and sign in with `admin@am.com`.
- Every photo, video, voice note, meetup date, letter update, or love notification you save goes live immediately across connected browsers via Supabase Realtime.
- On mobile (Android Chrome / iOS Safari), tap **Install App** inside the app to add **Our Little Universe** to the home screen.
