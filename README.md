# InFlow waitlist

Landing page and waitlist for InFlow, a study app. React and Vite, plus Vercel Functions, with Supabase for storage.

```sh
npm ci
npm start               # builds and serves http://localhost:4173, list kept in memory only
npm test
npm run build           # what Vercel runs: builds dist/, then checks it
npm run check           # checks an existing dist/
npm run check:database  # tests the real database, reads .env.local
```

## Structure

- `index.html`, `privacy.html`: the two pages, with title and link preview
- `src/`: React components, texts in English, Portuguese and Spanish, and styles
- `public/assets/`: fonts and images, published as they are
- `dist/`: build output, the only folder that goes live
- `api/`: signup and cleanup functions
- `lib/`: validation, storage and confirmation email
- `supabase/migrations/`: database schema
- `tests/`, `scripts/`

Secrets live only in Vercel environment variables and in `.env.local`, which git ignores. The build never reads them into the browser code.
