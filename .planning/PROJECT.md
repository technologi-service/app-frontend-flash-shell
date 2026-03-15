# FlashShell Frontend

## What This Is

Frontend unificado en Next.js 15 (App Router) para la plataforma de dark kitchen FlashShell. Provee experiencias separadas y optimizadas para 4 actores — Consumer, Chef, Delivery y Admin — consumiendo el backend Elysia mediante Eden Treaty para garantizar Type-Safety End-to-End. Si el backend cambia, el frontend lo detecta en compilación.

## Core Value

El pedido fluye desde el cliente hasta la cocina y el repartidor en tiempo real, con cada actor viendo exactamente lo que necesita y sin errores de contrato entre frontend y backend.

## Requirements

### Validated

- ✓ Next.js App Router scaffolded — existing
- ✓ Tailwind CSS 4 configurado — existing
- ✓ TypeScript strict mode habilitado — existing
- ✓ Bun como package manager — existing

### Active

#### Infraestructura Base
- [ ] Eden Treaty configurado como cliente de API compartido (`src/lib/api.ts`) con tipos del backend externo
- [ ] Route Groups configurados: `(consumer)`, `(kitchen)`, `(delivery)`, `(admin)`
- [ ] Shadcn/UI instalado y configurado con tokens Tailwind
- [ ] Zustand configurado para estado global (carrito + sesión)
- [ ] Auth routing: JWT del backend determina el panel de destino tras login

#### Panel Consumer
- [ ] Menú renderizado como Server Component (SEO optimizado, carga instantánea)
- [ ] Carrito de compras con estado persistente (Zustand)
- [ ] Flujo de pedido: confirmación y pago
- [ ] Seguimiento de estado del pedido en tiempo real (WebSocket: preparando → listo → en camino)

#### Panel Kitchen (KDS)
- [ ] Vista de pedidos entrantes en tiempo real (WebSocket)
- [ ] Actualización de estado del pedido por el chef (aceptar, en preparación, listo)
- [ ] Alertas sonoras y visuales para pedidos nuevos
- [ ] UI de alta densidad en modo oscuro

#### Panel Delivery
- [ ] Lista de pedidos asignados al repartidor
- [ ] Envío de coordenadas GPS al backend cada 10 segundos vía Eden Treaty
- [ ] Vista de mapa con ruta al cliente
- [ ] Actualización de estado de entrega (en camino, entregado)

#### Panel Admin
- [ ] Dashboard financiero con gráficos (Recharts)
- [ ] Tabla de inventario con filtrado y ordenamiento (TanStack Table)
- [ ] Alertas en tiempo real para eventos críticos (WebSocket: stock bajo, etc.)

### Out of Scope

- Backend FlashShell — repositorio separado, se consume como API externa
- App móvil nativa — web-first, mobile vía responsive/PWA si aplica
- Procesamiento de pagos en frontend — el backend maneja la lógica de pago
- Autenticación propia — el backend emite JWT con rol incluido

## Context

- El backend Elysia está en desarrollo paralelo en un repositorio separado. Los tipos del `App` de Elysia se importan desde el backend para mantener el contrato type-safe.
- El proyecto está scaffolded como Create Next App vacío — todo el código de aplicación se construirá desde cero.
- Los actores se diferencian por rol en el JWT devuelto por el backend; el frontend solo redirige según el rol.
- Todos los flujos en tiempo real usan WebSockets nativos de Elysia expuestos vía Eden Treaty.
- Package manager: Bun. Deploy target: Vercel (compatible con Server Components y App Router).

## Constraints

- **Stack**: Next.js 15, React 19, TypeScript 5, Tailwind 4, Bun — ya configurados, no cambiar
- **API Client**: Eden Treaty exclusivamente — no usar fetch directo para endpoints del backend
- **Deploy**: Vercel — arquitectura debe ser compatible (Edge/Node runtime, no long-running processes)
- **Backend**: API externa en repo separado — el frontend no modifica ni controla el backend
- **Real-time**: WebSockets gestionados por Elysia; el frontend solo se conecta como cliente

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Eden Treaty sobre fetch | Type-safety end-to-end: cambios en backend se detectan en compilación, no en runtime | — Pending |
| Route Groups por actor | Separación de concerns sin mezclar lógica; permite layouts, middleware y bundles distintos por panel | — Pending |
| Zustand sobre Redux/Context | Estado ligero suficiente para carrito y sesión; evita overhead de Redux en un proyecto sin estado global complejo | — Pending |
| Server Components para menú | SEO e indexabilidad del catálogo de productos; carga instantánea sin JS en el cliente | — Pending |
| Shadcn/UI como base de componentes | Componentes headless copiados al repo (no librería externa), máximo control y compatibilidad con Tailwind 4 | — Pending |

---
*Last updated: 2026-03-15 after initialization*
