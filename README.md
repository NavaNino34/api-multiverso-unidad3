# API del Multiverso — Seguridad y Despliegue con Docker

API REST desarrollada en Node.js y Express que gestiona personajes, héroes y misiones del multiverso con autenticación mediante GitHub OAuth, tokens JWT, control de acceso por roles (director, comandante, agente) y contenerización con Docker.

## Requisitos previos

- Docker Desktop instalado y en ejecución
- Archivo .env basado en .env.example con las credenciales reales

## Despliegue con Docker

1. Clonar el repositorio y entrar a la carpeta del proyecto:
   git clone [https://github.com/NavaNino34/api-multiverso-unidad3.git](https://github.com/NavaNino34/api-multiverso-unidad3.git)
   cd api-multiverso-unidad3

2. Crear el archivo .env a partir de .env.example y completar las variables (PORT, SECRET_KEY, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, CALLBACK_URL).

3. Construir la imagen Docker etiquetada (v1.0 y latest):
   docker build -t api-multiverso:v1.0 -t api-multiverso:latest .

4. Ejecutar el contenedor pasando las variables de entorno y publicando el puerto 3000:
   docker run -d --name multiverso-api --env-file .env -p 3000:3000 api-multiverso:v1.0

5. Verificar que el contenedor esté activo y revisar sus registros:
   docker ps
   docker logs multiverso-api

## Sección de Liberación

- Pruebas ejecutadas sobre el contenedor:
  - Consultas públicas (GET /api/heroes, GET /api/personajes, GET /api/misiones) con respuesta 200 OK.
  - Flujo de autenticación mediante GitHub OAuth (/auth/github y /auth/github/callback) con emisión de JWT válido.
  - Validación de errores en endpoints protegidos: 400 Bad Request (datos incompletos), 401 Unauthorized (sin token o token alterado), 403 Forbidden (rol agente sin permisos) y 404 Not Found (recurso inexistente).
  - Revisión de salida y comportamiento del servidor mediante docker ps y docker logs.

- Cambio verificado tras modificar y reconstruir:
  - Se actualizó el mensaje de respuesta de GET /api/heroes ("Lista pública de héroes - Despliegue Docker v1.0"), se reconstruyó la imagen (docker build) y se recreó el contenedor (docker run). Se comprobó que el cambio se refleja correctamente y que las operaciones protegidas (POST /api/heroes con JWT válido) continúan funcionando sin regresiones.

- Políticas de seguridad y control de cambios aplicadas:
  - Control de versiones en Git/GitHub con commits descriptivos.
  - Versionado y etiquetado de imágenes Docker (api-multiverso:v1.0 y api-multiverso:latest).
  - Separación de configuración y secretos por entorno mediante .env (excluido en .gitignore y .dockerignore) y plantilla .env.example sin claves reales.
  - Exclusión de dependencias locales (node_modules) en el repositorio y en el contexto de construcción de Docker.

- Herramientas empleadas para probar y liberar:
  - Desarrollo: Node.js, Express 5, jsonwebtoken, dotenv.
  - Pruebas: Postman (pruebas funcionales, de integración, roles, errores y regresión).
  - Contenerización y liberación: Docker Desktop (Dockerfile, .dockerignore, etiquetas de imagen) y Git/GitHub.