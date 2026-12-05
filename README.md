# PullUp (Phase 2)

    npm install
    npm run dev        # http://localhost:3000, sample data, no keys needed

## Connect the shared backend
1. Create a Supabase project and run `supabase/schema.sql` once in the SQL editor.
2. Authentication > Sign In / Providers: enable anonymous sign-ins (and CAPTCHA, to slow bots).
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key. Restart.

## Outside services (all keyless)
- Map: OpenFreeMap. Routing: routing.openstreetmap.de (light, non-commercial use). Weather: Open-Meteo (free tier is non-commercial).
- Keep the map attribution button; OpenStreetMap requires it.
- No Gemini: its API terms bar apps likely to be used by under-18s. The rules live in `lib/intel.ts`.

## Before real students use it
- Deals, prices, categories, soundtracks, peak hours, bus stop walk times and coordinates are samples. Confirm them.
- Check bus routes against current schedules; no live departures are shown.
- Add a privacy policy, parental/age handling, and a way to report or block users and remove Squad Drop messages.
- Anyone can check in from anywhere and pick any school, so leaderboards can be gamed.
