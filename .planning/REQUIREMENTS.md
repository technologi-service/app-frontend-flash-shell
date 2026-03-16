# Requirements: FlashShell Frontend

**Defined:** 2026-03-15
**Core Value:** El pedido fluye desde el cliente hasta la cocina y el repartidor en tiempo real, con cada actor viendo exactamente lo que necesita y sin errores de contrato entre frontend y backend.

> **Constraint fundamental:** Este frontend es un consumidor puro de la API Elysia. No existe lógica de backend en Next.js — sin API routes propias, sin Server Actions que modifiquen datos. Toda comunicación (REST y WebSocket) va exclusivamente a través de Eden Treaty hacia el backend FlashShell.

## v1 Requirements

### Foundation

- [x] **FOUND-01**: El cliente Eden Treaty está configurado en `src/lib/api.ts` con el tipo `App` del backend Elysia importado
- [x] **FOUND-02**: El tipo compartido con el backend produce errores de compilación si se accede a rutas o campos inexistentes (smoke test)
- [x] **FOUND-03**: El auth routing via `proxy.ts` / `middleware.ts` decodifica el JWT y redirige al Route Group correcto según el rol del usuario
- [ ] **FOUND-04**: Los Route Groups `(consumer)`, `(kitchen)`, `(delivery)` y `(admin)` están scaffoldeados con layouts y `<Providers>` aislados por actor
- [ ] **FOUND-05**: Shadcn/UI está instalado correctamente sobre Tailwind 4 (canary CLI) y los componentes base renderizan sin errores
- [x] **FOUND-06**: El patrón de hook WebSocket base está establecido con cleanup correcto en `useEffect` (sin memory leaks)
- [x] **FOUND-07**: Las variables de entorno para la URL del backend y WebSocket están configuradas para desarrollo y producción en Vercel

### Consumer Panel

- [ ] **CONS-01**: El usuario puede ver el menú completo renderizado como Server Component (HTML completo en la respuesta del servidor para SEO)
- [ ] **CONS-02**: El usuario puede agregar y quitar items del carrito sin perder el estado al refrescar la página (Zustand + localStorage)
- [ ] **CONS-03**: El usuario puede completar el flujo de pedido: confirmar items, ingresar dirección de entrega y enviar la orden al backend
- [ ] **CONS-04**: El usuario recibe confirmación visual tras colocar un pedido exitosamente
- [ ] **CONS-05**: El usuario puede ver el estado de su pedido en tiempo real via WebSocket (preparando → listo → en camino → entregado)

### Kitchen Panel (KDS)

- [ ] **KDS-01**: El chef recibe pedidos nuevos en tiempo real via WebSocket sin necesidad de recargar la página
- [ ] **KDS-02**: El chef puede cambiar el estado de un pedido (aceptar → en preparación → listo) con actualización optimista y rollback en caso de error
- [ ] **KDS-03**: La cocina recibe una alerta sonora al llegar un pedido nuevo (requiere interacción previa del usuario para desbloquear AudioContext)
- [ ] **KDS-04**: Cada pedido muestra el tiempo transcurrido con código de color (verde → amarillo → rojo) según la urgencia
- [ ] **KDS-05**: El panel de cocina tiene un layout de alta densidad en modo oscuro forzado, optimizado para pantallas de cocina

### Delivery Panel

- [ ] **DEL-01**: El repartidor puede ver la lista de pedidos asignados a él con dirección del cliente y estado actual
- [ ] **DEL-02**: Al activar una entrega, el panel transmite las coordenadas GPS del dispositivo al backend via Eden Treaty cada 10 segundos
- [ ] **DEL-03**: El repartidor puede actualizar el estado del pedido (en camino → entregado) desde el panel
- [ ] **DEL-04**: El panel ofrece un botón de navegación que abre Google Maps / Waze con la dirección del cliente prellenada

### Admin Panel

- [ ] **ADM-01**: El administrador puede ver un resumen de los pedidos del día con filtros por estado y periodo
- [ ] **ADM-02**: El administrador puede ver un gráfico de ingresos por periodo
- [ ] **ADM-03**: El administrador puede ver y filtrar el inventario en una tabla interactiva con indicadores de stock bajo
- [ ] **ADM-04**: El administrador recibe alertas en tiempo real via WebSocket para eventos críticos (stock bajo, cancelaciones)

## v2 Requirements

### Consumer — Diferenciadores

- **CONS-V2-01**: El usuario puede ver la ubicación del repartidor en un mapa en tiempo real (requiere GPS del delivery funcionando)
- **CONS-V2-02**: El usuario puede ver su historial de pedidos y reordenar con un toque
- **CONS-V2-03**: El usuario puede filtrar el menú por categoría o restricciones dietéticas

### Kitchen — Diferenciadores

- **KDS-V2-01**: Los pedidos se enrutan automáticamente a la estación de cocina correspondiente (requiere soporte del backend)
- **KDS-V2-02**: El chef puede hacer "bump to done" con un solo gesto deslizante

### Delivery — Diferenciadores

- **DEL-V2-01**: El repartidor puede subir una foto como comprobante de entrega

### Admin — Diferenciadores

- **ADM-V2-01**: Dashboard de analytics avanzado: tiempo promedio de preparación, costo de alimentos %
- **ADM-V2-02**: Atribución de pedidos por canal de origen

## Out of Scope

| Feature | Reason |
|---------|--------|
| API routes en Next.js | Este frontend es consumidor puro — toda lógica de backend vive en Elysia |
| Server Actions que modifiquen datos | Las mutaciones van exclusivamente via Eden Treaty al backend Elysia |
| Lógica de procesamiento de pagos | El backend maneja la lógica de pago; el frontend solo inicia el flujo |
| App móvil nativa | Web-first; responsivo y PWA-ready si aplica, pero sin builds nativos |
| Sistema de auth propio | El backend emite JWT con rol; el frontend solo lo decodifica para routing |
| Backend FlashShell | Repositorio separado, no se modifica desde este proyecto |
| Multi-location / multi-tenant | Fuera del alcance de v1 |
| POS terminal / caja registradora | Alta complejidad, no es el core de una dark kitchen |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| FOUND-01 | Phase 1 | Complete |
| FOUND-02 | Phase 1 | Complete |
| FOUND-03 | Phase 1 | Complete |
| FOUND-04 | Phase 1 | Pending |
| FOUND-05 | Phase 1 | Pending |
| FOUND-06 | Phase 1 | Complete |
| FOUND-07 | Phase 1 | Complete |
| CONS-01 | Phase 2 | Pending |
| CONS-02 | Phase 2 | Pending |
| CONS-03 | Phase 2 | Pending |
| CONS-04 | Phase 2 | Pending |
| CONS-05 | Phase 2 | Pending |
| KDS-01 | Phase 3 | Pending |
| KDS-02 | Phase 3 | Pending |
| KDS-03 | Phase 3 | Pending |
| KDS-04 | Phase 3 | Pending |
| KDS-05 | Phase 3 | Pending |
| DEL-01 | Phase 4 | Pending |
| DEL-02 | Phase 4 | Pending |
| DEL-03 | Phase 4 | Pending |
| DEL-04 | Phase 4 | Pending |
| ADM-01 | Phase 5 | Pending |
| ADM-02 | Phase 5 | Pending |
| ADM-03 | Phase 5 | Pending |
| ADM-04 | Phase 5 | Pending |

**Coverage:**
- v1 requirements: 26 total
- Mapped to phases: 26
- Unmapped: 0 ✓

---
*Requirements defined: 2026-03-15*
*Last updated: 2026-03-15 after initial definition*
