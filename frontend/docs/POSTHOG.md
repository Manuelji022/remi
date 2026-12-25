# Remi product analytics

PostgreSQL remains the source of truth for accounts, recipes, and saved plans. PostHog counts only activity observed with consent. Do not reconcile it to database totals or use it for billing, compliance records, or incident monitoring.

## Deployment checklist

1. Create a **PostHog Cloud EU** project at [eu.posthog.com](https://eu.posthog.com/). Copy its **project token** (`phc_…`), not a personal or project secret key. Keep Replay, autocapture, surveys, and other automatic capture disabled in the project. Set the project time zone to UTC so weeks start on Monday in the queries below. Restrict project access to people who need it.
2. Before enabling analytics, publish the privacy and cookie notice and complete the privacy review below. Set these **runtime** variables on the Nitro Node deployment, then restart. No `VITE_` variables, proxy, or database migration are needed.

   | Variable                     | Production value                                               |
   | ---------------------------- | -------------------------------------------------------------- |
   | `POSTHOG_PROJECT_TOKEN`      | Public EU project token                                        |
   | `POSTHOG_APP_ORIGIN`         | `https://remifood.eu` (exact origin, no trailing slash)        |
   | `POSTHOG_PRIVACY_POLICY_URL` | HTTPS URL of the published analytics/privacy and cookie notice |

3. Use a separate EU project or leave analytics off in staging and previews. The app requires a production build and the exact configured request origin. If your ingress terminates TLS, preserve the public `Host` and overwrite `X-Forwarded-Proto` with `https`; do not expose the Nitro port directly. If using CSP, allow `https://eu.i.posthog.com` in `connect-src`; no third-party `script-src` is needed. Leave the token unset to disable both SDKs; it takes a restart and an open tab needs to reload.
4. In a separate EU project, check **Activity → Live Events** in a clean browser: visit with no choice, decline, then permit analytics. Verify nothing arrives before permission. Register, complete login, create a preview, save, open shopping, and log out. Inspect payloads and verify that the IDs join and that reload after logout uses a new guest ID. Include successful Google login where enabled. Revoke in the footer and repeat a browser and server action. Confirm no new occurrences are collected. Do not smoke-test with test data in the production project.

### Privacy review before launch

- Identify the controller and contact, purposes, consent as the legal basis, PostHog as a processor, EU hosting, any relevant subprocessors/transfers, data retention and rights, and how to withdraw or request access/deletion. Review the [PostHog DPA and privacy materials](https://posthog.com/privacy) and document the chosen retention and deletion process before launch. EU hosting alone is not a compliance determination.
- Explain the `remi_analytics_v1` first-party preference cookie (180 days, host-only, SameSite=Lax, Secure on HTTPS, records Allow or Decline). After opt-in only, the SDK stores a pseudonymous ID and analytics session state in browser storage under `ph_remi_analytics*`. List those separately from essential auth cookies. Existing consent is browser-specific, not synced between devices. Update the version if the processing purpose changes. Review whether separate consent records are required; this integration does not maintain a central consent ledger.
- Explain that Remi sends event names, fixed route labels, coarse browser/device types, pseudonymous identifiers, times, recipe counts (not which recipes), and coarse failures. No names, emails, passwords, auth IDs/tokens other than the internal **user ID**, meal contents, allergies, dietary restrictions, or user text are sent. Application query strings, hashes, invitation IDs, raw referrers, campaign parameters, and person traits are excluded. PostHog still receives normal connection metadata (such as the connecting IP and browser HTTP headers); GeoIP enrichment is disabled. Browser and server analytic data are pseudonymous, not necessarily anonymous.
- Withdrawal stops new capture and clears browser analytics state when the app observes the choice. This does not retract events already handed to the SDK for delivery or delete historical data. Handle access/deletion requests in EU PostHog as well as in Remi; use the internal user ID and any linked IDs. Document the live notice and verify its accessibility in both supported languages.

## Event taxonomy

All authenticated events use Better Auth's existing `user.id`, not an email, auth session ID, or household ID. The database stores it as text; the integration does not remap or change existing IDs. After opt-in, PostHog `identify` links that browser's consenting guest activity to the account. Logout resets the identity. Analytics never blocks the request on PostHog I/O. The Node SDK queues in memory, retries transient delivery, and flushes on graceful Nitro shutdown or via request `waitUntil` where supported. There is no durable outbox: process crashes, prolonged outages, blocking, or exhausted retries can lose events.

| Event                     | Producer and success boundary                                                                                            | Event-specific properties                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `user_signed_up`          | Server, after Better Auth creates the account                                                                            | None                                                                         |
| `user_logged_in`          | Server, when a real session is issued (OTP, trusted browser, or Google), not on credentials submission or session checks | None                                                                         |
| `plan_generation_started` | Server, validated generation request from a signed-in user                                                               | `attempt_id` (random UUID)                                                   |
| `plan_preview_generated`  | Server, generator returns a preview (not yet a saved plan)                                                               | `attempt_id`, `duration_ms`                                                  |
| `plan_generation_failed`  | Server, generator errors or rejects a stale target week                                                                  | `attempt_id`, `duration_ms`, `error_category` (`stale_week` or `unexpected`) |
| `plan_generated`          | Server, preview is accepted and saved; regeneration alone does not count                                                 | `attempt_id`, `recipe_count` (distinct recipes)                              |
| `plan_updated`            | Server, a save changes a previously stored week; a first save or identical content does not qualify                      | `recipe_count`                                                               |
| `recipe_viewed`           | Browser, an existing recipe's detail/edit sheet is opened                                                                | None                                                                         |
| `recipe_replaced`         | Browser, one recipe is swapped for another in a draft preview, even if the draft isn't saved                             | None                                                                         |
| `shopping_list_viewed`    | Browser, the planner's shopping drawer opens                                                                             | None                                                                         |
| `feedback_submitted`      | Not emitted. Remi does not have a product feedback submission flow                                                       | None                                                                         |

Browser events also include `$pageview` (once per pathname navigation), `$pageleave` (best-effort session timing), and `$identify`. They share the PostHog session ID where available. Generation duration is server compute/load time, not time spent reviewing. Discarding a preview or a save error does not mean generation failed. When a newly generated preview replaces a stored week and changes it, `plan_generated` and `plan_updated` both apply. The plan success event uses the preview attempt UUID as its event UUID so PostHog can eventually deduplicate a same-day retry. The consent used for server capture is the one present on the corresponding request; there is no backfill or cross-device consent inference.

## Create the dashboards

Log in to the EU project and go to **Product analytics → Dashboards → New dashboard**. Create **Weekly planning** and **Generation reliability**. Use **Add insight → New insight** for the cards below and save each to its named dashboard. Start charts at the launch date; use 12 weeks as the default range and label partial current weeks.

### Weekly planning

| Card                                                                | PostHog setup                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Weekly unique users who successfully generate at least one plan** | Trends → `plan_generated` → Unique users → Week. Put this first. Count the week of the save, not the week the plan covers.                                                                                                                                                                                                 |
| Visitors and registrations                                          | Trends → `$pageview` (Unique users) and `user_signed_up` (Unique users), weekly.                                                                                                                                                                                                                                           |
| Visitor → registration                                              | Funnels → `$pageview`, `user_signed_up`, ordered, 28-day conversion window.                                                                                                                                                                                                                                                |
| Registration → first saved plan                                     | Funnels → `user_signed_up`, `plan_generated`, ordered, 28 days. Use conversion rate and switch to **Time to convert** for time from signup to first success.                                                                                                                                                               |
| Daily, weekly, monthly active users                                 | Data management → Actions → create **Product use**, matching **any** of `plan_generated`, `plan_updated`, `plan_generation_started`, `shopping_list_viewed`, `recipe_viewed`, `recipe_replaced`. Use that action in three Trends insights with Unique users by Day, Week, and Month. This excludes passive landing visits. |
| Plans per planner                                                   | Trends → `plan_generated` total count (A) and the same event Unique users (B); formula `A / B`, weekly.                                                                                                                                                                                                                    |
| Feature adoption                                                    | Trends → each of `recipe_viewed`, `recipe_replaced`, `shopping_list_viewed` as a Unique users series, weekly. For the share of active users, divide each by the **Product use** unique-user series.                                                                                                                        |
| Session duration                                                    | Web analytics → overview → Average session duration. To pin an unweighted session average, use the SQL insight below. Treat it as a diagnostic, not a goal.                                                                                                                                                                |
| Browser and device breakdown                                        | Two Trends insights: `$pageview` → Unique users → breakdown by `$browser` and `$device_type`, respectively. A user can appear in more than one group.                                                                                                                                                                      |
| Week 1/2/4 planning retention                                       | Retention → first time `plan_generated` → returning `plan_generated` → Week → **On** (not on or after). Read Week 1, 2, and 4 columns for cohorts old enough to have reached them.                                                                                                                                         |

**Average session duration** (use the dashboard date filter or change the 28-day range):

```sql
SELECT round(avg("$session_duration"), 1) AS average_seconds
FROM sessions
WHERE "$start_timestamp" >= now() - INTERVAL 28 DAY
```

**Returning visitors**: New insight → SQL. Count visitors with at least two observed page-view sessions in the last 28 days. This is separate from returning _planners_.

```sql
SELECT count() AS visitors, countIf(visits > 1) AS returning_visitors
FROM (
    SELECT person_id, uniq(properties.$session_id) AS visits
    FROM events
    WHERE event = '$pageview' AND timestamp >= now() - INTERVAL 28 DAY
      AND notEmpty(toString(properties.$session_id))
    GROUP BY person_id
)
```

**Consecutive planning weeks**: New insight → SQL; choose Table or Line with `week` on the X-axis. The denominator is all planners in the previous week, not the current week.

```sql
WITH weekly AS (
    SELECT DISTINCT distinct_id, toStartOfWeek(timestamp, 1, 'UTC') AS week
    FROM events WHERE event = 'plan_generated' AND timestamp >= toStartOfWeek(now(), 1, 'UTC') - INTERVAL 13 WEEK
), weeks AS (
    SELECT week, count() AS planners FROM weekly GROUP BY week
), repeated AS (
    SELECT latest.week AS week, count() AS returning_count
    FROM weekly AS latest JOIN weekly AS prior
      ON latest.distinct_id = prior.distinct_id AND latest.week = addWeeks(prior.week, 1)
    GROUP BY latest.week
)
SELECT addWeeks(weeks.week, 1) AS week, planners AS previous_week_planners,
       coalesce(returning_count, 0) AS returning_planners,
       round(100.0 * coalesce(returning_count, 0) / planners, 1) AS returning_pct
FROM weeks LEFT JOIN repeated ON addWeeks(weeks.week, 1) = repeated.week
WHERE addWeeks(weeks.week, 1) < toStartOfWeek(now(), 1, 'UTC')
ORDER BY week
```

**Activation funnel**: Add a SQL insight as a table for **Visitor → Registration → First successful meal plan → Returning meal planner**. The cohort is visitors observed 56–28 days ago; all steps must happen within 28 days of the first observed visit in that cohort. Returning means saving in a later calendar week, not just saving another preview. Use `person_id` so PostHog's identity merge can link the first guest visit. Also keep the ordered two-step Funnel insights above for recent cohorts and conversion times.

```sql
WITH paths AS (
    SELECT person_id,
           minIf(timestamp, event = '$pageview') AS visited,
           minIf(timestamp, event = 'user_signed_up') AS registered,
           minIf(timestamp, event = 'plan_generated') AS first_plan
    FROM events
    WHERE event IN ('$pageview', 'user_signed_up', 'plan_generated')
      AND timestamp >= now() - INTERVAL 56 DAY
    GROUP BY person_id
), returning AS (
    SELECT DISTINCT events.person_id AS person
    FROM events JOIN paths ON events.person_id = paths.person_id
    WHERE events.event = 'plan_generated' AND events.timestamp >= now() - INTERVAL 56 DAY
      AND events.timestamp <= paths.visited + INTERVAL 28 DAY
      AND toStartOfWeek(events.timestamp, 1, 'UTC') > toStartOfWeek(paths.first_plan, 1, 'UTC')
)
SELECT count() AS visitors,
       countIf(registered >= visited AND registered <= visited + INTERVAL 28 DAY) AS registrations,
       countIf(registered >= visited AND first_plan >= registered AND first_plan <= visited + INTERVAL 28 DAY) AS first_plans,
       countIf(registered >= visited AND first_plan >= registered AND first_plan <= visited + INTERVAL 28 DAY AND person_id IN (SELECT person FROM returning)) AS returning_planners
FROM paths
WHERE visited >= now() - INTERVAL 56 DAY AND visited < now() - INTERVAL 28 DAY
```

### Generation reliability

- **Preview success and failure rate**: Trends → `plan_preview_generated` (A), `plan_generation_failed` (B), `plan_generation_started` (C), all Total count, daily/weekly. Save `100 * A / C` and `100 * B / C` as separate charts. These are operational counts in each bucket, so short buckets can differ when attempts straddle boundaries. Break down the failure count by `error_category`.
- **Average and p95 generation duration**: Trends → `plan_preview_generated` → Property value average of `duration_ms` and a second insight with 95th percentile of `duration_ms`. Add a failure-duration insight if needed. Set units to milliseconds.
- **Preview → saved conversion**: Funnels → `plan_preview_generated` then `plan_generated`, ordered, 7-day window. Add `attempt_id` as a holding-constant property so regeneration doesn't credit a discarded preview. Do not label this conversion as technical success rate.

## Reproduce the local verification

From `frontend/`, with the native `agent-browser` binary, Docker, and `postgres:18` available:

```bash
REAL_STACK_BROWSER_BIN=/absolute/path/to/native/agent-browser \
  bash e2e/real-stack/run.sh e2e/real-stack/analytics.scenario.js /tmp/remi-analytics.json
```

This builds and starts the production app with a disposable Postgres database and intercepts the real SDK payloads locally. External traffic is blocked. The JSON report and screenshot are written beside the supplied artifact path.
