# EcoMarket - Integración Completa (Docker)

Este proyecto integra todas las semanas de trabajo en una arquitectura de microservicios funcional y escalable utilizando Docker Compose.

## Servicios Integrados

| Servicio | Puerto | Descripción | Semana |
|----------|--------|-------------|--------|
| **Central API** | `8000` | Gestión de inventario central (Offline-First). | Semana 5 |
| **Sucursal API** | `8001` | Punto de venta autónomo (Offline-First). | Semana 5 |
| **Auth Service** | `8002` | Servicio de autenticación (JWT). | Semana 8 |
| **RabbitMQ** | `5672` / `15672` | Broker de mensajería para eventos asíncronos. | Semana 4 |
| **Analytics** | N/A | Consumidor de eventos para análisis (Logs). | Semana 4 |

## Instrucciones de Ejecución

1.  **Detener servicios locales**: Asegúrate de que no tengas scripts de Python corriendo en los puertos 8000, 8001 u 8002.
2.  **Construir y levantar**:
    ```powershell
    docker-compose up --build
    ```
3.  **Acceder**:
    *   **Dashboard Central**: [http://localhost:8000](http://localhost:8000)
    *   **Dashboard Sucursal**: [http://localhost:8001](http://localhost:8001)
    *   **RabbitMQ Management**: [http://localhost:15672](http://localhost:15672) (User: `ecomarket_user`, Pass: `ecomarket_password`)

## Flujo de Prueba

1.  Abre el **Dashboard Central** (8000) y loguéate (`admin@ecomarket.com` / `password123`).
2.  Abre el **Dashboard Sucursal** (8001).
3.  Realiza una venta en la Sucursal.
4.  Observa cómo:
    *   El stock local baja inmediatamente (Autonomía).
    *   Se envía un evento a RabbitMQ.
    *   El **Dashboard Central** actualiza su inventario automáticamente (vía Consumidor RabbitMQ).
    *   El servicio de **Analytics** registra el evento en los logs de Docker.

## Arquitectura

```mermaid
graph TD
    User[Usuario] -->|HTTP| Central[Central API :8000]
    User -->|HTTP| Sucursal[Sucursal API :8001]
    User -->|HTTP| Auth[Auth Service :8002]
    
    Central -->|HTTP| Auth
    Sucursal -->|HTTP| Central
    
    Sucursal -->|AMQP| RabbitMQ
    RabbitMQ -->|AMQP| Central
    RabbitMQ -->|AMQP| Analytics[Analytics Consumer]
```
