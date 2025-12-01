# Evolución: De API Insegura a Fortaleza Digital

Este documento resume la evolución arquitectónica del proyecto EcoMarket a lo largo de las 9 semanas de desarrollo, destacando la transición desde un monolito inseguro hasta una arquitectura de microservicios distribuida y segura.

## EVOLUCIÓN DE ECOMARKET: Semanas 1-9
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

### SEMANAS 1-4 (Monolito):
```text
┌────────────────────────────────────────┐
│           MONOLITO                     │
│  ┌──────────────────────────────────┐  │
│  │  • Sesiones en memoria           │  │
│  │  • Contraseñas en código         │  │
│  │  • HTTP sin cifrar               │  │
│  │  • Un solo servidor              │  │
│  └──────────────────────────────────┘  │
│                                        │
│  🔴 Problemas:                         │
│  • No escala horizontalmente          │
│  • Secretos expuestos en Git          │
│  • Datos viajan en texto plano        │
│  • Sin autenticación robusta          │
└────────────────────────────────────────┘
```

### SEMANAS 5-7 (Distribuido sin Seguridad):
```text
┌────────────────────────────────────────┐
│         LOAD BALANCER                  │
└───────────┬───────────┬───────────┬────┘
            │           │           │
   ┌────────▼──┐  ┌─────▼────┐  ┌──▼───────┐
   │ Servicio 1│  │Servicio 2│  │Servicio 3│
   └─────┬─────┘  └────┬─────┘  └────┬─────┘
         │             │              │
         └─────────────┼──────────────┘
                       │
         ┌─────────────▼─────────────┐
         │  BD Replicada/Sharded     │
         └───────────────────────────┘

   🟡 Mejoras:
   • Escala horizontalmente ✅
   • Alta disponibilidad ✅
   
   🔴 Pero aún:
   • Secretos hardcodeados
   • HTTP sin cifrar
   • Sin autenticación distribuida
```

### SEMANAS 8-9 (Distribuido + Seguro):
```text
┌─────────────────────────────────────────────────────────────────────────┐
│                                                                         │
│   📱 Clientes                                                           │
│       │                                                                 │
│       │ HTTPS (TLS 1.3) 🔒                                              │
│       ▼                                                                 │
│   ┌───────────────────────────────────────────────────┐                │
│   │         NGINX (SSL Termination)                    │                │
│   │         + Let's Encrypt Certs                      │                │
│   │         + Rate Limiting                            │                │
│   └───────────────────┬───────────────────────────────┘                │
│                       │                                                 │
│          HTTP interno (o mTLS para Zero Trust)                          │
│                       │                                                 │
│   ┌───────────────────┼───────────────────────────────┐                │
│   │                   │                               │                 │
│   │  ┌────────────────▼───────────────────────────┐   │                │
│   │  │           JWT Middleware                    │   │                │
│   │  │    (Valida tokens en cada servicio)        │   │                │
│   │  └────────────────────────────────────────────┘   │                │
│   │                   │                               │                 │
│   │     ┌─────────────┼─────────────┐                │                 │
│   │     │             │             │                │                 │
│   │ ┌───▼───┐    ┌────▼────┐   ┌────▼────┐          │                 │
│   │ │ Auth  │    │Productos│   │ Órdenes │          │                 │
│   │ │Service│    │ Service │   │ Service │          │                 │
│   │ └───────┘    └─────────┘   └─────────┘          │                 │
│   │                                                  │                 │
│   │              RED PRIVADA                         │                 │
│   └──────────────────────────────────────────────────┘                │
│                       │                                                 │
│   ┌───────────────────▼────────────────────────────┐                   │
│   │              BD Replicada                       │                   │
│   │         (Conexión cifrada TLS)                 │                   │
│   └────────────────────────────────────────────────┘                   │
│                                                                         │
│   ┌────────────────────────────────────────────────┐                   │
│   │    🔐 Gestión de Secretos                      │                   │
│   │    (.env / Vault / Cloud Secrets Manager)      │                   │
│   │    • JWT_SECRET                                │                   │
│   │    • DB_PASSWORD                               │                   │
│   │    • API_KEYS                                  │                   │
│   └────────────────────────────────────────────────┘                   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### ✅ RESULTADO FINAL:
*   **Escalabilidad horizontal sin límites** (Sem 5-6)
*   **Alta disponibilidad con replicación** (Sem 7)
*   **Autenticación distribuida con JWT** (Sem 8)
*   **Comunicación cifrada con HTTPS** (Sem 9)
*   **Secretos protegidos y rotables** (Sem 9)
*   **Auditable y compliant** (GDPR, PCI-DSS)
