# Resilience

Household preparedness planning for North America. Tells a household how long it
can sustain itself in place, which resource runs out first, and what to do next.

Working name. Branding and domain are not settled.

## Status

Early. The UI is a near-complete prototype; the logic underneath it is being
built now. Read the honest version before assuming a screen works:

| Area | State |
| --- | --- |
| UI shell, navigation, 11 routes | Built and working |
| Design system (`components/riq`, `components/ui`) | Built and working |
| Date and expiry logic (`lib/time.ts`) | Built and tested |
| Units and sourced constants (`lib/engine`) | Built and tested |
| Household needs model (`lib/engine/needs.ts`) | Built and tested |
| Endurance, scoring, recommendations | **Not built** — next up |
| Persistence | **None.** All edits are lost on reload |
| AI assistant | **Stub.** Four hardcoded string matches |

### What is not real yet

`lib/data.ts` holds static household fixtures, including figures that look like
output. `RESOURCE_ENDURANCE`, `PREPAREDNESS_RADAR` and each inventory item's
`daysCovered` are hand-written constants, not derived from household size or
stock on hand, and they are known to be optimistic — the app claims 5 days of
water where the engine computes 3.6 for the same household. Treat every number
on screen as a placeholder until the engine is wired in.

### This is a prepping system, not an alerting system

Threat intelligence, infrastructure status, the regional risk map and alerts
were removed deliberately. A weather map duplicates what every phone already
does. The value is translating conditions into consequences for a specific
household — "you have 3.6 days of water and 19 hours of generator fuel" — which
belongs in the preparedness screens, not a monitoring dashboard.

Two rules follow from this and should not be quietly reversed:

- **Never predict the event, always quantify the consequence.** "If you lose
  power tonight you have 19 hours of fuel" is a fact about the user's
  inventory. "You have a 70% chance of losing power" is an original forecast and
  a liability. Report third-party data with attribution; generate no forecasts.
- **This is not an alert mechanism.** If someone misses a tornado warning
  because a push notification failed, that is severe. Official channels are the
  alerting system and the product must say so plainly.

The deleted code is recoverable from commit `2a049b1` if it is ever wanted.

## Product decisions

Settled:

- **Audience** — people prepping at home. Shelter-in-place is the primary model;
  evacuation planning is secondary.
- **Scope** — a prepping system, not an alerting system. See below.
- **Both directions, inverse first.** The same model answers "how long do I
  last?" and "I need 30 days, what do I buy?". Lead with the second: household
  composition alone yields a useful answer, so inventory can arrive
  incrementally instead of blocking the first result. Data entry is what kills
  tools in this category.
- **Geography** — North America. Both the US (NWS) and Canada (Environment
  Canada) publish alerts as CAP, so one normaliser can serve both.
- **Target duration** — user-selected, from 72 hours to a year. The engine
  therefore takes `targetDays` as an argument and bakes in no default. A single
  fixed preparedness score is incoherent under a selectable target; score is
  always computed *against the chosen target*.
- **Platform** — desktop and mobile.

Open:

- Business model, which decides whether accounts and billing exist at all.
- Whether live threat intelligence ships in v1 or follows later.

## Architectural rules

These exist to stop expensive retrofits. Change them deliberately.

1. **Compute in SI, convert at the edge.** A household in Ohio thinks in gallons
   and °F; one in Halifax thinks litres and °C. The engine works in litres,
   kilocalories, watt-hours and °C. Conversion happens in the presentation
   layer only.
2. **The engine is pure.** No React, no I/O, no clock, no network in
   `lib/time.ts` or the forthcoming `lib/engine/`. Anything needing "now" takes
   a `Date` argument. This keeps results deterministic and testable.
3. **Never read the clock during render.** Every route is statically
   prerendered, so `new Date()` in a component freezes the *build* date into the
   HTML. Use the `useToday()` hook, which resolves on the client after mount.
4. **Household data is local-first.** Members, inventory, plans and checklists
   have no reason to leave the device. Live feeds are cached with a visible
   "as of" timestamp so a blackout shows stale-but-present data, not a spinner.
5. **Cite every coefficient.** Water per person per day, calories by age,
   generator fuel burn and similar constants must carry a source comment. The
   credibility of the output is the product.

## Getting started

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm build` | Production build |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Run tests once |
| `pnpm test:watch` | Tests in watch mode |

Type errors fail the build by design. If you are tempted to re-add
`typescript.ignoreBuildErrors` to `next.config.mjs`, fix the types instead.

### Windows note

`.npmrc` sets `manage-package-manager-versions=false`. pnpm's self-management
fails to extract the pinned version on Windows and breaks every pnpm command in
this project. Remove it once the toolchain is standardised.

## Layout

```
app/                    Routes. Thin — each page composes components.
components/
  ui/                   Primitives (shadcn-style)
  riq/                  Design system: Panel, StatCard, Meter, SeverityBadge
  shell/                App chrome: sidebar, topbar
  hooks/                Shared hooks (useToday)
  <feature>/            Feature components
lib/
  engine/               The preparedness engine. Pure, tested, SI internally.
    units.ts            Conversion and display formatting
    constants.ts        Sourced coefficients with provenance and ranges
    needs.ts            Members to daily requirements
  time.ts               Pure date helpers (tested)
  data.ts               Static household fixtures — being replaced
  members.ts            Household member model
  severity.ts           Shared severity scale
```

## Known issues

Tracked so they are not rediscovered:

- Household size is duplicated across `HOUSEHOLD.members`, `SEED_MEMBERS`, the
  simulator slider and the calculators' local state. These disagree.
  `householdDailyNeeds()` is now the single source of truth; the UI still needs
  rewiring to it.
- `HOUSEHOLD.score` and `HOUSEHOLD.endurance` contradict what the household
  dashboard computes from `RESOURCE_ENDURANCE`.
- Member calorie figures are sex-neutral midpoints because the member model
  records age and role but not sex. Adding it would tighten them by roughly ±15%.
- The scenario simulator's projection applies arbitrary multipliers (×0.7, ×0.8)
  and ignores the duration slider except to position a marker.
- The assessment's "Recalculate score" button has no handler.
- `@base-ui/react` is a full dependency used by exactly one component.
- Safari evicts IndexedDB after ~7 days of non-use unless the app is installed
  to the home screen or granted persistent storage. A preparedness app is opened
  rarely by nature, so this must be handled before shipping local storage.
