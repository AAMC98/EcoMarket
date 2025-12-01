# Informe de Diagnóstico de Vulnerabilidades - EcoMarket (Estado Inicial)

**Fecha:** 26 de Noviembre de 2025
**Auditor:** GitHub Copilot
**Contexto:** Inicio de Semana 9

---

## 1. Resumen Ejecutivo
La arquitectura actual de EcoMarket, basada en microservicios con FastAPI y Docker, presenta una base funcional sólida pero carece de controles de seguridad en profundidad necesarios para un entorno de producción. La gestión de secretos y la configuración de red en Docker son los puntos más críticos.

## 2. Matriz de Riesgos Identificados

### 🔴 Riesgos Críticos (Prioridad Inmediata)

#### 1. Gestión Insegura de Secretos (Hardcoded/Env Vars en Texto Plano)
*   **Vector de Ataque:** Un atacante con acceso al repositorio (GitHub) o al servidor (logs de Docker, `docker inspect`) puede obtener `JWT_SECRET`, contraseñas de base de datos y credenciales de RabbitMQ.
*   **Hallazgo:** Se observan valores por defecto en el código (`"secreto_super_seguro_para_desarrollo"`) y variables de entorno definidas en texto plano en `docker-compose.yml`.
*   **Impacto:** Compromiso total del sistema (generación de tokens falsos, robo de datos).

#### 2. Comunicación Interna No Cifrada (HTTP)
*   **Vector de Ataque:** Man-in-the-Middle (MitM) dentro de la red de contenedores o en la red local.
*   **Hallazgo:** La comunicación entre `central-api`, `sucursal-api` y `auth-service` ocurre sobre HTTP estándar.
*   **Impacto:** Intercepción de credenciales y datos sensibles en tránsito.

### 🟡 Riesgos Medios (Prioridad Alta)

#### 3. Superficie de Ataque en Base de Datos
*   **Vector de Ataque:** Movimiento lateral desde un contenedor comprometido hacia la base de datos.
*   **Hallazgo:** El usuario `postgres` (superusuario) se utiliza para la conexión de la aplicación. No hay segregación de usuarios con permisos mínimos (Principio de Menor Privilegio).
*   **Impacto:** Si la API es comprometida (ej. SQL Injection), el atacante tiene control total sobre la DB.

#### 4. Configuración de JWT (Algoritmo Simétrico)
*   **Vector de Ataque:** Fuerza bruta offline o compromiso de clave compartida.
*   **Hallazgo:** Se utiliza `HS256` (clave simétrica). Si un servicio es comprometido y se roba la clave, se pueden falsificar tokens para cualquier otro servicio.
*   **Impacto:** Escalada de privilegios.

### 🟢 Riesgos Bajos (Mejoras Recomendadas)

#### 5. Exposición de Métricas y Logs
*   **Vector de Ataque:** Reconocimiento (Information Disclosure).
*   **Hallazgo:** Logs detallados en consola (`logging.basicConfig(level=logging.INFO)`) que podrían fugar información de estructura interna.
*   **Impacto:** Facilita la planificación de ataques dirigidos.

---

## 3. Priorización y Plan de Acción

### 🚨 Top 1: Secret Management (Lo que debes arreglar PRIMERO)
**Por qué:** Es la llave maestra del reino. Si las claves son públicas o fáciles de obtener, ningún otro control de seguridad importa.
**Acción:** Migrar de variables de entorno en texto plano a **Docker Secrets** o un gestor de bóveda (Vault), y eliminar valores por defecto en el código.

### 🚨 Top 2: Principio de Menor Privilegio en DB
**Por qué:** Limita el daño en caso de una brecha.
**Acción:** Crear usuarios de base de datos específicos para cada servicio (`app_user` vs `admin_user`) con permisos restringidos a solo lo necesario (CRUD básico).

---

## 4. Métricas de Éxito (Definition of Done)

Para considerar estas vulnerabilidades mitigadas, al final de la semana deberás verificar:

1.  **Secretos:** Ejecutar `docker inspect` en los contenedores y confirmar que NO se ven las contraseñas en la sección `Env`.
2.  **Código:** Una búsqueda de texto (grep) en el repositorio no debe arrojar ninguna contraseña hardcodeada.
3.  **Base de Datos:** Intentar borrar una tabla (`DROP TABLE`) desde la conexión de la API y recibir un error de permisos denegados.
4.  **Escaneo:** Ejecutar una herramienta de análisis estático (SAST) como `bandit` o `trivy` y obtener cero hallazgos de severidad Alta/Crítica.
