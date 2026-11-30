# GoBit — Master engineering handover
**Checkpoint:** 28 November 2026 | Phase 7 recovery baseline / Phase 8 entry

## 1. Release and evidence
- Repository remote observed: `https://github.com/Asky03/Goobit.git` (check `git remote -v` rather than assuming spelling).
- PR #67 merged; main and remote main at `7a2b429b15b4bc35323855bbff083d7701dd4942`.
- Annotated tag `v0.7.1` published and peeled remote tag verified against that commit. Earlier `v0.7.0` points to `df8878c`, the incomplete baseline. Do not rewrite tags.
- Recovery branch `fix/phase-7-ci-dependencies`; previous feature branches `Feature/activity-api-integration`, `Feature/day-27` (recovery source commit `0439907`). Current branch `feature/phase-8-gym-management`, clean at the same merged commit in latest output.
- All 20 critical committed files verified; frontend/backend static checks passed; Expo Doctor 20/20; Android export succeeded (637 modules, 1.6 MB Hermes bundle); API health and database health OK; GET activities success true, 3 records.
- Direct dependencies: 13 frontend + 8 backend all manifest ranges match lockfile and installed versions match locked versions. This is not a full transitive dependency audit.
- **Outstanding evidence:** latest remote CI job results and required branch rules not supplied; post-recovery physical-device UI, full regression and controlled timeout not confirmed by latest logs. Do not claim production readiness or complete runtime verification. No additional push needed merely for successful local commands.

## 2. Architecture and protected contracts
Android-first Expo React Native TypeScript app; root `index.ts` is the entry, root `App.tsx` is the app (not index.tsx). Five tabs Home, Track, History, Insights, Profile. No navigation framework migration required. Activity API: mobile -> ADB reverse -> Express REST -> controller/validation -> repository -> pg pool -> PostgreSQL `gobit`, `public.activities`. AsyncStorage is a separate local persistence/cache layer.

Activity type: `{id:string; name:string; type:ActivityType; duration:number; calories:number; date:string; distanceKm?:number}`. Allowed types Running, Walking, Cycling, Gym. Duration currently understood as minutes; verify UI and service before converting units. Date ISO string, distance km, calories kcal. Do not change field names or silently introduce seconds/meters. Foreground tracking supports timer, pause/resume, GPS distance, pace/speed, estimated calories; pedometer support device-dependent; background GPS and route persistence not implemented/verified.

REST: GET `/health`, `/health/db`, `/api/activities`, `/api/activities/:id`; POST `/api/activities`; PATCH and DELETE `/api/activities/:id`. JSON envelope success/data/message. Validation errors 400, missing 404, duplicate 409, generic server errors 500. Parameterized SQL; PATCH whitelist; optional distance clearing via null not supported. No auth or user isolation yet.

