# KP Hoops Mobile

App nativa Android/iOS para KP Hoops, construida con React Native + Expo.
Consume la API de `https://hoops-project.onrender.com`.

## Correr en desarrollo

```bash
npm install
npx expo start
```

Escanea el QR con la app **Expo Go** en tu telefono, o presiona `a` para abrir en un emulador Android.

## Cambiar la URL del backend

Edita `BASE_URL` en `src/api/client.js`.

## Generar el APK para Play Store

```bash
npm install -g eas-cli
eas login
eas build --platform android
```

## Estructura

```
src/
  api/client.js        Cliente HTTP + manejo de token (SecureStore)
  context/             AuthContext (sesion global)
  navigation/          Tabs + stack
  screens/             Una pantalla por archivo
  components/          Piezas reutilizables
  theme/               Colores synthwave + estilos base
```

## Autenticacion

El token JWT se guarda en `expo-secure-store` (Keystore en Android) y viaja en el
header `Authorization: Bearer`. El backend ya soporta este metodo ademas de la
cookie que usa la version web.
