# Roadmap: FlashShell Frontend

## Overview

Five phases deliver a unified multi-actor frontend: first the type-safe foundation that all panels share, then each actor panel in dependency order — Consumer creates the orders that feed KDS, KDS produces the "ready" state that triggers Delivery pickup, and Admin visualizes the data produced by all three. Every phase closes with observable user behaviors that confirm the phase is actually done.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation** - Type-safe API client, auth routing, Route Groups, shared infrastructure (completed 2026-03-16)
- [ ] **Phase 2: Consumer Panel** - Menu browsing, persistent cart, order placement, real-time order tracking
- [ ] **Phase 3: Kitchen KDS Panel** - Real-time order queue, state transitions, alerts, high-density dark UI
- [ ] **Phase 4: Delivery Panel** - Assigned orders, GPS transmission, status updates, navigation deep-links
- [ ] **Phase 5: Admin Panel** - Orders overview, revenue chart, inventory table, real-time critical alerts

## Phase Details

### Phase 1: Foundation
**Goal**: Every actor panel has a correct, type-safe scaffold to build on — auth routing works, Eden Treaty types enforce the backend contract at compile time, WebSocket and Zustand patterns are established before feature code is written
**Depends on**: Nothing (first phase)
**Requirements**: FOUND-01, FOUND-02, FOUND-03, FOUND-04, FOUND-05, FOUND-06, FOUND-07
**Success Criteria** (what must be TRUE):
  1. Accessing a non-existent backend field in `src/lib/api.ts` produces a TypeScript compile error (Eden Treaty smoke test passes)
  2. A user hitting `/` is redirected to the correct Route Group panel based on their JWT role without any manual navigation
  3. Shadcn/UI Button, Dialog, and Sheet components render without errors in the browser on Tailwind 4
  4. A WebSocket hook mounted and unmounted in React StrictMode shows exactly one connection in DevTools (no leak)
  5. Environment variables for backend URL and WebSocket URL are configured and readable in both local dev and a Vercel preview deploy
**Plans**: 4 plans
Plans:
- [ ] 01-01-PLAN.md — Project scaffold: tsconfig path aliases, vitest test infrastructure, env vars
- [ ] 01-02-PLAN.md — Eden Treaty API client, Better Auth client, Zustand stores
- [ ] 01-03-PLAN.md — Shadcn/UI on Tailwind 4, Route Group scaffold with isolated layouts
- [ ] 01-04-PLAN.md — proxy.ts auth routing, useWebSocket hook, login page

### Phase 2: Consumer Panel
**Goal**: A consumer can browse the menu, build a cart that survives a page refresh, place an order, and watch its status update in real time without polling
**Depends on**: Phase 1
**Requirements**: CONS-01, CONS-02, CONS-03, CONS-04, CONS-05
**Success Criteria** (what must be TRUE):
  1. The menu page HTML is fully rendered server-side (visible in `view-source` without JavaScript enabled)
  2. A consumer adds items to the cart, refreshes the page, and the cart still contains the same items
  3. A consumer submits an order and sees a confirmation screen with order details
  4. After placing an order, the consumer sees the status change from "Preparando" to "En camino" to "Entregado" without refreshing the page
**Plans**: TBD

### Phase 3: Kitchen KDS Panel
**Goal**: A chef sees every incoming order the moment it is placed, can move it through the state machine with optimistic updates, is alerted audibly on new orders, and works in a high-density dark UI optimized for kitchen screens
**Depends on**: Phase 2
**Requirements**: KDS-01, KDS-02, KDS-03, KDS-04, KDS-05
**Success Criteria** (what must be TRUE):
  1. A new consumer order appears on the KDS board within one second of placement without the chef reloading the page
  2. The chef taps "Listo" on an order and the status updates immediately (optimistic); if the backend rejects it, the card reverts to its previous state
  3. A new order triggers an audible alert after the chef has interacted with the page at least once (AudioContext unlocked)
  4. Each order card displays a timer that changes color from green to yellow to red as time elapses
  5. The KDS panel renders in forced dark mode across all components with no flash of light mode
**Plans**: TBD

### Phase 4: Delivery Panel
**Goal**: A delivery driver sees their assigned orders with customer addresses, transmits their GPS location to the backend while a delivery is active, updates delivery status from the road, and can open turn-by-turn navigation in one tap
**Depends on**: Phase 3
**Requirements**: DEL-01, DEL-02, DEL-03, DEL-04
**Success Criteria** (what must be TRUE):
  1. The driver's panel lists only orders assigned to their account with the customer address visible on each card
  2. After tapping "Iniciar entrega", the driver's GPS coordinates are sent to the backend via Eden Treaty every 10 seconds until delivery is marked complete
  3. The driver can tap "Entregado" to mark an order complete and it disappears from their active list
  4. Tapping the navigation button on any order opens Google Maps or Waze pre-populated with the customer's address
**Plans**: TBD

### Phase 5: Admin Panel
**Goal**: An administrator can see a live overview of today's orders, inspect revenue trends in a chart, manage inventory in a filterable table with low-stock indicators, and receive real-time alerts for critical events without monitoring the page
**Depends on**: Phase 4
**Requirements**: ADM-01, ADM-02, ADM-03, ADM-04
**Success Criteria** (what must be TRUE):
  1. The admin can filter the orders table by status (pending, preparing, delivered) and the table updates without a page reload
  2. The revenue chart renders with real backend data and reflects the selected period (today, week, month)
  3. The inventory table shows a visible low-stock indicator on items below threshold and supports column sorting
  4. A critical event on the backend (low stock, order cancellation) triggers a visible alert notification in the admin UI within one second via WebSocket
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 4/4 | Complete   | 2026-03-16 |
| 2. Consumer Panel | 0/TBD | Not started | - |
| 3. Kitchen KDS Panel | 0/TBD | Not started | - |
| 4. Delivery Panel | 0/TBD | Not started | - |
| 5. Admin Panel | 0/TBD | Not started | - |
