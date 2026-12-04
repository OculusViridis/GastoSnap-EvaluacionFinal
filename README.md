# GastoSnap — Control de Gastos Personales

Aplicación móvil híbrida desarrollada con **Ionic**, **Angular (Standalone Components)**, **TypeScript** y **Capacitor**, conectada a un backend REST propio en **Node.js + Express** y base de datos **PostgreSQL**.

**Estudiante:** Pablo Fernando Contreras Guillermo  
**Carné:** 202407381  
**Universidad:** Universidad Da Vinci de Guatemala — Facultad de Ingeniería, Industria y Tecnología  
**Curso:** Desarrollo Movil

---

## Arquitectura del Proyecto

```text
GastoSnap/
├── backend/                  # API REST (Node.js + Express + PostgreSQL + Multer + JWT)
│   ├── src/
│   │   ├── config/           # Conexión a PostgreSQL (pg)
│   │   ├── middlewares/      # Validación JWT y carga de imágenes (Multer)
│   │   ├── routes/           # Endpoints /auth y /gastos
│   │   ├── app.js            # Configuración de Express, CORS y estáticos (/uploads)
│   │   └── server.js         # Punto de entrada del servidor (puerto 3000)
│   ├── uploads/              # Almacenamiento persistente de recibos fotográficos
│   ├── docker-compose.yml    # Contenedor PostgreSQL 16
│   ├── init.sql              # Esquema relacional (tablas usuarios y gastos)
│   └── .env.example          # Plantilla de variables de entorno
└── mobile/                   # Aplicación Móvil Híbrida (Ionic + Angular + Capacitor Android)
    ├── android/              # Proyecto nativo Android generado por Capacitor
    └── src/
        ├── app/
        │   ├── guards/       # Protección de rutas privadas (authGuard)
        │   ├── interceptors/ # Inyección de Authorization Bearer Token
        │   ├── models/       # Interfaces TypeScript (Gasto, Usuario)
        │   ├── pages/        # Standalone Components (Login, Registro, Gastos, NuevoGasto)
        │   └── services/     # Comunicación HTTP con API REST (AuthService, GastosService)
        ├── environments/     # Configuración de URL del backend
        └── theme/            # Tema personalizado (#0F766E) en variables.scss
```

## Características Implementadas
- **Autenticación y Seguridad:** Registro e inicio de sesión mediante Template-Driven Forms (`ngModel`, `ngForm`), contraseñas encriptadas con `bcryptjs`, persistencia de sesión con `@capacitor/preferences`, `AuthInterceptor` y `authGuard`.
- **Gestión de Gastos (Reactive Forms):** Formulario reactivo construido con `FormBuilder`, validador personalizado para impedir fechas futuras y validación condicional dinámica en el campo Nota (obligatoria cuando la categoría es `Otros`).
- **Captura de Recibos con Cámara Nativa:** Integración con `@capacitor/camera` (`quality: 60`, `width: 1024`), solicitud de permisos, vista previa y obligatoriedad de fotografía para gastos mayores o iguales a Q100.00.
- **Listado y Filtrado:** Visualización en `ion-card` con `ion-chip` por categoría, miniatura del comprobante, cálculo dinámico del total acumulado en Quetzales (Q), filtro por categoría y eliminación con confirmación (`ion-alert`).

## Endpoints del Backend
| Método | Ruta | Protección | Descripción |
|---|---|---|---|
| POST | `/auth/registro` | Pública | Registra un nuevo usuario encriptando la contraseña. |
| POST | `/auth/login` | Pública | Autentica credenciales y devuelve el token JWT. |
| POST | `/gastos` | JWT (Bearer) | Crea un gasto (`multipart/form-data`), exigiendo imagen si `monto >= 100`. |
| GET | `/gastos` | JWT (Bearer) | Lista los gastos pertenecientes al usuario autenticado. |
| DELETE | `/gastos/:id` | JWT (Bearer) | Elimina un gasto verificando que pertenezca al usuario autenticado. |

## Guía de Ejecución Local

### 1. Base de Datos (PostgreSQL con Docker)
```bash
cd backend
docker compose up -d
```

### 2. Servidor Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
El servidor quedará escuchando en `http://localhost:3000`.

### 3. Aplicación Móvil (Android / Emulador)
```bash
cd mobile
npm install
npm run build
npx cap sync android
adb reverse tcp:3000 tcp:3000
npx cap open android
```
Ejecuta el proyecto desde Android Studio sobre un emulador o dispositivo físico con cámara habilitada.