## 3. File responsibilities and change history
| File | Responsibility / retained change |
|---|---|
| `index.ts` | Expo entry; preserve registration and package main. |
| `App.tsx` | Existing tabs, activity CRUD, initial API load, cache fallback, retry lock, online/offline state, refresh spinner, error handling. Android status bar spacing correction uses Platform and StatusBar.currentHeight + 8 in inspected App file; verify actual merged file and physical camera clearance. |
| `src/services/activityApi.ts` | Five CRUD functions; base URL from EXPO_PUBLIC_API_URL; 15-second AbortController timeout; JSON response validation; development-only request timing logs. |
| `src/services/activityStorage.ts` | Original local key `@gobit/activities/v1`; separate server cache `@gobit/server-activities/v1`; preserve both, serialized writes and validation. |
| `src/types/activity.ts` | Shared mobile activity shape and allowed types. |
| `src/services/activityService.ts`, `locationService.ts`, `pedometerService.ts`, `trackingService.ts` | Existing activity and foreground tracking functionality; inspect before editing. |
| `server/src/index.ts` | Express bootstrap, health routes, JSON limit 100kb, activity router, startup DB check, safe HTTP logging with route templates rather than IDs/query strings. |
| `server/src/config/db.ts` | dotenv, pg Pool, DATABASE_URL, max 10, connection timeout 5s, idle timeout 30s (verify current code). |
| `server/src/controllers/activity.controller.ts` | HTTP status mapping and CRUD responses. |
| `server/src/validation/activity.validation.ts` | Input validation, finite nonnegative numbers, allowed types, PATCH whitelist. |
| `server/src/repositories/activity.repository.ts` | Parameterized CRUD, snake_case mapping, updated_at, ordered list. |
| `server/src/routes/activity.routes.ts` | REST route registration. |
| `server/src/types/activity.ts` | Backend activity and update types. |
| `server/src/scripts/migrate.ts` | SQL migration runner; run only when intended. |
| `server/migrations/001_create_activities.sql` | Activities table, PK, checks, timestamps and descending date index. |
| `tsconfig.json` | Expo base, strict true, excludes node_modules and server. |
| `server/tsconfig.json` | ES2022, Node16 module/resolution, rootDir src, outDir dist, strict, esModuleInterop, skipLibCheck, forceConsistentCasingInFileNames; include src/**/*.ts; exclude node_modules/dist. |
| `.github/workflows/ci.yml` | Frontend and backend quality jobs; separate installs and typechecks intended. Inspect committed YAML for exact steps before editing. |
| root/server `package.json`, `package-lock.json` | Independent package boundaries; commit both matching lockfiles. |
| `AGENTS.md`, `GOBIT_PROGRESS.md`, `architecture.md`, `SECURITY.md`, `run.md`, `localtest.md` | Existing engineering instructions, progress, architecture, security and run/test documentation; append/reconcile rather than blindly overwrite. |

Banner states: green database connected/tap to refresh, blue connecting, amber offline cache/tap to reconnect. Disable repeated refresh taps; retain existing records during refresh/failure; offline writes blocked. A timeout does not prove a write was rolled back; reconcile before retrying.

## 4. Dependency baseline (observed installed versions)
| Frontend package | Manifest | Locked/installed |
|---|---|---|
| @react-native-async-storage/async-storage | 2.2.0 | 2.2.0 |
| expo | ~58.1.0 | 58.1.0 |
| expo-location | ~58.0.23 | 58.0.23 |
| expo-sensors | ~58.0.5 | 58.0.5 |
| expo-status-bar | ~58.0.5 | 58.0.5 |
| react | 19.3.0 | 19.3.0 |
| react-native | 0.88.1 | 0.88.1 |
| @expo/ngrok | ^4.1.3 | 4.1.3 |
| @types/react | ~19.3.0 | 19.3.0 |
| eslint | ^9.15.0 | 9.39.5 |
| eslint-config-expo | ~58.0.4 | 58.0.4 |
| eslint-import-resolver-typescript | ^4.4.5 | 4.4.5 |
| typescript | ~6.0.3 | 6.0.3 |

| Backend package | Manifest | Locked/installed |
|---|---|---|
| dotenv | ^16.6.1 | 16.6.1 |
| express | ^5.3.0 | 5.3.0 |
| pg | ^8.23.1 | 8.23.1 |
| @types/express | ^5.0.6 | 5.0.6 |
| @types/node | ^22.20.5 | 22.20.5 |
| @types/pg | ^8.23.1 | 8.23.1 |
| tsx | ^4.23.15 | 4.23.15 |
| typescript | ^5.9.3 | 5.9.3 |

Windows local Git Bash reported Node 26.13.0 / npm 10.9.4; original CI used Node 22. Verify actual terminal versions and current workflow; do not assume local and CI are identical. No dependency upgrades without explicit review. Earlier audit reported 11 issues overall, 3 moderate production-tree findings involving minimatch/Expo fingerprint. Forced audit fix proposed downgrade to Expo 52; rejected. Other reported findings included uuid and zod; current audit status not established by latest output.

