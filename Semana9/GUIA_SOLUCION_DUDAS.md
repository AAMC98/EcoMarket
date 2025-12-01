# 🚨 ¿Por qué "No Seguro" y Dónde está el Dashboard?

Es normal tener estas dudas. Aquí te explico qué está pasando y cómo proceder.

## 1. ¿Por qué dice "No es seguro"? 🔓
El navegador te muestra esa advertencia porque estás usando un **Certificado Autofirmado** (generado por ti mismo) y no uno comprado a una autoridad (como Verisign o Let's Encrypt).

**Esto es CORRECTO para desarrollo.**
*   **El cifrado funciona:** Tus datos viajan encriptados. Nadie puede leerlos.
*   **La confianza falta:** El navegador solo te avisa "No conozco a quien firmó este certificado".

**Solución:**
1.  Haz clic en **"Configuración avanzada"** o **"Más información"**.
2.  Selecciona **"Continuar a localhost (no seguro)"**.
3.  Verás el candado (quizás con una advertencia), pero la conexión ya es HTTPS.

---

## 2. ¿Dónde está el Dashboard? 📊
Si entras a `https://localhost:8443/`, verás solo texto (JSON) porque esa es la **API**.

Para ver la interfaz gráfica (Dashboard), debes ir a:
👉 **`https://localhost:8443/dashboard`**

---

## 3. ¿Cómo hacer la prueba de Wireshark sin UI? 🦈
No necesitas una interfaz gráfica bonita para probar la seguridad con Wireshark. De hecho, es mejor probar la API directamente.

**El objetivo es ver si tu contraseña viaja en texto plano o cifrada.**

### Pasos para la prueba (Usando Auth Service):

1.  **Abre Wireshark** y empieza a capturar en tu adaptador Loopback.
2.  **Abre Postman** (o usa `curl` en la terminal).
3.  **Envía tus credenciales** al servicio de Autenticación (Puerto 8444):

    **Petición (POST):**
    `https://localhost:8444/login`
    
    **Body (JSON):**
    ```json
    {
      "email": "admin@ecomarket.com",
      "password": "password123"
    }
    ```

4.  **Mira en Wireshark:**
    *   Verás paquetes **TLSv1.3**.
    *   Dentro verás "Application Data".
    *   **NO VERÁS** el texto "password123" por ningún lado. **¡Prueba exitosa!**

### Resumen de URLs para tus pruebas:
*   **Central API (JSON):** `https://localhost:8443/`
*   **Central Dashboard (UI):** `https://localhost:8443/dashboard`
*   **Auth Service (Login):** `https://localhost:8444/login` (Método POST)

---

## 4. Solución al Error 500 (Internal Server Error) 🛠️
Si al entrar al dashboard veías un error 500 en la terminal (`TemplateNotFound`), era porque faltaban los archivos HTML en la carpeta raíz donde ejecutabas el script.

**¡Ya lo he solucionado!** 
He copiado automáticamente las carpetas `templates` y `static` de la Semana 5 a la raíz del proyecto.

**Prueba ahora:**
1. Reinicia el servidor (`python Semana5/central_api.py`).
2. Recarga la página: **`https://localhost:8443/dashboard`**.

---

## 5. ¿Por qué falla `localhost:8000`? (Connection Refused) 🚫
Si intentas entrar a `http://localhost:8000/dashboard` y ves un error de conexión, **¡ES UNA BUENA NOTICIA!**

Significa que tu servidor **ya no escucha en el puerto inseguro**.
*   **Modo Seguro (Actual):** Solo escucha en el puerto **8443** (HTTPS).
*   **Modo Inseguro (Anterior):** Escuchaba en el puerto **8000** (HTTP).

### ¿Necesitas volver a HTTP para tomar capturas "Antes"?
Si necesitas demostrar la inseguridad (ver la contraseña en texto plano en Wireshark), debes apagar el modo seguro temporalmente:

**En PowerShell:**
```powershell
$env:USE_HTTPS_DEV="false"; python Semana5/central_api.py
```
Ahora volverá a funcionar en `http://localhost:8000` (y será inseguro).
