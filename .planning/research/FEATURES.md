# Feature Research

**Domain:** Dark kitchen management frontend — 4-actor system (Consumer, Kitchen KDS, Delivery, Admin)
**Researched:** 2026-03-15
**Confidence:** HIGH (Consumer/KDS/Admin) | MEDIUM (Delivery driver UX specifics)

---

## Actor 1: Consumer Panel

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Menu browsing (category + item list) | Every ordering app shows a menu; no menu = no product | LOW | Server Component for SEO + instant load; already planned |
| Item detail view with modifiers | Customization (size, extras, notes) is standard; missing it frustrates users | LOW | Modal or dedicated page per item |
| Persistent cart across browsing | Users add items then keep exploring; losing cart = abandonment | LOW | Zustand store with localStorage hydration |
| Cart review before checkout | Users want to verify order before paying | LOW | Sticky cart drawer or dedicated cart page |
| Order confirmation flow | Confirmation screen with order summary and estimated time | LOW | After payment ACK from backend |
| Real-time order status tracking | Uber Eats/DoorDash trained every user to expect live status | MEDIUM | WebSocket: `received → preparing → ready → in transit → delivered` |
| Delivery address input | Required to complete any delivery order | LOW | Controlled form; address saved per session |
| Transparent pricing (subtotal, fees, taxes) | Hidden fees at checkout are the #1 cart abandonment cause | LOW | Render fee breakdown before final confirm |
| Order history | Users expect to see past orders and reorder | MEDIUM | Paginated list; pull from backend, not local state |
| Basic authentication (login/register) | Required to associate orders with user | LOW | JWT-based; backend emits role token; frontend just redirects |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but valued.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Live map with delivery pin | Reduces "where is my food" support load; builds trust | HIGH | Requires Mapbox or Google Maps embed + WebSocket GPS feed |
| One-tap reorder | Returning users save friction; increases repeat rate | LOW | Pull last order from history, prefill cart |
| Estimated prep + delivery time at order placement | Sets expectations early; reduces anxious cancellations | MEDIUM | Backend must expose estimated time; display prominently |
| Smart item search / filtering by dietary tag | Especially valuable for large menus; accessibility signal | MEDIUM | Client-side filter on loaded menu; or server-side search endpoint |
| Order issue reporting (wrong item, missing item) | Reduces churn when things go wrong; builds confidence | MEDIUM | Simple form that logs a report; no complex resolution flow needed at v1 |

### Anti-Features

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Social/ratings system (review restaurant) | "Other apps have it" | Scope explosion; content moderation, storage, UX complexity disproportionate to v1 value | Defer to v2; track simple thumbs up/down on delivery |
| Loyalty points & rewards | Engagement tool | Backend complexity, fraud potential, requires accounting logic; not this frontend's job | Let backend handle rewards; display balance only if backend exposes it |
| Guest checkout | Reduces friction | Backend requires user identity for order association, delivery address, and dispute resolution | Keep lightweight sign-up (email+password); or social login via backend |
| Push notifications (native) | "Users want updates" | Requires PWA service worker or native app; adds significant setup complexity | Use in-app status polling + WebSocket status banner |
| AI-powered menu recommendations | "Personalization" | Requires significant backend ML infra; frontend can't do this alone | Show "popular items" section pulled from backend analytics |

---

## Actor 2: Kitchen KDS Panel

