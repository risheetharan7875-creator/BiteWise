# BiteWise Deployment Guide

Status: **Written**. Deployment is **Planned**. No Cloudflare project, deployment URL or production environment exists yet.  
Last reviewed: 2026-12-01

This guide describes how to configure and release BiteWise using the confirmed free-tier stack: GitHub, Firebase Spark, Cloudflare Pages and Cloudflare Pages Functions.

## 1. Deployment principles

- Use GitHub as the source repository.
- Connect Cloudflare Pages to the repository.
- Use build command `npm run build`.
- Use output directory `dist`.
- Keep Cloudflare Pages Functions at root-level `/functions`.
- Use a free `pages.dev` subdomain.
- Keep Gemini key only as an encrypted Cloudflare secret.
- Publish Firestore rules before production use.
- Do not record a deployment URL until a real deployment exists.

## 2. Environments

| Environment | Source | Purpose | Status |
|---|---|---|---|
| Local | Working copy | Development and manual testing | Planned |
| Preview | Feature branch or non-production branch | Cloudflare integration testing | Planned, not configured |
| Production | `main` branch | Public hackathon demo | Planned, not configured |

Use separate Firebase authorised domains for local, preview and production as needed. Preview domains may change, so confirm the exact `pages.dev` preview pattern during setup.

## 3. Prerequisites

### 3.1 Accounts

| Account | Requirement | Status |
|---|---|---|
| GitHub | Repository access and push permission | Remote exists |
| Firebase | Project on Spark plan | Not created/configured |
| Google AI Studio | Gemini API access | Not configured |
| Cloudflare | Pages access | Not configured |

### 3.2 Local tools

Planned requirements once implementation begins:

- Node.js LTS.
- npm.
- Git.
- Firebase CLI for emulator/rules work if used.
- Cloudflare Wrangler if local Functions testing is used.

 Versions should be pinned in documentation after the first successful setup.

### 3.3 Configuration placeholders

Use placeholders only:

| Placeholder | Meaning |
|---|---|
| `<FIREBASE_PROJECT_ID>` | Firebase project identifier |
| `<FIREBASE_WEB_API_KEY_PUBLIC_CONFIG>` | Firebase web config value; public by design |
| `<FIREBASE_AUTH_DOMAIN>` | Firebase auth domain |
| `<GEMINI_MODEL_NAME>` | Configured Gemini model |
| `<PAGES_PROJECT_NAME>` | Cloudflare Pages project name |
| `<PRODUCTION_URL>` | Actual deployment URL after creation |
| `<PREVIEW_URL>` | Actual preview URL after creation |

Never replace `GEMINI_API_KEY` with a literal value in docs or source.

## 4. Firebase setup

### 4.1 Create project

1. Create a Firebase project on the Spark plan.
2. Add a Web app to the project.
3. Copy the web app configuration into the planned frontend environment example.
4. Do not place service account private keys in the frontend.

### 4.2 Authentication

Enable:

- Email/password sign-in.
- Google sign-in.
- Password reset flow.

Optional:

- Email verification.

Configure authorised domains:

- `localhost`
- Cloudflare preview domain(s) if used
- `<PRODUCTION_URL>` after deployment

### 4.3 Firestore

1. Create a Firestore database in production mode.
2. Choose a region appropriate for the project.
3. Publish `firestore.rules` after reviewing UID ownership rules.
4. Apply `firestore.indexes.json` when indexes exist.
5. Verify rules with the Firebase emulator before production release.

Firestore rules must ensure users access only `users/{uid}` records and cannot write public catalogues.

### 4.4 Seed catalogues

Planned seed data:

- Food reference catalogue derived from MyFCD/USDA where legally and practically available.
- Manually maintained grocery estimate catalogue.
- Built-in fallback recipe dataset.

Each catalogue record must include source metadata and last-updated dates where available. Do not claim live pricing.

## 5. Gemini setup

1. Create a Gemini API key through Google AI Studio.
2. Select a currently available model suitable for the free tier.
3. Store the model name in backend configuration as `<GEMINI_MODEL_NAME>`.
4. Add the API key as Cloudflare Pages secret named `GEMINI_API_KEY`.
5. Do not add the key to `.env`, `VITE_` variables, source code or GitHub.
6. Test fallback behaviour by simulating quota/timeout/invalid JSON.

Model availability can change. The backend must read the model name from configuration instead of hardcoding a fragile assumption.

## 6. Cloudflare setup

### 6.1 Create Pages project

1. In Cloudflare Pages, create a new project.
2. Connect the GitHub repository.
3. Set production branch to `main`.
4. Set build command: `npm run build`.
5. Set build output directory: `dist`.
6. Confirm root-level `functions` directory is detected.
7. Record the generated `<PRODUCTION_URL>` only after deployment.

### 6.2 Environment variables and secrets

| Name | Type | Location | Status |
|---|---|---|---|
| `GEMINI_API_KEY` | Secret | Cloudflare Pages encrypted secret | Planned |
| `GEMINI_MODEL_NAME` | Variable | Cloudflare Pages environment variable | Planned |
| Firebase web config values | Public config | Frontend environment configuration | Planned |
| `FIREBASE_PROJECT_ID` | Config | Backend env if needed for token verification | Planned |

