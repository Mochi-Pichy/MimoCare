# 🌱 MimoCare

**MimoCare** es una aplicación móvil de bienestar emocional y seguimiento de hábitos diarios diseñada para acompañarte de forma amable y sin presión. A través de una mascota virtual personalizable (**MIMO**), la app convierte tus momentos de autocuidado, registros emocionales y rutinas saludables en progreso visual y recompensas.

---

## ✨ Características Principales

* **🐾 Compañero Virtual Interactivo:** Elige entre 6 especies distintas (*Original, Gatito, Perrito, Tortuga, Panda y Conejito*) y personaliza su nombre. Puedes acariciarlo, alimentarlo y jugar con él mediante animaciones vectorizadas.
* **🎨 Tienda y Clóset:** Personaliza a tu mascota con accesorios (*lentes, bufanda, coronita, flor, lazo, sombrero*), escenarios animados (*Jardín de Flores, Cielo, Nevado, Atardecer, Noche, Playa*) y 4 paletas de color (*Clásico, Bosque Menta, Atardecer, Noche Cósmica*).
* **📈 Progresión Equilibrada:** Sistema de niveles con experiencia (EXP) progresiva y monedas virtuales que se obtienen al completar hábitos y realizar registros diarios.
* **✅ Gestión de Hábitos:** Crea, edita y da seguimiento a tus hábitos diarios o semanales con metas personalizadas y progreso paso a paso.
* **💛 Check-in Emocional y Bienestar:** Registro diario de estado de ánimo, nivel de energía y notas personales, con historial, estadísticas semanales/mensuales y acceso rápido a líneas de apoyo profesional.
* **🔐 Autenticación Flexible y Privacidad (ARCO):**
  * Inicio de sesión y registro con correo y contraseña (política de mínimo 8 caracteres).
  * **Modo Invitado** con opción de vincular correo posteriormente (`linkWithCredential`) para conservar todo el progreso sin pérdida de datos.
  * Soporte offline mediante caché local y herramientas de exportación o eliminación permanente de datos personales.

---

## 🛠️ Stack Tecnológico

* **Frontend Móvil:** React Native + Expo (Expo Go)
* **Navegación:** React Navigation
* **Gráficos y Animaciones:** `react-native-svg` y Animated API
* **Backend as a Service (BaaS):** Firebase Authentication y Cloud Firestore
* **Almacenamiento Local:** `@react-native-async-storage/async-storage`
* **Iconografía:** `@expo/vector-icons` (Ionicons)

---

## 📁 Estructura del Proyecto

```text
MimoCare/
└── mobile/
    ├── assets/
    ├── src/
    │   ├── components/
    │   │   ├── AddHabitModal.js
    │   │   ├── BreathingCard.js
    │   │   ├── DecorScene.js
    │   │   ├── MimoAvatar.js
    │   │   ├── PetAvatar.js
    │   │   ├── PetPicker.js
    │   │   ├── PetReactionFx.js
    │   │   ├── PetStage.js
    │   │   └── PetSupportBubble.jsx
    │   ├── context/
    │   │   └── AppContext.js
    │   ├── navigation/
    │   │   └── AppNavigator.js
    │   ├── screens/
    │   │   ├── AuthScreen.js
    │   │   ├── BreathingScreen.js
    │   │   ├── CheckInModal.js
    │   │   ├── CheckInScreens.js
    │   │   ├── ClosetScreen.js
    │   │   ├── HabitDetailScreen.js
    │   │   ├── HabitsScreen.js
    │   │   ├── HomeScreen.js
    │   │   ├── OnboardingHabitsScreen.js
    │   │   ├── OnboardingMimoScreen.js
    │   │   ├── SettingsScreen.js
    │   │   ├── StatsScreen.js
    │   │   ├── StoreScreen.js
    │   │   └── SummaryScreen.js
    │   ├── services/
    │   │   ├── api.js
    │   │   └── firebase.js
    │   ├── theme/
    │   │   └── colors.js
    │   └── utils/
    │       ├── catalog.js
    │       ├── habitPresets.js
    │       ├── mimoPhrases.js
    │       └── pets.js
    ├── App.js
    ├── app.json
    ├── index.js
    ├── package.json
    └── README.md
```

---

## 🚀 Instalación y Ejecución

### Requisitos previos
* [Node.js](https://nodejs.org/) (versión LTS recomendada)
* Aplicación **Expo Go** instalada en tu dispositivo iOS o Android (o un emulador configurado)
* Un proyecto configurado en [Firebase Console](https://console.firebase.google.com/) con **Authentication** (Correo/Contraseña y Anónimo habilitados) y **Cloud Firestore**

### Pasos para correr el proyecto

1. **Clona el repositorio y entra a la carpeta móvil:**
   ```bash
   git clone <https://github.com/Mochi-Pichy/MimoCare.git>
   cd MimoCare/mobile
   ```

2. **Instala las dependencias:**
   ```bash
   npm install
   ```

3. **Inicia el servidor de desarrollo de Expo:**
   ```bash
   npx expo start
   ```

4. **Abre la aplicación:**
   Escanea el código QR generado en la terminal utilizando la cámara de tu iPhone o la app **Expo Go** en Android.

---

## 📄 Privacidad y Derechos

MimoCare integra mecanismos para que el usuario mantenga el control total de su información personal, permitiendo consultar, exportar en formato JSON o eliminar definitivamente su cuenta y registros asociados desde la pantalla de **Configuración**.