### Table Stakes (Users Expect These)

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Real-time incoming order display | This IS the product; chef can't work without it | MEDIUM | WebSocket subscription; new order appended to board |
| Order card with full item breakdown | Chef needs to see every modifier, quantity, notes | LOW | Card component with item list; render modifiers visually distinct |
| Order state transitions (accept → preparing → ready) | Kitchen workflow; no state updates = orders get lost | LOW | Button actions per card that call backend via Eden Treaty |
| Elapsed time timer per order | Kitchen SLA management; core KDS UX since the 90s | LOW | `Date.now() - order.receivedAt`; re-renders on interval |
| Color-coded urgency by elapsed time | Green → yellow → red is industry-standard visual language | LOW | CSS class swap at threshold intervals (e.g., >5m = yellow, >10m = red) |
| Audible alert on new order | Kitchen is noisy; visual-only misses new orders constantly | LOW | `new Audio().play()` on WebSocket event; must be triggered by user gesture first (browser policy) |
| Dark mode high-density UI | Kitchen environment = harsh lighting, distance reading | LOW | Tailwind dark mode; large font sizes; high contrast |
| Order queue sorted by age (oldest first) | Standard FIFO kitchen discipline | LOW | Sort by `receivedAt` ascending |

### Differentiators (Competitive Advantage)

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Station-based routing (grill / cold prep / assembly) | Multi-station kitchens need items split by station; removes guesswork | HIGH | Backend must tag items by station; KDS shows filtered views per station screen |
| Estimated delivery deadline countdown per order | Shows chef when the courier needs the order; enables prioritization | MEDIUM | Requires backend to expose courier ETA; display as "ready by" countdown |
| Visual bump bar / "bump to done" interaction | Swiping or tapping to bump completed order to "done" is standard KDS UX | LOW | Destructive confirm → removes card from active board |
| Order volume heat indicator | Shows upcoming rush before it hits; helps kitchen pace | HIGH | Requires backend to expose pending order count or queue depth metric |
| Print receipt / ticket fallback | Redundancy if screen fails; kitchen staff trust | LOW | `window.print()` on a styled ticket layout; LOW value for digital-first setup |

### Anti-Features

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Complex inventory deduction from KDS | "Chef knows what's used" | Inventory is a separate domain; mixing it into KDS creates conflicting ownership | Admin panel owns inventory; KDS only updates order state |
| Chat / messaging with delivery from KDS | "Kitchen needs to reach courier" | Adds communication layer with scope, storage, notifications; not core KDS | Status updates on the order itself are sufficient signal |
| Multi-screen sync management UI | "Multiple tablets in kitchen" | Device management is an ops/infra concern; not a frontend feature | Single source of truth in backend; each screen subscribes independently |

---

## Actor 3: Delivery Panel

### Table Stakes (Users Expect These)

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| List of orders assigned to this driver | Driver's work queue; without it they don't know what to pick up | LOW | Fetch assigned orders from backend on load; WebSocket for new assignments |
| Order detail: pickup address + customer address | Required to navigate; missing = driver is stuck | LOW | Display clearly; deep-link to Maps app |
| GPS location transmission to backend | Core product requirement; enables consumer live tracking | MEDIUM | `navigator.geolocation.watchPosition` + Eden Treaty POST every 10s |
| Delivery status updates (picked up → in transit → delivered) | Backend and consumer both need these state changes | LOW | Status action buttons per order; call backend endpoint |
| Navigation deep-link to maps app | Drivers use phone GPS natively; open in Google Maps/Waze | LOW | `https://maps.google.com/?q=lat,lng` link on address tap |
| Current assignment summary (active delivery) | Driver needs to see what they're currently delivering | LOW | "Active delivery" card pinned at top of list |

### Differentiators (Competitive Advantage)

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Embedded route map (in-app) | Reduces context switching; driver stays in app | HIGH | Mapbox embed with origin + destination pins; route polyline |
| Proof of delivery photo upload | Reduces disputes for contactless delivery; trust builder | MEDIUM | `input[type=file] capture=camera`; upload to backend |
| Earnings summary for shift | Driver retention; transparency builds trust | MEDIUM | Pull from backend; show completed deliveries + payout estimate |
| Order pickup confirmation with QR scan | Eliminates wrong-order pickups in multi-brand dark kitchen | MEDIUM | QR reader on order card; validate with backend |

