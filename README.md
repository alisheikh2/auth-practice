# Auth Practice API

A secured Express API built for the FlyRank Backend Internship (Week 2, Assignment A4). It handles user sign up, log in, and log out via **Supabase Auth**, and protects specific routes with a reusable bearer-token middleware — no password handling or cryptography written by hand; Supabase is the Identity Provider for all of that.

## What this is

Previous assignments in this internship built an open task API — anyone who knew the URL could call it. This project is the opposite exercise: a small API where most routes are locked, and only a client holding a valid Supabase-issued JWT can open them. The five routes below implement the full sign up → log in → call a protected route → log out flow.

## Setup

1. Create a free project at [supabase.com](https://supabase.com) (no card required).
2. In your Supabase Dashboard, go to **Project Settings → API** and copy your **Project URL** and **anon public** key. Never use the `service_role` key here — it bypasses all security.
3. In **Authentication → Sign In / Providers → Email**, turn **Confirm email** off for local testing, so a fresh signup can log in immediately.
4. Copy `.env.example` to `.env` and fill in your values:
   ```
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_KEY=your-anon-key
   PORT=3000
   ```
5. Install dependencies:
   ```bash
   npm install
   ```

## Run

```bash
npm start
```

The server logs `Server running and connected to Supabase` and listens on `http://localhost:3000`. Interactive docs are at `http://localhost:3000/docs`.

## API reference

| Method | Endpoint | Auth required | Purpose | Success | Errors |
|---|---|---|---|---|---|
| POST | `/auth/signup` | No | Create a new account | 201 | 400 |
| POST | `/auth/login` | No | Authenticate, receive a JWT | 200 | 400, 401 |
| POST | `/auth/logout` | Yes (Bearer) | End the current session | 204 | 401 |
| GET | `/public/info` | No | Open, unprotected data | 200 | — |
| GET | `/protected/profile` | Yes (Bearer) | Read the logged-in user's own profile | 200 | 401 |
| GET | `/protected/dashboard` | Yes (Bearer) | A second route guarded by the same middleware | 200 | 401 |
| GET | `/docs` | No | Interactive Swagger UI | 200 | — |

Protected routes expect `Authorization: Bearer <access_token>`. A missing, malformed, or invalid/expired token returns `401` with a JSON `error` message.

## Trying it with curl

```bash
# Sign up
curl -i -X POST http://localhost:3000/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Log in — copy the access_token from the response
curl -i -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Call a protected route with that token
curl -i http://localhost:3000/protected/profile \
  -H "Authorization: Bearer <PASTE_ACCESS_TOKEN_HERE>"

# Log out with the same token
curl -i -X POST http://localhost:3000/auth/logout \
  -H "Authorization: Bearer <PASTE_ACCESS_TOKEN_HERE>"
```

Changing even one character of the token before the `/protected/profile` call returns `401 { "error": "Invalid or expired token" }`.

## Trying it in Swagger UI

1. Open `http://localhost:3000/docs`.
2. Log in via `POST /auth/login` using "Try it out", and copy the `access_token` from the response.
3. Click the **Authorize** padlock at the top, paste the token, and confirm.
4. Run **Try it out** on `GET /protected/profile` — no curl needed.

![Swagger UI with bearer auth](screenshots/swagger-auth.png)

## Architecture notes

- `supabaseClient.js` creates one shared Supabase client from `SUPABASE_URL`/`SUPABASE_KEY`, plus a `signOutWithToken()` helper. Because the server is stateless (it never stores a session), logging out builds a short-lived client scoped to that one request's token via the `Authorization` header, then signs out with it — the normal `supabase.auth.signOut()` only signs out whatever session a client already has stored locally, which doesn't exist on a server handling many users.
- `middleware/requireAuth.js` is the single reusable guard: it extracts the bearer token, verifies it with `supabase.auth.getUser(token)` (a real network call to Supabase), and attaches `req.user` before calling `next()`. Both `/protected/profile` and `/protected/dashboard` use it with no duplicated auth code.
- Supabase access tokens are stateless JWTs: signing out revokes the *refresh* token, but the access token already issued stays valid until it expires (Supabase's own docs note this). A token used right after logout will still pass verification until it naturally expires.

## Security

- No password is ever stored or hashed by this project — Supabase Auth owns all of that.
- `.env` holds the real Supabase keys and is git-ignored; `.env.example` is committed with placeholder values only.
- Only the `anon` key is used here, never `service_role`.

## AI vs me

*(To be completed if the optional Stage 7 bonus is attempted — prompt an AI to build the same secured API, run it against the Stage 3/4 checkpoints, and compare token-extraction handling, security flaws, and prompt gaps here.)*
