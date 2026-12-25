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

The deployment (COOK-46) also needs the Render deploy hook URL as the GitHub **secret** `RENDER_DEPLOY_HOOK_URL` (anyone who has it can trigger a deploy) and the public address as the GitHub **variable** `PRODUCTION_URL`.

## The first administrator

The image does not create it. Run `db:init` once against the production database, **before sharing the address**:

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
