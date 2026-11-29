// Habilitar solo cuando se autorice la prueba de autenticación local.
export const AUTH_CONECTADA_HABILITADA = false;
export const RUTA_API_LOGIN = '/api/v1/auth/login';
export const RUTAS_POST_AUTH = ['/api/v1/auth/registro', RUTA_API_LOGIN];

export function navegadorLocal() {
    return ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
}

export function pruebaAuthActiva() {
    return typeof __AUTOCARE_PRUEBA_AUTH__ !== 'undefined' && __AUTOCARE_PRUEBA_AUTH__ &&
        navegadorLocal();
}
