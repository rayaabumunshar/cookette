# Production settings and secrets

The image holds no settings. The host (Render) supplies them as environment variables, and the server exits at start with a list of anything missing or invalid ([env.ts](../backend/src/config/env.ts)).

| Variable | Secret | Production value |
|---|---|---|
| `MONGODB_URI` | **yes** | The Atlas `mongodb+srv://` address, with the database name. URL-encode special characters in the password (`@` is `%40`, `/` is `%2F`). |
| `JWT_SECRET` | **yes** | Random, at least 32 characters (command below). |
| `ADMIN_PASSWORD` | **yes** | Strong and unique. Needed only by `db:init`. |
| `ADMIN_EMAIL`, `ADMIN_DISPLAY_NAME` | no | The first administrator. Needed only by `db:init`. |
| `NODE_ENV` | no | `production` (already set in the image). |
| `SEED_DEMO_DATA` | no | `false`. |
| `JWT_EXPIRES_IN` | no | `7d` (default). |
| `BCRYPT_ROUNDS` | no | `10` (default). |
| `PORT` | no | Leave unset: the host sets it, otherwise 4000. |

Generate a `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Deployment

A push to `main` that passes every check in [ci.yml](../.github/workflows/ci.yml) calls Render's deploy hook, then waits until `/api/v1/health` answers with that commit in its `X-Commit` header. Waiting for a plain 200 would not work: Render keeps the old release serving until the new one is healthy.

### One-time setup

1. **MongoDB Atlas:** create a free cluster and a database user with a long password of letters and numbers. Under Network Access allow `0.0.0.0/0` (Render's free plan has no fixed address). Copy the `mongodb+srv://` address and put `cookette` as the database name, just before the `?`.
2. **Render:** New, then Web Service, then this repository.

   | Setting | Value |
   |---|---|
   | Branch | `main` |
   | Root Directory | `backend` |
   | Language / Runtime | Docker |
   | Dockerfile Path | `./Dockerfile` (it is relative to the root directory) |
   | Instance type | Free |
   | Health Check Path | `/api/v1/health` |
   | Auto-Deploy | **Off** (CI decides) |
   | Environment | `MONGODB_URI`, `JWT_SECRET`, `SEED_DEMO_DATA=false` |

   The first build fails if `main` does not have the backend yet. That is expected.
3. **GitHub** (repository Settings, then Secrets and variables, then Actions): add the **secret** `RENDER_DEPLOY_HOOK_URL` (from the service's Settings in Render; anyone who has it can deploy) and the **variable** `PRODUCTION_URL` (such as `https://name.onrender.com`, with no path).
4. **First administrator:** see below.
5. **Release:** open a pull request from `dev` into `main` and merge it. Watch the `deploy` job under Actions, then open `/api/docs` on the public address.

A free Render service sleeps after 15 idle minutes, so open it a few minutes before a demo.

## The first administrator

The image does not create it. Run `db:init` once against the production database, **before sharing the address**. In `backend/`, make a file `.env.production` (Git ignores it) with `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`, run this, then delete the file:

```bash
npx tsx --env-file=.env.production src/scripts/db-init.ts
```

- It only creates an account. If the email is already registered, nothing changes, and that account does **not** become an administrator.
- The app cannot change a password, so choose the final one before the first run.

## Checklist before going live

- [ ] No `.env` file is committed (only the `.env.example` files).
- [ ] `JWT_SECRET`, `ADMIN_PASSWORD` and the database password are new values, none copied from an example file.
- [ ] Secrets are only in Render, GitHub secrets and a password manager: not in Git, chat, Jira or screenshots.
- [ ] `SEED_DEMO_DATA` is `false`.

## If a secret leaks

| Secret | What to do |
|---|---|
| `JWT_SECRET` | Set a new one in Render and redeploy. Everyone has to log in again. |
| Database password | Change it in Atlas, update `MONGODB_URI` in Render, redeploy. |
| Deploy hook URL | Regenerate it in Render, update the GitHub secret. |

Deleting a secret from the latest commit is not enough: it stays in Git history, so replace the value.
