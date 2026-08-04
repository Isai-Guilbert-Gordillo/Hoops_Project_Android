import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const RENDER_URL = 'https://hoops-project.onrender.com';
const TOKEN_KEY = 'kphoops_token';

// SecureStore no existe en web; ahi el token vive en localStorage.
const isWeb = Platform.OS === 'web';

// En la web, el navegador bloquea peticiones a otros dominios (CORS).
// Construimos la URL completa y en web la pasamos por un proxy CORS.
function buildUrl(path) {
  const fullUrl = `${RENDER_URL}${path}`;
  if (isWeb) {
    return `https://corsproxy.io/?url=${encodeURIComponent(fullUrl)}`;
  }
  return fullUrl;
}

export async function getToken() {
  if (isWeb) return localStorage.getItem(TOKEN_KEY);
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function setToken(token) {
  if (isWeb) return localStorage.setItem(TOKEN_KEY, token);
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function removeToken() {
  if (isWeb) return localStorage.removeItem(TOKEN_KEY);
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function api(path, options = {}) {
  const token = await getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (options.body instanceof FormData) {
    delete headers['Content-Type'];
  }

  const res = await fetch(buildUrl(path), {
    ...options,
    headers,
  });

  if (res.status === 401 || res.status === 403) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.error || 'No autorizado');
    err.status = res.status;
    throw err;
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.error || `Error ${res.status}`);
    err.status = res.status;
    throw err;
  }

  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return res.json();
  }
  return null;
}

/**
 * Subida de archivos vía XMLHttpRequest, no fetch.
 *
 * Desde SDK 54 Expo sustituye el `fetch` global por su implementación WinterCG,
 * que solo admite string, Blob u objetos con bytes(): al recibir el
 * `{uri, type, name}` de React Native lanza "Unsupported FormDataPart
 * implementation". El XHR de React Native sí resuelve ese formato contra el
 * archivo local, así que las subidas van por ahí.
 */
export async function apiUpload(path, formData) {
  const token = await getToken();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', buildUrl(path));

    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }
    // El Content-Type lo pone XHR con el boundary del multipart.

    xhr.timeout = 60000;

    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
        return;
      }

      const err = new Error(data.error || `Error ${xhr.status}`);
      err.status = xhr.status;
      reject(err);
    };

    xhr.onerror = () => reject(new Error('No se pudo conectar con el servidor.'));
    xhr.ontimeout = () => reject(new Error('La subida tardo demasiado. Intenta de nuevo.'));

    xhr.send(formData);
  });
}