## 5. Incident register and lessons
| Incident | Resolution / prevention |
|---|---|
| Entire server/src and activityApi missing after Git operations | Recovered from previous commit/backup; files initially untracked, then committed on recovery branch and merged PR #67. Exact original deletion cause not proven. Verify committed tree before switching branches. |
| ERR_MODULE_NOT_FOUND server/src/index.ts; Metro and TS2307 activityApi | Restore exact source rather than invent replacements; verify paths and tracking. |
| Server tsc accidentally compiled ../App.tsx; audit ENOLOCK | Restore server tsconfig and server lockfile. Separate package roots. |
| npm ci invalid lockfile (Expo 58.0.26 vs 58.1.0 and transitive mismatches) | Corrected root lock using npm install --package-lock-only --ignore-scripts, reviewed and committed; both lockfile dry runs reported passed. Do not regenerate routinely. |
| CI root tsc scanned server and failed dotenv/pg/express/@types/node resolution | Root tsconfig excludes server; independent backend install/typecheck/build. Fix commit a9b2b40 merged via PR #67. |
| Wireless native fetch failures despite browser/API health | USB ADB reverse working; wireless root cause unresolved. |
| Banner under camera/status bar | Android top padding correction; actual touch verification still needed. |
| Bash heredoc pasted into PowerShell; PowerShell commands pasted into Git Bash | Use one shell per batch; PowerShell here-string @' ... '@ piped to node. |
| Health failed after build | Build does not start Express. Restart dev server; subsequent health and three records verified. |
| Reported Expo syntax/compile failure | Exact original syntax error unavailable; subsequent Android export succeeded. Do not invent source fix or claim device test passed. |

## 6. Daily startup (PowerShell, separate terminals)
Root: `D:\Project 26X\GoBit`. Preserve `.env` values, Metro 8082, Express 5000, PostgreSQL 5432. Root EXPO_PUBLIC_API_URL=http://127.0.0.1:5000. Never expose DATABASE_URL or other secrets. Do not kill unknown processes or change ports arbitrarily.

Terminal 1:
```powershell
Set-Location 'D:\Project 26X\GoBit\server'
npm run dev
```
Terminal 2 (USB debugging enabled):
```powershell
Set-Location 'D:\Project 26X\GoBit'
adb devices
adb reverse tcp:5000 tcp:5000
adb reverse tcp:8082 tcp:8082
adb reverse --list
npx expo start --localhost --port 8082
```
Press a. Use --clear only if Metro cache suspected. Keep both terminals running.
Terminal 3:
```powershell
Invoke-RestMethod http://127.0.0.1:5000/health
Invoke-RestMethod http://127.0.0.1:5000/health/db
$r = Invoke-RestMethod http://127.0.0.1:5000/api/activities -ErrorAction Stop
$r.success
$r.data.Count
```
Expected baseline 3 records, unless intentionally changed. Do not clear app data or uninstall to troubleshoot.

## 7. Quality and Git gates
```powershell
Set-Location 'D:\Project 26X\GoBit'
git branch --show-current
git status --short --untracked-files=all
npx --no-install tsc --noEmit
npm run lint
npx expo install --check
npx expo-doctor
npm --prefix server run typecheck
npm --prefix server run build
npx expo export --platform android --output-dir (Join-Path $env:TEMP 'gobit-android-bundle-check')
git diff --check
```
Check exit codes after each command; stop on failures. CI should run independent npm ci in root and server, frontend static/Expo checks and backend typecheck/build; Android export recommended as an additional gate, not confirmed currently configured. Backend automated tests not established; do not claim placeholder npm test passes. Review audits separately, no force fix.

Before staging: inspect status, diffs, ignored env files, tracked source. Stage explicit paths; review `git diff --cached --name-only`, `git diff --cached --check`, `git diff --cached`. Never commit actual .env, node_modules, dist, credentials or backups. Verify critical files with `git ls-tree -r --name-only HEAD -- server src/services`. Push feature branch, open PR, wait for both CI jobs, review and merge. Switch main only with clean working tree; `git pull --ff-only origin main`. Do not use reset --hard, clean -fd, force push, or broad restore without explicit recovery plan. No additional release tag unless new verified commit warrants one.

## 8. Database/security baseline
Local PostgreSQL 18, database gobit, role gobit_app, port 5432. Three activities; previous integrity query found zero invalid IDs/names/types/durations/calories/distances. Table owned by gobit_app, broad privileges including TRUNCATE and CREATE; RLS off. Development exception retained to avoid breaking migrations. Production requires separate migration/runtime roles, authentication, per-user authorization/isolation, rate limits, safe error logging, backups and tests. Use synthetic data until these exist. Docker and wireless troubleshooting deferred; do not touch volumes or database privileges casually.

