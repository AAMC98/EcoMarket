# Semana 4: Arquitectura Orientada a Eventos y Mensajer�a (RabbitMQ)

Esta semana marca la transici�n de una arquitectura acoplada (HTTP s�ncrono) a una **Arquitectura Orientada a Eventos** utilizando **RabbitMQ**. El objetivo es desacoplar los servicios, mejorar la resiliencia y permitir la escalabilidad horizontal.

##  Documentaci�n de Referencia
- **`semana4.html`**: Gu�a principal sobre el patr�n **Pub/Sub** (Fanout Exchange) para notificaciones de usuarios.
- **`ecomarket_rabbitmq_fundamentado.html`**: El "Journey" hacia las colas de mensajes, justificando la necesidad de RabbitMQ para la fiabilidad en ventas.

##  Objetivos del Taller
1.  **Comprender el Problema**: Analizar por qu� el acoplamiento HTTP s�ncrono no escala (latencia acumulada, fallos en cascada).
2.  **Implementar Pub/Sub**: Usar un *Fanout Exchange* para que un evento (`UsuarioCreado`) notifique a m�ltiples suscriptores (`Email`, `Loyalty`, `Analytics`) sin que el publicador los conozca.
3.  **Garantizar Fiabilidad**: Configurar colas durables, mensajes persistentes y confirmaciones (ACKs) para evitar p�rdida de datos.
4.  **Validar Resiliencia**: Realizar pruebas de caos (matar consumidores, reiniciar RabbitMQ) para verificar la recuperaci�n autom�tica.

##  Estructura del Proyecto

```text
Semana4/
 docker-compose.yml          # Infraestructura (RabbitMQ + Management UI)
 events.py                   # Definici�n de Publishers (Simple, Persistente, Robusto)
 user_publisher.py           # Publicador de eventos de usuario
 email_consumer_simple.py    # Consumidor de Email (Simulado)
 loyalty_consumer_simple.py  # Consumidor de Lealtad (Simulado)
 analytics_consumer.py       # Consumidor de Anal�tica (Reto)
 dead_letter_consumer.py     # Manejo de mensajes fallidos (DLQ)
 scripts/                    # Scripts de utilidad y demo
    demo_quick.ps1          # Script de demostracin rpida
 requirements.txt            # Dependencias (pika, etc.)
 setup_queues.py             # Script para configuración inicial de colas
```

##  Instrucciones de Ejecuci�n (Paso a Paso)

### 1. Infraestructura
Levantar RabbitMQ con Docker Compose:
```powershell
docker-compose up -d
```
*Acceder a la UI de RabbitMQ en: `http://localhost:15672` (user: `ecomarket_user`, pass: `ecomarket_password`).*

### 2. Escenario Pub/Sub (Usuarios)
Este escenario demuestra el desacoplamiento: un evento dispara m�ltiples acciones.

1.  **Iniciar Consumidores** (en terminales separadas):
    ```powershell
    python email_consumer_simple.py
    ```
    ```powershell
    python loyalty_consumer_simple.py
    ```
2.  **Publicar Evento**:
    ```powershell
    python user_publisher.py --nombre "Juan Perez" --email "juan@example.com"
    ```
3.  **Observar**: Ambos consumidores deben procesar el mensaje simult�neamente.

### 3. Pruebas de Resiliencia (Caos)
Sigue las instrucciones de la **Fase 3** en `semana4.html`:
1.  **Persistencia**: Publica un mensaje, reinicia RabbitMQ (`docker restart ...`), luego inicia un consumidor. El mensaje debe procesarse.
2.  **Fallo de Consumidor**: Inicia un consumidor, mata el proceso (`Ctrl+C`) mientras procesa, y rein�cialo. El mensaje debe volver a la cola.

##  Demo R�pida (Script Automatizado)
Para una demostraci�n r�pida del flujo completo (incluyendo reintentos y Dead Letter Queue), puedes usar el script de PowerShell incluido:

```powershell
# Ejecuta demo_quick y abre el management UI al final
.\scripts\demo_quick.ps1 -OpenManagementUI
```
*Nota: Este script usa `FAST_RETRY=1` para acelerar los tiempos de espera de reintento para prop�sitos de demostraci�n.*

##  Entregables
1.  **Cdigo Fuente**: Implementacin de Publishers y Consumers.
2.  **Diagrama de Arquitectura**: Flujo de eventos actualizado (Mermaid).
3.  **Informe de Justificacin**: [Taller4_Justificacion.md](./Taller4_Justificacion.md) - Anlisis de ROI, latencia y desacoplamiento.
4.  **Video Demo**: https://drive.google.com/file/d/1Z-rRrp7p7Iy2BOo8OwkQQHFhcJi9I_Ua/view?usp=sharing

## Diagrama de Arquitectura (Pub/Sub)

```mermaid
graph LR
    User[User Service] -->|Publica 'UsuarioCreado'| Exchange{Fanout Exchange<br/>'user_events'}
    Exchange -->|Copia| QEmail[Queue: email_queue]
    Exchange -->|Copia| QLoyalty[Queue: loyalty_queue]
    Exchange -->|Copia| QAnalytics[Queue: analytics_queue]
    
    QEmail -->|Consume| CEmail[Email Consumer]
    QLoyalty -->|Consume| CLoyalty[Loyalty Consumer]
    QAnalytics -->|Consume| CAnalytics[Analytics Consumer]

    subgraph RabbitMQ
        Exchange
        QEmail
        QLoyalty
        QAnalytics
    end
```
