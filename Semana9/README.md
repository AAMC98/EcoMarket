# Semana 9: Seguridad Avanzada y Despliegue Seguro (Hito 2) 🛡️

En esta semana final del Hito 2, transformamos EcoMarket de un sistema funcional pero inseguro a una **"Fortaleza Digital"**. Implementamos una arquitectura de producción robusta utilizando **SSL Termination**, **Gestión de Secretos** y **Auditorías de Seguridad**.

## 🎯 Objetivos Alcanzados

1.  **HTTPS & SSL Termination:**
    *   Implementación de **Nginx** como Gateway seguro (Puerto 443).
    *   Configuración de certificados TLS 1.3.
    *   Redirección forzada de HTTP a HTTPS y headers de seguridad (HSTS).
2.  **Gestión de Secretos (12-Factor App):**
    *   Eliminación de credenciales hardcodeadas en el código.
    *   Implementación de variables de entorno (`.env`) y validación con `pydantic-settings`.
3.  **Arquitectura de Producción:**
    *   Aislamiento de microservicios en red privada Docker.
    *   Comunicación interna optimizada (HTTP) vs externa segura (HTTPS).
4.  **Auditoría y Compliance:**
    *   Análisis de vulnerabilidades y remediación.
    *   Documentación técnica de seguridad.

## 🎥 Video Demo (Hito 2)

Aquí se encuentra la demostración del flujo E2E seguro, cubriendo despliegue, HTTPS y autenticación JWT.

*   **🔗 Enlace al Video:** [https://drive.google.com/file/d/181yEsxL6Zo98T6lwBpJvpPQPh9b6Ygut/view?usp=sharing]

## ❓ ¿Dónde está el código de la Semana 9?

A diferencia de las semanas anteriores, la **Semana 9 no introduce un nuevo microservicio aislado**, sino que se enfoca en la **Integración, Configuración y Hardening** de toda la plataforma existente.

Los cambios de código y configuración de esta semana se aplicaron transversalmente en:

1.  **Nginx Gateway (`Semana6/nginx_integrated.conf`):**
    *   Configuración de SSL Termination, certificados y headers de seguridad.
2.  **Docker Compose (`docker-compose.yml`):**
    *   Reconfiguración de puertos (Central API a 8000, Auth a 8002).
    *   Inyección de variables de entorno (`.env`).
3.  **Central API (`Semana5/central_api.py`):**
    *   Adaptación para recibir tráfico HTTP desde el Gateway.
    *   Integración de `app_config.py` para manejo seguro de secretos.
4.  **Auth Service (`Semana8/app.py`):**
    *   Ajustes de puertos y configuración segura.
5.  **Raíz del Proyecto:**
    *   Creación de `.env.example` y carpeta `certs/`.

**Nota:** La carpeta `Semana9/` contiene exclusivamente la **evidencia documental, auditorías e informes** requeridos para la validación del Hito 2.

## 📂 Índice de Documentación Generada

### 📘 Informes Técnicos y Arquitectura
*   **[EVOLUCION_ECOMARKET.md](../EVOLUCION_ECOMARKET.md)**: Resumen ejecutivo de la evolución arquitectónica (Monolito -> Microservicios Seguros).
*   **[RETO_IA_5_ARQUITECTURA_SEGURIDAD.md](./RETO_IA_5_ARQUITECTURA_SEGURIDAD.md)**: Diseño detallado de la arquitectura de seguridad (Diagramas Mermaid).
*   **[INFORME_FLUJO_E2E_SEGURO.md](./INFORME_FLUJO_E2E_SEGURO.md)**: Explicación paso a paso del flujo seguro (Login -> Token -> Datos).
*   **[CONCLUSION_INFORME_HITO_2.md](./CONCLUSION_INFORME_HITO_2.md)**: Conclusiones finales sobre la Tríada CIA y DevOps.

### 🛠️ Guías de Implementación y Troubleshooting
*   **[README_HTTPS.md](./README_HTTPS.md)**: Guía rápida para entender y usar HTTPS en local.
*   **[RETO_IA_4_TROUBLESHOOTING.md](./RETO_IA_4_TROUBLESHOOTING.md)**: Solución al error de certificados autofirmados (`NET::ERR_CERT_AUTHORITY_INVALID`).
*   **[GUIA_SOLUCION_DUDAS.md](./GUIA_SOLUCION_DUDAS.md)**: Respuestas a preguntas frecuentes durante la implementación.
*   **[ERRORES_COMUNES_SECRETOS.md](./ERRORES_COMUNES_SECRETOS.md)**: Qué no hacer con las variables de entorno.

### 🔍 Auditorías y Diagnósticos
*   **[AUDITORIA_FINAL_HITO_2.md](./AUDITORIA_FINAL_HITO_2.md)**: Evaluación final de seguridad (Score: 85/100).
*   **[DIAGNOSTICO_SEGURIDAD_INICIAL.md](./DIAGNOSTICO_SEGURIDAD_INICIAL.md)**: Estado del sistema al inicio de la semana.
*   **[REPORTE_AUDITORIA_SECRETOS.md](./REPORTE_AUDITORIA_SECRETOS.md)**: Análisis de exposición de credenciales.
*   **[AUDITORIA_CODIGO.md](./AUDITORIA_CODIGO.md)**: Revisión estática del código fuente.

### 🧠 Profundización Teórica
*   **[PREGUNTAS_PROFUNDIZACION_FASE1.md](./PREGUNTAS_PROFUNDIZACION_FASE1.md)**: Conceptos básicos de criptografía y HTTPS.
*   **[PREGUNTAS_PROFUNDIZACION_FASE2.md](./PREGUNTAS_PROFUNDIZACION_FASE2.md)**: Gestión de secretos y variables de entorno.
*   **[RESPUESTAS_PROFUNDIZACION_FASE3.md](./RESPUESTAS_PROFUNDIZACION_FASE3.md)**: Arquitectura avanzada, mTLS y HTTP/3.

## 🚀 Cómo Ejecutar el Entorno Seguro

1.  **Certificados:** Asegúrate de tener `server.crt` y `server.key` en la carpeta `certs/`.
2.  **Variables de Entorno:** Crea un archivo `.env` en la raíz basado en `.env.example`.
3.  **Despliegue:**
    ```powershell
    docker-compose up -d --build
    ```
4.  **Acceso:**
    *   **Dashboard Seguro:** [https://localhost/dashboard](https://localhost/dashboard) (Acepta la advertencia de seguridad).
    *   **API Auth:** Interna, accesible vía Gateway.

---
*EcoMarket Hito 2 - Programación Distribuida del Lado Servidor*