## 9. Final checklist
- [x] R1–R2 source recovery, committed files and clean main verified
- [x] R3 direct dependency baseline, lockfile correction, static validation
- [x] R4 UI correction committed (physical touch test pending)
- [x] R5 backend health, DB health and three records reverified
- [x] R5 Android production bundle passed
- [ ] R5 phone opens, five tabs, banner placement and touch
- [ ] R5 post-recovery CRUD, reload persistence, offline cache/write protection and reconnection
- [ ] R5 controlled 15-second timeout, restore actual backend and confirm records unchanged
- [x] R6 PR #67 merged, frontend/backend TypeScript boundaries corrected
- [ ] R6 latest remote frontend/backend CI green and required checks confirmed
- [x] R7 main synchronized, 20 critical files verified, v0.7.1 published
- [x] Phase 8 branch created, clean at v0.7.1
- [ ] Save this handover in repository and reconcile existing progress docs

Earlier CRUD/offline/reconnection tests passed by user report before recovery; repeat concise smoke tests on recovered version. Controlled timeout: use isolated delayed HTTP test server only after stopping Express, no writes, verify ~15s cancellation/cache, then restore Express. Do not run destructive DB tests.

## 10. Phase 8 — Gym & Exercise Management (proposed, not implemented)
1. Inspect repository and current Track/Gym flows; agree requirements and navigation before coding.
2. Design exercise catalogue: muscle groups, equipment, instructions, optional licensed media; decide data source and identifiers.
3. Design additive PostgreSQL migration for exercises, routines, routine exercises, workout sessions and sets; preserve activities table. Decide ownership/auth before real user data.
4. Implement validated backend routes/repositories/controllers and tests.
5. Build exercise browsing/search/filter, routine builder, session logger (sets/reps/weight/rest), workout history.
6. Integrate gym activity summaries without duplicating calories or duration; define units and PR calculations.
7. Verify API, persistence, offline behavior, Android UI, CI and documentation before release.
Future proposed phases: nutrition/diet management, then analytics/intelligence. No new dependency, media source, schema or navigation decision is approved merely by this roadmap.

## 11. Master prompt for ChatGPT / Codex
Copy the following into a new session, with this file and repository available:

> You are the engineering collaborator for GoBit. Read GoBit_MASTER_HANDOVER.md, AGENTS.md, GOBIT_PROGRESS.md, architecture.md, SECURITY.md, run.md and localtest.md where present. Inspect the actual repository before proposing edits; the current committed source is authoritative, this handover is historical evidence. Baseline is v0.7.1 / 7a2b429, Phase 8 branch feature/phase-8-gym-management. First report branch/status, relevant file tree, manifests/lockfiles, current CI and existing architecture. Distinguish verified results from assumptions. Do not recreate the project or overwrite working code. Preserve Expo 58.1.0, React 19.3.0, RN 0.88.1, independent Express/Postgres backend, both lockfiles, activity contracts, original and server AsyncStorage keys, existing records, ports 8082/5000/5432 and USB ADB reverse. No dependency upgrades, destructive Git operations, database privilege changes, migrations, secrets exposure or force audit fixes without explicit approval. Use PowerShell commands with exact paths and IF/ELSE batches. Before edits explain scope, affected files, compatibility, risks and test plan; ask for approval for architectural changes. Make minimal changes, provide full replacement files when requested, run appropriate static/build/runtime tests, inspect Git diff and update progress/security/architecture docs and a change log. Never mark unrun tests passed. Keep frontend and backend compilation/CI independent. Stage explicit files, verify committed tree and secret exclusions, PR review and green checks before merge. Start Phase 8 with exercise-management requirements and schema design, not immediate implementation. Complete outstanding Phase 7 runtime/CI checks first or explicitly record deferral. Use synthetic data until auth and user isolation are implemented. At each checkpoint report changes, tests, failures, blockers, rollback path and next steps.

## 12. Maintenance note
This handover was assembled from conversation logs and inspected App.tsx, not a live checkout of the final repository. Exact final YAML and all source bodies were not independently verified; inspect them before editing. Do not delete prior chats until this file is saved and any needed source/history is preserved. Keep this file updated after every milestone; it is not a substitute for Git or tests.
