// Debe coincidir con MIN_PASSWORD_LENGTH del backend (index.js).
export const MIN_PASSWORD_LENGTH = 8;

// Client ID "Web" de Google Cloud (publico, no es secreto). La libreria pide el
// idToken usando este ID; el backend lo verifica como `audience`. El SECRETO del
// cliente web NO se usa aqui ni debe vivir en la app.
export const GOOGLE_WEB_CLIENT_ID =
  '1070860167135-0dtodiamr60pa8f7n4h88e414285v1ps.apps.googleusercontent.com';