### Anti-Features

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| In-app turn-by-turn navigation | "One app for everything" | Maps API cost, liability for wrong directions, maintenance burden | Deep-link to Google Maps / Waze; they do this better |
| Driver-to-customer in-app chat | "Like Uber Eats" | Full messaging system with storage, moderation, notifications; massive scope | Phone call link (tel: URI) on order detail is sufficient |
| Automatic GPS without user consent | "Better tracking accuracy" | Browser geolocation requires explicit permission; background tracking on web is unreliable | Explicit "Start delivery" action that activates GPS; document browser limitation |
| Shift scheduling / availability management | "Driver needs to set availability" | HR/scheduling domain; separate from order execution | Backend or separate admin tool handles scheduling |

---

## Actor 4: Admin Panel

### Table Stakes (Users Expect These)

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Orders overview (today's orders, status breakdown) | Operator's first question every day is "how are orders doing?" | LOW | Summary cards: total, pending, in-prep, delivered, cancelled |
| Revenue dashboard (daily/weekly/monthly charts) | Financial visibility is core operator need | MEDIUM | Recharts line/bar chart; data from backend analytics endpoint |
| Inventory table with current stock levels | Must know what's available to prevent overselling | MEDIUM | TanStack Table; sortable by SKU, quantity, category |
| Low-stock alerts (real-time) | Prevents orders for out-of-stock items | MEDIUM | WebSocket event from backend; toast notification + alert banner |
| Menu item management (toggle availability) | Operator must pull an item when it runs out | LOW | Toggle per menu item; calls backend; critical for dark kitchen operations |
| Staff/order activity log | Audit trail; "who changed what" visibility | LOW | Read-only table of recent events from backend |
| Order cancellation / refund trigger | Operator needs manual override capability | LOW | Action on order detail view; calls backend endpoint |

### Differentiators (Competitive Advantage)

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Food cost percentage tracking | Prime cost control is #1 lever for dark kitchen profitability | HIGH | Requires ingredient cost data in inventory; compute cost per order sold |
| Average order prep time analytics | Identifies kitchen bottlenecks; drives SLA improvement | MEDIUM | Backend aggregation query; display as trend chart |
| Order source breakdown (channel attribution) | Knows which platform drives revenue; informs marketing | MEDIUM | Stacked bar chart by channel if backend exposes this |
| Inventory restock suggestions (low-stock threshold alerts with suggested quantities) | Reduces manual monitoring; surfaces the right action | MEDIUM | Threshold rule per SKU; auto-generate suggested quantity based on daily usage |
| Live kitchen queue status widget | Admin can see live kitchen pressure without being in the kitchen | MEDIUM | WebSocket-fed count of active orders in KDS; simple number widget |

### Anti-Features

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Full POS (point of sale) terminal | "Admin should be able to take orders too" | POS is a separate product with hardware, cash handling, printer integration; out of scope | Consumer panel handles all ordering; admin sees results |
| Employee payroll management | "Keep it all in one place" | Payroll is regulated, complex, legally sensitive; wrong frontend to own this | External payroll integration or separate HR tool |
| Deep menu CMS (photos, descriptions, rich text) | "Admin should edit everything" | Full CMS scope; image hosting, CDN, rich text editor, SEO fields; disproportionate | Lightweight availability toggle + price edit sufficient for v1 |
| Real-time notifications for every order event | "Admin wants full visibility" | Notification fatigue; critical events (low stock, cancellations) warrant alerts; every order does not | Alert only on critical thresholds; order volume visible on dashboard |
| Multi-location management | "We have 3 dark kitchens" | Multi-tenancy is an architectural concern; not a feature to bolt on | Scope to single-location v1; multi-location requires backend scoping first |

---

## Feature Dependencies

```
[Auth / JWT role routing]
    └──required by──> [Consumer Panel]
    └──required by──> [Kitchen KDS Panel]
    └──required by──> [Delivery Panel]
    └──required by──> [Admin Panel]

[WebSocket connection layer]
    └──required by──> [Consumer: Real-time order status]
    └──required by──> [KDS: Incoming order stream]
    └──required by──> [Admin: Low-stock alerts, live queue widget]

[Consumer: Order placement + confirmation]
    └──required by──> [KDS: Order card display]
    └──required by──> [Delivery: Assigned orders list]
    └──required by──> [Admin: Orders overview]

[KDS: Order state → "ready"]
    └──required by──> [Delivery: Pickup confirmation]
    └──feeds──> [Consumer: Status update "ready for pickup"]

[Delivery: GPS transmission]
    └──required by──> [Consumer: Live map tracking (differentiator)]

[Admin: Inventory levels]
    └──enhances──> [Admin: Low-stock alert]
    └──enables──> [Admin: Menu item availability toggle]
```

### Dependency Notes

- **Auth required before all panels:** JWT role determines which route group loads; implement before any actor panel.
- **WebSocket layer required before real-time features:** All real-time features (KDS stream, consumer status, admin alerts) depend on a working WebSocket client. Build and validate this before per-panel features.
- **Consumer order flow required before KDS, Delivery, Admin:** Nothing appears on downstream panels until orders exist in the system.
- **KDS "ready" state required before Delivery pickup:** Driver pickup confirmation only makes sense after the kitchen signals the order is ready.
- **GPS transmission is Delivery-only dependency for consumer live map:** Consumer live map is a differentiator that depends entirely on Delivery panel GPS loop being operational.

---

## MVP Definition

### Launch With (v1)

Minimum viable product — validates the full order loop from consumer to kitchen to delivery.

- [ ] Auth + role-based routing — foundation for all panels
- [ ] Consumer: Menu browsing (Server Component) — SEO + instant load
- [ ] Consumer: Cart + order placement — without this, nothing flows
- [ ] Consumer: Real-time order status (WebSocket) — core differentiator vs static ordering
- [ ] Kitchen KDS: Incoming orders stream + state transitions — the core kitchen workflow
- [ ] Kitchen KDS: Color-coded timers + audible new-order alert — safety against missed orders
- [ ] Delivery: Assigned orders list + status updates — driver knows what to deliver
- [ ] Delivery: GPS transmission every 10s — enables consumer tracking
- [ ] Admin: Orders overview + revenue chart — operator daily visibility
- [ ] Admin: Inventory table + low-stock alert — prevents overselling

### Add After Validation (v1.x)

Features to add once core loop is proven working in production.

- [ ] Consumer: Live delivery map — trigger: GPS transmission confirmed reliable
- [ ] Consumer: Order history + one-tap reorder — trigger: repeat order rate measurable
- [ ] KDS: Station-based routing — trigger: multi-station kitchen feedback
- [ ] Admin: Food cost % + prep time analytics — trigger: operator requests financial depth
- [ ] Delivery: Proof of delivery photo — trigger: dispute rate data available

### Future Consideration (v2+)

Features to defer until product-market fit is established.

- [ ] Delivery: In-app earnings summary — defer; needs payroll/backend financial model
- [ ] Admin: Inventory restock suggestions — defer; needs usage history data
- [ ] Consumer: Order issue reporting — defer; needs support workflow definition
- [ ] Admin: Order source attribution charts — defer; needs channel integration data

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Auth + JWT role routing | HIGH | LOW | P1 |
| Consumer: Menu (Server Component) | HIGH | LOW | P1 |
| Consumer: Cart + checkout | HIGH | LOW | P1 |
| Consumer: Real-time order status | HIGH | MEDIUM | P1 |
| KDS: Order stream + state transitions | HIGH | MEDIUM | P1 |
| KDS: Color timers + audible alerts | HIGH | LOW | P1 |
| Delivery: Orders list + status updates | HIGH | LOW | P1 |
| Delivery: GPS transmission | HIGH | MEDIUM | P1 |
| Admin: Orders overview | HIGH | LOW | P1 |
| Admin: Inventory table + low-stock alert | HIGH | MEDIUM | P1 |
| Consumer: Live delivery map | HIGH | HIGH | P2 |
| Consumer: Order history + reorder | MEDIUM | MEDIUM | P2 |
| KDS: Station routing | MEDIUM | HIGH | P2 |
| Admin: Revenue analytics | MEDIUM | MEDIUM | P2 |
| Delivery: Proof of delivery photo | MEDIUM | MEDIUM | P2 |
| Admin: Food cost tracking | HIGH | HIGH | P3 |
| Admin: Inventory restock suggestions | MEDIUM | MEDIUM | P3 |
| Consumer: Dietary filter / search | MEDIUM | LOW | P3 |
| KDS: Order volume heat indicator | LOW | HIGH | P3 |

**Priority key:**
- P1: Must have for launch
- P2: Should have, add when possible
- P3: Nice to have, future consideration

---

## Competitor Feature Analysis

| Feature | Deliverect / CloudKitchens | Square for Ghost Kitchens | Our Approach |
|---------|---------------------------|--------------------------|--------------|
| KDS order stream | WebSocket-based, multi-POS aggregation | Tablet KDS with receipt printer support | WebSocket via Elysia Eden Treaty; single-source |
| Consumer status tracking | 5-step progress bar; live ETA | Basic "order accepted/ready" statuses | WebSocket-driven step indicator + optional live map |
| Driver GPS tracking | Continuous background GPS in native app | Partner with third-party dispatch | Web GPS via `watchPosition`; 10s interval; documented web limitation |
| Admin dashboard | Revenue, food cost, channel attribution | Basic sales reports | Recharts financial charts + TanStack Table inventory; phase 1 scoped to revenue + inventory |
| Inventory management | Full ingredient-level deduction | SKU count only | SKU-level stock table with threshold alerts; ingredient-level deferred to v2 |

---

## Sources

- [Kitchen Display System Guide 2026 — Techryde](https://www.techryde.com/blog/kitchen-display-system-guide-2026/)
- [KDS Features You Need — Fresh Technology](https://www.fresh.technology/blog/kitchen-display-system-features-you-need)
- [KDS Explained 2026 — GetQuantic](https://getquantic.com/what-is-a-kds/)
- [KDS Guide 2026 — Delivety](https://delivety.com/blog/kitchen-display-system-guide-what-is-a-kds/)
- [Top Food Delivery App Features 2026 — PeppyOcean](https://www.peppyocean.app/blog/food-delivery-app-features)
- [Order Tracking UX — Just Eat Takeaway Engineering](https://medium.com/jetux/redesigning-our-global-order-tracking-experience-1f0fd7c91418)
- [Real-Time Delivery Tracking Patterns — Radar.com](https://radar.com/blog/real-time-delivery-tracking-for-food-delivery-apps)
- [Restaurant KPI Dashboard — Databox](https://databox.com/restaurant-kpi-dashboard)
- [Cloud Kitchen Software Overview — FoodReady](https://foodready.ai/app/cloud-kitchen-software/)
- [Checkout UX Best Practices 2025 — Baymard Institute](https://baymard.com/blog/current-state-of-checkout-ux)
- [Food Delivery App Challenges 2025 — Goteso](https://www.goteso.com/blog/5-key-challenges-in-food-delivery-app-development-and-how-to-overcome-them/)
- [How to Build a Cloud Kitchen App — GeekyAnts](https://geekyants.com/en-us/blog/how-to-build-a-cloud-kitchen-app-in-the-us-with-real-time-orders-delivery-and-brand-control)

---
*Feature research for: Dark kitchen management frontend (FlashShell) — Consumer, Kitchen KDS, Delivery, Admin*
*Researched: 2026-03-15*
