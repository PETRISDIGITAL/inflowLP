# InFlow waitlist

Landing page and waitlist for InFlow, a study app. Static HTML plus Vercel Functions, with Supabase for storage.

```sh
npm ci
npm start               # http://localhost:4173, list kept in memory only
npm test
npm run check           # same check Vercel runs before publishing
npm run check:database  # tests the real database, reads .env.local
```

## Structure

- `public/`: page, privacy policy and assets
- `api/`: signup and cleanup functions
- `lib/`: validation, storage and confirmation email
- `supabase/migrations/`: database schema
- `tests/`, `scripts/`

Secrets live only in Vercel environment variables and in `.env.local`, which git ignores.
