# 🔗 Actividad Integradora: Flujo E2E Seguro

Este documento detalla el flujo completo de seguridad End-to-End (E2E) implementado en EcoMarket, integrando **HTTPS (TLS)**, **Autenticación JWT** y **Gestión de Secretos**.

## 1. Diagrama de Secuencia del Flujo Seguro

```mermaid
sequenceDiagram
    autonumber
    participant C as 👤 Cliente (Browser)
    participant N as 🛡️ Nginx (Gateway)
    participant A as 🔑 Auth Service
    participant API as 🏢 Central API
    participant ENV as 📄 .env (Secretos)
    participant DB as 🐘 Base de Datos

    Note over C,N: 🔒 Canal Seguro (HTTPS/TLS 1.3)

    %% Paso 1: Login
    C->>N: POST /api/auth/login (Credenciales Cifradas)
    N->>A: Forward (HTTP interno)
    
    %% Paso 2: Validación
    A->>DB: SELECT user WHERE username=...
    DB-->>A: Hash del Password
    A->>A: Verificar Hash (bcrypt)

    %% Paso 3: Firma JWT
    A->>ENV: Leer JWT_SECRET
    ENV-->>A: "super-secreto-seguro"
    A->>A: Firmar Token (HS256)

    %% Paso 4: Respuesta
    A-->>N: Token JWT
    N-->>C: 200 OK {token: "eyJ..."} (Cifrado TLS)

    %% Paso 5: Petición Protegida
    Note over C,N: 🔒 Canal Seguro (HTTPS/TLS 1.3)
    C->>N: GET /products (Header: Bearer eyJ...)
    N->>API: Forward (HTTP interno)

    %% Paso 6: Validación Token
    API->>ENV: Leer JWT_SECRET
    ENV-->>API: "super-secreto-seguro"
    API->>API: Verificar Firma y Expiración

    %% Paso 7: Respuesta Protegida
    API-->>N: JSON [Productos]
    N-->>C: 200 OK (Datos Cifrados)
```

## 2. Descripción Detallada del Flujo

1.  **POST /login vía HTTPS:**
    *   El cliente envía `username` y `password`.
    *   **Wireshark:** Solo vería "Application Data" cifrado (TLS 1.2/1.3). Un atacante en la red Wi-Fi no puede leer las credenciales.
2.  **Validación de Credenciales:**
    *   El servicio de autenticación recibe la petición (desencriptada por Nginx).
    *   Consulta la base de datos para validar el usuario.
3.  **Firma de JWT:**
    *   Si las credenciales son válidas, el servicio genera un JWT.
    *   **Clave:** Usa la variable `JWT_SECRET` cargada desde el archivo `.env` (nunca hardcodeada en el código).
4.  **Retorno del Token:**
    *   El token viaja de regreso al cliente a través del túnel HTTPS establecido por Nginx.
5.  **Acceso a Recurso Protegido (GET /products):**
    *   El cliente almacena el token (ej. LocalStorage) y lo adjunta en el header `Authorization: Bearer <token>`.
    *   La petición viaja cifrada nuevamente.
6.  **Validación del Middleware:**
    *   El servicio `Central API` intercepta la petición.
    *   Usa el **mismo** `JWT_SECRET` del `.env` para verificar que la firma del token sea válida y que no haya expirado.
7.  **Respuesta Segura:**
    *   Si el token es válido, la API procesa la solicitud y devuelve los datos.
    *   Nginx cifra la respuesta antes de enviarla al cliente.

## 3. Análisis de Seguridad

### ¿Qué protege HTTPS?
*   **Objetivo:** **Confidencialidad e Integridad** de los datos en tránsito.
*   **Mecanismo:** Cifrado asimétrico (Handshake) + Simétrico (Data) usando TLS.
*   **¿Qué pasa si falla?**
    *   **Ataque:** Man-in-the-Middle (MitM).
    *   **Consecuencia:** Un atacante puede leer contraseñas, robar tokens de sesión y ver datos sensibles de los usuarios.

### ¿Qué protege JWT?
*   **Objetivo:** **Identidad (Autenticación) y Permisos (Autorización)** de forma "Stateless".
*   **Mecanismo:** Firma digital (HMAC SHA256) que garantiza que el token no ha sido modificado.
*   **¿Qué pasa si falla?**
    *   **Fuga:** Si un atacante roba el token, puede suplantar al usuario (Impersonation) hasta que el token expire.
    *   **Debilidad:** Si se usa un algoritmo débil ("none") o una firma inválida no se chequea, se puede falsificar la identidad.

### ¿Qué protege el .env?
*   **Objetivo:** **Seguridad de la Configuración** y Secretos.
*   **Mecanismo:** Separación de código y configuración (12-Factor App). El archivo `.env` no se sube al control de versiones (`.gitignore`).
*   **¿Qué pasa si falla?**
    *   **Exposición:** Si se sube a GitHub, cualquiera puede ver el `JWT_SECRET` o la contraseña de la base de datos.
    *   **Consecuencia:** Con el `JWT_SECRET`, un atacante puede generar sus propios tokens de "Admin" y tomar control total del sistema.

---
*Documento generado para el Hito 2 - EcoMarket*
