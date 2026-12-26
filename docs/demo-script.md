# Demo script and end-to-end check

Server: `https://cookette.onrender.com` · API docs: `https://cookette.onrender.com/api/docs`

## 1. Before the demo

- [ ] Open `https://cookette.onrender.com/api/v1/health` a few minutes early. The free server sleeps after 15 idle minutes. Expect `{"status":"ok","db":"up"}`.
- [ ] Phones charged, on the internet, with the release APK installed.
- [ ] Accounts ready: the administrator and two normal users. Keep passwords out of this file and off the screen.
- [ ] At least three published recipes (the production database starts empty), one of them a throwaway for the admin to remove.
- [ ] A TikTok (or other) link ready to share, with that app installed on the phone.
- [ ] Browser tabs open for the evidence in section 4.

## 2. End-to-end check

Write **Pass** or **Fail**, then the date and tester. "User" is a normal account. The administrator can do everything a user can, plus FR-13.

| FR | Do this in the app | API call (`/api/v1`) | Database effect | You should see | User | Admin |
|---|---|---|---|---|---|---|
| 01 Register | Create an account: name, email, password twice | `POST /auth/register` | new `users` and `sessions` documents | the app opens, logged in | Pass, 26 Dec, Raya | n/a (seeded) |
| 02 Log in | Log in | `POST /auth/login` | new `sessions` document | My Recipes | | Pass, 26 Dec, Raya |
| 03 Log out | Account, Log out, confirm | `POST /auth/logout` | session revoked | the Log in screen | Pass, 26 Dec, Raya | |
| 04 Create recipe | Add a recipe | `POST /recipes` | new `recipes` document, `PRIVATE` | it appears in My Recipes | Pass, 26 Dec, Raya | |
| 05 View recipes | Open My Recipes, tap one | `GET /recipes`, `GET /recipes/:id` | none | only your own recipes | | |
| 06 Edit recipe | Edit recipe, change the title, save | `PATCH /recipes/:id` | document updated | "Changes saved" | | |
| 07 Delete recipe | Delete recipe, confirm | `DELETE /recipes/:id` | recipe and its `savedrecipes` rows removed | "Recipe deleted" | | |
| 08 Publish | Publish to community, add a story | `PATCH /recipes/:id/publish` | `PUBLISHED`, `publishedAt`, `caption` | "Shared with the community" | Pass, 26 Dec, Raya | |
| 09 Save recipe | Open another user's post, Save recipe | `POST /saved-recipes` | new `savedrecipes` document | "Saved ✓" | | |
| 10 Import link | Share a link to Cookette, Save to Cookette | `POST /imported-links` | new `importedlinks` document | "Saved to Cookette", listed in Links | | |
| 11 Browse community | Open Community | `GET /community/recipes` | none | published recipes, newest first | Pass, 26 Dec, Raya | |
| 12 Search | Type a title or ingredient, then `.*` | `GET /community/recipes?q=` | none | matches, then "No matches" | | |
| 13 Moderate | Moderate tab, Remove, confirm | `DELETE /admin/recipes/:id` | recipe and its `savedrecipes` rows removed | "Recipe removed"; users have no Moderate tab | n/a | |
| 14 View saved | Open Saved | `GET /saved-recipes` | none | the saved recipes | | |
| 15 Remove saved | Remove from Saved, confirm | `DELETE /saved-recipes/:recipeId` | only the `savedrecipes` row removed | gone from Saved, still in Community | | |

Also check: close the app and reopen it, and you are still logged in.

Database effects can be shown in Atlas under Data Explorer.

## 3. Demo flow (about 11 minutes)

| Minutes | Who | Show |
|---|---|---|
| 0–1 | Raya | What Cookette is, the two actors, the architecture: app, REST API, MongoDB |
| 1–4 | Raya | Register, create, edit, publish with a story |
| 4–6:30 | Jumana | Community, search, log in as admin, remove the throwaway recipe |
| 6:30–9 | Sarah | Save, view and remove a saved recipe; share a TikTok link into Cookette |
| 9–11 | Jumana, Sarah | CI and deployment (Jumana); Docker and the Repository and Adapter patterns (Sarah) |

## 4. Evidence

- [ ] Jira velocity chart and sprint reports
- [ ] GitHub Insights, Contributors graph
- [ ] GitHub Actions run history, with passing tests and the `deploy` job
- [ ] Swagger page
- [ ] GitHub release `v1.0.0` with the APK attached
- [ ] [Design patterns](design-patterns.md)

## 5. If something fails

| Problem | Do this |
|---|---|
| First request is slow or errors | The server is waking up. Wait a minute and try again. |
| Venue Wi-Fi is bad | Use mobile data. The release app works on any network. |
| Render or Atlas is down | On a laptop run `docker compose up --build -d`, then `npx expo start --dev-client` in `mobile/`, and use the development app. Phone and laptop must share a Wi-Fi marked Private, with the laptop's address in `mobile/.env`. See [running locally](docker-run-reset.md). |
| Sharing from TikTok fails | Paste the link on the Links tab and tap Save link. |
