# Cravi

AI-powered menu recommendations. Diners scan a table QR code, answer a 1-minute taste quiz, and get the dishes they're most likely to love. After the meal they rate what they ate, and the next picks get better.

One codebase (Expo + React Native) runs as the QR-code web app and as the iOS and Android app.

## Run it

```bash
npm install
npm run web        # opens in your browser
npm start          # then scan the QR code with the Expo Go app on your phone
```

A restaurant's QR code points to `/r/<restaurant-slug>?table=<number>`, for example `/r/juniper-ash?table=12`.

## Where things live

| Path | What it is |
| --- | --- |
| `src/app/` | Screens. Every file is a route (Expo Router). |
| `src/app/r/[slug]/` | Restaurant flow: landing, menu and picks, dish details, My order, rating |
| `src/app/quiz.tsx` | Taste quiz |
| `src/lib/recommend.ts` | Recommendation engine: allergy and diet rules first, then scoring |
| `src/data/restaurants.ts` | Sample restaurants and menus (moves to the database later) |
| `src/state/store.tsx` | App state: saved on the device, and synced to the account when signed in |
| `src/lib/api.ts`, `src/lib/supabase.ts` | Database and sign-in (Supabase) |
| `supabase/setup.sql` | Full database setup: tables, access rules, sample menus |
| `src/components/ui.tsx` | Shared buttons, chips and layout |

## Database setup (once)

Paste `supabase/setup.sql` into Supabase > SQL Editor and press Run. It is safe to run again.
To change the sample menus, edit `src/data/restaurants.ts`, then regenerate the seed:

```bash
node --experimental-strip-types scripts/make-seed.ts > supabase/seed.sql
```

## Safety rule

Allergy and diet filtering is plain code in `hardConflict()`, never AI. A dish that conflicts with a diner's restrictions is never recommended.

## Build status

- [x] QR landing page per restaurant
- [x] Taste quiz and profile summary
- [x] Ranked picks with reasons, mood filters, allergy filtering
- [x] My order, rating, food history, learning from ratings
- [x] Accounts and cloud sync (Supabase): email code sign-in, 18+ confirmation, guest data moves into the account
- [ ] AI menu parsing and ranking (Claude API)
- [ ] Group mode
- [ ] In-app QR scanner, then App Store and Play Store release
