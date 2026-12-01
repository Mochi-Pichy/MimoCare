# MIMOCARE — Bienestar a tu ritmo

**MIMOCARE** es una aplicación móvil multiplataforma diseñada para transformar el autocuidado en una experiencia personal, flexible y libre de juicios. A diferencia de las aplicaciones tradicionales que generan frustración o culpa ante el incumplimiento, MIMOCARE apuesta por el refuerzo positivo mediante un compañero virtual interactivo (**MIMO**) que evoluciona contigo y refleja tu estado emocional sin penalizarte.

## Características principales
* **Compañero virtual adaptativo (MIMO):** Mascota personalizable (especie, nombre y accesorios) cuyo estado de ánimo y energía responden a tus hábitos y check-ins diarios, invitándote al descanso cuando lo necesitas.
* **Hábitos flexibles sin culpa:** Selección y seguimiento de rutinas diarias (hidratación, actividad física, sueño, pausas de respiración) con sistema de rachas flexibles (1 día libre semanal) y omisión sin castigo.
* **Check-in y diario emocional:** Registro rápido (en máximo 3 toques) de estado de ánimo, nivel de energía y causas emocionales, incluyendo visualización de líneas de apoyo profesional en caso de ánimo bajo prolongado.
* **Gamificación consciente:** Sistema de experiencia (XP), niveles y monedas canjeables por accesorios para tu compañero virtual.
* **Funcionamiento Offline-First:** Registro completo de hábitos y emociones sin conexión a internet con sincronización posterior, además de soporte para modo invitado y modo oscuro.

## Estructura del repositorio
* `backend/`: API REST con Node.js, Express y SQLite (`better-sqlite3`).
* `mobile/`: Aplicación móvil (en desarrollo).

## Ejecutar el Backend
```bash
cd backend
npm install
npm start