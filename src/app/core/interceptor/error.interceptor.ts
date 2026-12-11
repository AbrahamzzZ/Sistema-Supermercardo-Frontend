import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, Observable, throwError, timeout, TimeoutError } from 'rxjs';
import { CLAVES_STORAGE } from '../constants/storage.const';

const TIEMPO_ESPERA_MS = 30000; // Tiempo máximo de espera de una petición antes de cancelarla.
// 503: la API responde así cuando falla un servicio externo (p. ej. el listado de países) y envía un mensaje claro.
// Si el 503 viene de un proxy sin cuerpo, se usa el mensaje genérico.
const ESTADOS_CON_MENSAJE_DEL_BACKEND: ReadonlySet<number> = new Set([
  400, 403, 404, 409, 422, 429, 503
]);

export interface IErrorHttp {
  status: number;
  message: string;
}

export class ErrorInterceptor implements HttpInterceptor {
  private readonly router = inject(Router);

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(req).pipe(
      timeout(TIEMPO_ESPERA_MS),
      catchError((error: unknown) => {
        if (error instanceof TimeoutError) {
          return throwError((): IErrorHttp => ({
            status: 0,
            message: 'La solicitud tardó demasiado. Intente nuevamente.'
          }));
        }

        if (!(error instanceof HttpErrorResponse)) {
          return throwError(() => error);
        }

        // En el login, el 401 significa "credenciales incorrectas" y lo maneja el componente
        if (req.url.includes('/login') && error.status === 401) {
          return throwError(() => error);
        }

        if (error.status === 401) {
          this.cerrarSesionExpirada();
        }

        return throwError((): IErrorHttp => ({
          status: error.status,
          message: this.obtenerMensaje(error)
        }));
      })
    );
  }

  private obtenerMensaje(error: HttpErrorResponse): string {
    const mensajeBackend: string | undefined = error.error?.message;

    if (ESTADOS_CON_MENSAJE_DEL_BACKEND.has(error.status) && mensajeBackend) {
      return mensajeBackend;
    }

    switch (error.status) {
      case 0:
        return 'No hay conexión con el servidor.';
      case 400:
        return 'Los datos enviados no son válidos.';
      case 401:
        return 'Su sesión expiró. Vuelva a iniciar sesión.';
      case 403:
        return 'No tiene permisos para realizar esta acción.';
      case 404:
        return 'No se encontró el recurso solicitado.';
      case 409:
        return 'El registro ya existe o entra en conflicto con otro.';
      case 413:
        return 'El archivo es demasiado grande. Use una imagen más liviana.';
      case 422:
        return 'No se pudo procesar la información enviada.';
      case 429:
        return 'Demasiadas solicitudes. Espere unos segundos e intente nuevamente.';
      case 500:
        return 'Error interno del servidor.';
      case 502:
      case 503:
      case 504:
        return 'El servidor no está disponible. Intente en unos minutos.';
      default:
        return mensajeBackend || 'Ocurrió un error inesperado.';
    }
  }

  private cerrarSesionExpirada(): void {
    localStorage.removeItem(CLAVES_STORAGE.token);

    if (!this.router.url.startsWith('/login')) {
      this.router.navigate(['/login'], { queryParams: { motivo: 'expirada' } });
    }
  }
}