Never place `GEMINI_API_KEY` in a `VITE_` variable.

### 6.3 SPA route refresh

React Router routes must work on direct refresh.

Planned file: `public/_redirects`

```text
/*  /index.html  200
```

After deployment, verify direct refresh of:

- `/dashboard`
- `/recipes`
- `/budget`
- `/nutrition`
- `/meal-planner`
- `/student-mode`
- `/cook/<test-recipe-id>`

## 7. Local development configuration

Once implementation exists:

1. Clone the repository.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to a local environment file.
4. Fill public Firebase web config placeholders.
5. Never add private secrets to the local frontend file.
6. Start the Vite dev server using the project script.
7. Run API functions locally using the chosen Cloudflare tooling if available.

Exact script names should be confirmed when `package.json` is created.

## 8. Release workflow

### 8.1 Pre-release

1. Review Git status and ensure no secrets are staged.
2. Run available tests.
3. Run TypeScript check.
4. Run production build.
5. Update documentation status labels.
6. Verify Firestore rules target the correct project.
7. Confirm Cloudflare secret is configured for the target environment.

### 8.2 Deploy

1. Merge reviewed changes into `main`.
2. Push to GitHub.
3. Cloudflare Pages builds and deploys automatically.
4. Confirm the build command and output directory in Cloudflare logs.
5. Record the real deployment URL after a successful deployment.

### 8.3 Post-deploy verification

Smoke test:

- Home page loads.
- Login/signup page loads.
- Guest mode works.
- Health endpoint returns safe status.
- Recipe generation works or fallback is clearly labelled.
- Budget and meal planner pages load with empty states.
- Nutrition tracking page loads.
- Student mode loads.
- Cook With Me opens from a recipe.
- Dashboard aggregates real data without fake charts.
- Direct route refresh works.
- Google sign-in works if credentials are configured.
- Firestore private records are owner-only.
- No secrets appear in browser bundle or page source.

## 9. Rollback

### 9.1 Application rollback

1. Identify the previous successful Cloudflare deployment.
2. Roll back to that deployment from Cloudflare Pages, or revert the Git commit and allow a new build.
3. Verify the restored version with smoke tests.

### 9.2 Configuration rollback

- If a Gemini configuration causes failures, revert `GEMINI_MODEL_NAME`.
- If a secret is exposed, revoke and rotate it immediately.
- If Firestore rules cause access problems, publish the previous known-good rules.
- If indexes break queries, remove or correct them and redeploy.

### 9.3 Data rollback

Avoid destructive data operations. If a migration caused issues:

1. Stop further writes where possible.
2. Preserve local guest data if still available.
3. Restore from a manual Firestore export if one exists.
4. Document affected records.
5. Fix migration logic before retrying.

## 10. Deployment checklist

Do not mark complete until verified.

- [ ] GitHub repository connected to Cloudflare Pages.
- [ ] Production branch set to `main`.
- [ ] Build command `npm run build` configured.
- [ ] Output directory `dist` configured.
- [ ] Root `/functions` directory detected.
- [ ] `public/_redirects` present and route refresh verified.
- [ ] Firebase web config configured.
- [ ] Email/password auth enabled.
- [ ] Google auth enabled.
- [ ] Firestore created.
- [ ] Firestore rules published.
- [ ] Firestore indexes applied.
- [ ] Gemini secret configured.
- [ ] Gemini model configured.
- [ ] Frontend bundle contains no private secrets.
- [ ] Production smoke tests passed.
- [ ] Real deployment URL recorded.
- [ ] Known limitations documented.

## 11. Post-deploy monitoring

For the MVP:

- Check Cloudflare build/deploy logs after releases.
- Check function error responses during smoke tests.
- Check Firebase Auth console for configuration errors.
- Check Firestore rules errors reported by the client.
- Monitor Gemini/fallback usage manually during demos.
- Record any incident in documentation.

Deferred:

- Automated alerts.
- Long-term analytics.
- Uptime monitoring service.

## 12. Free-tier limitations

- Firebase Spark quotas can pause usage when exceeded.
- Cloudflare Pages Functions have execution and CPU limits.
- Gemini free quota can be exhausted; fallback is required.
- In-memory rate limits are not globally consistent.
- No custom domain is assumed.
- No automated Firestore backups are assumed.
- Preview deployments may require separate configuration/secrets.

## 13. Deployment evidence log

No deployment has been performed. Use this template after release.

| Field | Value |
|---|---|
| Deployment date | `<date>` |
| Git commit | `<commit-sha>` |
| Cloudflare project | `<PAGES_PROJECT_NAME>` |
| Production URL | `<PRODUCTION_URL>` |
| Build result | `<pass/fail>` |
| Smoke test result | `<pass/fail>` |
| Firestore rules published | `<yes/no>` |
| Gemini secret configured | `<yes/no>` |
| Known issues | `<notes>` |
