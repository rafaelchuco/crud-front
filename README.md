# Frontend CRUD Usuarios

Frontend web para consumir la API de usuarios (Node.js + Express + Supabase).

## Requisitos

- Node.js 18+
- npm

## Ejecutar en local

```bash
npm install
npm run dev
```

La app se levanta por defecto en `http://localhost:5173`.

## Build de produccion

```bash
npm run build
npm run preview
```

Si necesitas levantarlo como servicio (por ejemplo en Render):

```bash
npm start
```

## Funcionalidades

- Configurar Base URL de la API (se guarda en `localStorage`)
- Health check (`GET /`)
- Listar usuarios (`GET /usuarios`)
- Crear usuario (`POST /usuarios`)
- Editar usuario (`PUT /usuarios/:id`)
- Eliminar usuario (`DELETE /usuarios/:id`)
- Validacion basica de `nombre` y formato de `email`

## URL recomendada

- Produccion backend: `https://crud-rhcq.onrender.com`
