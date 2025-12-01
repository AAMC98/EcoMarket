# 🔍 Errores Comunes en Gestión de Secretos

Lista de verificación para evitar vulnerabilidades críticas en el manejo de información sensible.

---

### 1. Entropía Baja
**El Error:** Usar contraseñas cortas, predecibles o palabras de diccionario (ej. `password123`, `mysecretkey`).
**La Solución:** Los secretos deben ser cadenas aleatorias largas con alta entropía.
**Comando Recomendado:**
```bash
openssl rand -hex 32
# Genera 64 caracteres hexadecimales (256 bits de entropía)
```

### 2. Leak en Logs
**El Error:** Imprimir variables de entorno o tokens en los logs de la aplicación para "debuggear".
**Ejemplo Peligroso:**
```python
print(f"Conectando a DB con password: {settings.db_pass}") # ❌ JAMÁS HACER ESTO
```
**La Solución:** Configurar filtros en el logger para ocultar datos sensibles y nunca imprimir objetos de configuración completos.

### 3. Mismo Secreto en Todos los Entornos
**El Error:** Usar la misma `JWT_SECRET` o contraseña de base de datos en Desarrollo, Testing y Producción.
**El Riesgo:** Si un desarrollador se ve comprometido (o un entorno de pruebas inseguro), Producción cae.
**La Solución:** Cada entorno debe tener su propio archivo `.env` o entrada en el gestor de secretos con valores únicos.

### 4. Secretos en `docker-compose.yml`
**El Error:** Escribir las credenciales directamente en el archivo de orquestación.
```yaml
environment:
  - DB_PASS=secret123 # ❌ Visible para cualquiera con acceso al repo
```
**La Solución:** Usar interpolación de variables.
```yaml
environment:
  - DB_PASS=${DB_PASS} # ✅ Lee del entorno o archivo .env
```

### 5. Confiar solo en `.gitignore` (Git History)
**El Error:** Creer que agregar un archivo a `.gitignore` borra su historial.
**La Realidad:** Si alguna vez hiciste `git add .env` y luego `git commit`, el secreto vive para siempre en el historial de git (`.git` folder), incluso si luego lo borraste y agregaste al ignore.
**La Solución:** Si un secreto tocó el repositorio (aunque sea por un segundo), **DEBE SER ROTADO (CAMBIADO)** inmediatamente. Herramientas como `BFG Repo-Cleaner` pueden limpiar el historial, pero rotar es más seguro.

---

## 🛡️ Estado Actual de EcoMarket

| Error Común | Estado en Proyecto | Notas |
| :--- | :---: | :--- |
| **Entropía** | ⚠️ A mejorar | Los secretos actuales en `.env` son largos pero legibles. Se recomienda generar nuevos con `openssl`. |
| **Logs** | ✅ Controlado | No se detectaron impresiones explícitas de secretos en el código revisado. |
| **Entornos** | ✅ Soportado | La arquitectura soporta `.env` distintos. Depende de la disciplina del equipo mantenerlos separados. |
| **Docker Compose** | ✅ Seguro | `docker-compose.yml` usa sintaxis `${VAR}`. No hay secretos hardcoded. |
| **Git History** | ❓ A verificar | Asegúrate de no haber commiteado el `.env` antes de agregar el `.gitignore`. |
