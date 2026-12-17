# Resilience

Household preparedness planning for North America. Tells a household how long it
can sustain itself in place, which resource runs out first, and what to do next.

Working name. Branding and domain are not settled.

## Status

Early. The UI is a near-complete prototype; the logic underneath it is being
built now. Read the honest version before assuming a screen works:

| Area | State |
| --- | --- |
| UI shell, navigation, 16 routes | Built and working |
| Design system (`components/riq`, `components/ui`) | Built and working |
| Date and expiry logic (`lib/time.ts`) | Built and tested |
| Preparedness engine (needs, endurance, scoring) | **Not built** — see below |
| Persistence | **None.** All edits are lost on reload |
| Live threat and alert feeds | **None.** Static fixtures in `lib/data.ts` |
| AI assistant | **Stub.** Four hardcoded string matches |

### What is not real yet

`lib/data.ts` holds static fixtures, including the figures that look like
output. `RESOURCE_ENDURANCE`, `PREPAREDNESS_RADAR` and each inventory item's
`daysCovered` are hand-written constants, not derived from household size or
stock on hand. The threat feed, alerts, infrastructure status and map zones are
invented and regionally hardcoded to Atlantic Canada. Treat every number on
screen as placeholder until the engine lands.

## Product decisions

Settled:

- **Audience** — people prepping at home. Shelter-in-place is the primary model;
  evacuation planning is secondary.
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
  time.ts               Pure date helpers (tested)
  data.ts               Static fixtures — being replaced
  members.ts            Household member model
  severity.ts           Shared severity scale
```

## Known issues

Tracked so they are not rediscovered:

- Household size is duplicated across `HOUSEHOLD.members`, `SEED_MEMBERS`, the
  simulator slider and the calculators' local state. These disagree.
- `HOUSEHOLD.score` and `HOUSEHOLD.endurance` contradict what the household
  dashboard computes from `RESOURCE_ENDURANCE`.
- The scenario simulator's projection applies arbitrary multipliers (×0.7, ×0.8)
  and ignores the duration slider except to position a marker.
- The assessment's "Recalculate score" button has no handler.
- `@base-ui/react` is a full dependency used by exactly one component.
- Safari evicts IndexedDB after ~7 days of non-use unless the app is installed
  to the home screen or granted persistent storage. A preparedness app is opened
  rarely by nature, so this must be handled before shipping local storage.
