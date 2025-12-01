# EcoMarket - Sistema Distribuido de Gestión de Inventario

Este repositorio contiene el desarrollo completo del proyecto **EcoMarket**, una plataforma distribuida para la gestión de inventario y ventas en múltiples sucursales. El proyecto ha evolucionado semana a semana, integrando conceptos de sistemas distribuidos como APIs REST, Sockets, Mensajería Asíncrona (RabbitMQ), Autenticación JWT y Arquitectura Orientada a Eventos.

## 🚀 Estado Final del Proyecto (Integración Completa)

Actualmente, el proyecto opera bajo una **Arquitectura Orientada a Eventos (Event-Driven)** totalmente integrada y contenerizada.

### Servicios Activos
1.  **Secure Gateway (Nginx - Puerto 443)**:
    *   Punto de entrada único y seguro (HTTPS).
    *   Terminación SSL y balanceo de carga.
2.  **Central API (Puerto 8000)**:
    *   Gestión centralizada de inventario y productos.
    *   Dashboard administrativo con diseño moderno ("Emerald").
    *   Suscriptor de eventos de ventas para actualización en tiempo real.
3.  **Sucursal API (Puerto 8001)**:
    *   Operación autónoma (funciona sin conexión a la central).
    *   Gestión de inventario local y procesamiento de ventas.
    *   Publicador de eventos de ventas a RabbitMQ (Patrón Pub/Sub).
4.  **Auth Service (Puerto 8002)**:
    *   Servicio de autenticación centralizado con JWT (JSON Web Tokens).
    *   Manejo de roles (Admin/Cliente) y renovación de tokens.
5.  **RabbitMQ (Puerto 5672/15672)**:
    *   Broker de mensajería para desacoplar servicios.
    *   Uso de *Fanout Exchange* para distribuir eventos de ventas a múltiples consumidores.
6.  **Analytics Consumer**:
    *   Servicio en segundo plano que procesa eventos de ventas para análisis de datos.

### Arquitectura de Comunicación
*   **Venta en Sucursal** ➔ **RabbitMQ (Exchange: `sales_events`)** ➔ **Central API** (Actualiza Stock) + **Analytics** (Registra Datos).
*   **Frontend** ➔ **Auth Service** (Login/JWT) ➔ **APIs** (Acceso protegido).

---

## 🛠️ Ejecución del Sistema Completo

El proyecto está configurado para ejecutarse con **Docker Compose** desde la raíz.

### Prerrequisitos
*   Docker y Docker Compose instalados.

### Pasos para Iniciar
1.  Clonar el repositorio.
2.  Ejecutar el siguiente comando en la raíz del proyecto:
    ```powershell
    docker-compose up --build -d
    ```
3.  Acceder a los servicios:
    *   **Secure Gateway (Recomendado)**: [https://localhost/dashboard](https://localhost/dashboard) (Redirige a Central Dashboard)
    *   **Central Dashboard (Directo)**: [http://localhost:8000](http://localhost:8000)
    *   **Sucursal Dashboard**: [http://localhost:8001](http://localhost:8001)
    *   **RabbitMQ Management**: [http://localhost:15672](http://localhost:15672) (User: `ecomarket_user`, Pass: `ecomarket_password`)
    *   **Documentación API Auth**: [http://localhost:8002/docs](http://localhost:8002/docs)

---

## 📚 Historial de Desarrollo (Por Semanas)

El proyecto se construyó siguiendo un plan de estudios progresivo:

*   **[Semana 1: Introducción](./Semana1/README.md)** - Fundamentos y configuración del entorno.
*   **[Semana 2: Sockets](./Semana2/README.md)** - Comunicación bajo nivel TCP/UDP (Prototipos iniciales).
*   **[Semana 3: API REST](./Semana3/README.md)** - Construcción del núcleo con FastAPI y Jinja2.
*   **[Semana 4: Mensajería](./Semana4/README.md)** - Implementación de RabbitMQ y desacoplamiento.
*   **[Semana 5: Monitoreo](./Semana5/README.md)** - Dashboards y métricas.
*   **[Semana 8: Seguridad](./Semana8/README.md)** - Implementación de Autenticación JWT y seguridad.
*   **[Semana 9: Despliegue Seguro](./Semana9/README.md)** - HTTPS, SSL Termination, Secretos y Auditoría Final.

## Tecnologías Clave
*   **Backend**: Python (FastAPI), Pydantic.
*   **Frontend**: HTML5, CSS3 (Variables, Flexbox/Grid), JavaScript (ES6+).
*   **Infraestructura**: Docker, Docker Compose, Nginx (Reverse Proxy).
*   **Mensajería**: RabbitMQ (Pika).
*   **Seguridad**: PyJWT, OAuth2, TLS 1.3.

---
*Proyecto desarrollado para la asignatura de Programación Distribuida del Lado Servidor.*
