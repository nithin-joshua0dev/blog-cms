# Blog CMS

A full-stack React + Vite and Node.js/Express blogging application. Create, read, update and delete posts with a responsive interface.

## Live demo

[Launch Blog CMS](https://blog-cms-lilac-one.vercel.app) <---- Click on the link for deployed demo

Try creating, viewing, editing, and deleting posts directly in your browser. Use sample content only; each browser has its own demo workspace.

## Portfolio deployment

The frontend and backend share a Vercel Services deployment with /api routed to Express. Posts persist in PostgreSQL through Supabase's Data API. A random browser-generated token scopes every operation to an independent demo workspace; this is not authentication for real accounts. Do not enter private information. Clearing browser data loses your link to the workspace.

1. Create a dedicated Supabase project and run [database/schema.sql](database/schema.sql) in its SQL Editor.
2. In Vercel import this repository with root directory ./ and the Services preset.
3. Set SUPABASE_URL to the project URL and SUPABASE_SECRET_KEY to the project's server-only secret key. Never put the key in a VITE_ variable, browser source, or GitHub. The backend also supports the legacy service_role JWT key.
4. Deploy. Visit /api/health to check configuration and test create, refresh, edit, delete and separate-browser isolation on the live site.

Demo storage is bounded at 30 posts per workspace and 3000 total. For a public production service add proper account authentication, rate limits, abuse monitoring, and retention policies. Original sample data in backend/posts.json is preserved but is not imported to the public demo.

## Local development

Use Node.js 24 or later. Set up the database as above, then open two terminals:

```sh
cd backend
npm ci
# copy .env.example to .env and fill in the two values
node --env-file=.env server.js
```

```sh
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite. Its development proxy forwards /api to the backend.
