import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable, NgZone } from '@angular/core';
import { ILogin } from '../interfaces/Dto/login';
import { firstValueFrom, Observable, tap, timeout } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { NavigationStart, Router } from '@angular/router';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ModalInactividadComponent } from '../../presentation/components/modal/modal-inactividad/modal-inactividad.component';
import { ApiResponse } from '../setting/api/apiResponse';
import { ISesion } from '../setting/sesion/sesion';
import { SesionService } from './sesion.service';
import { OMITIR_LOADER } from '../interceptor/loader.interceptor';
import { SESION_OPCIONAL } from '../interceptor/error.interceptor';

const ESPERA_SESION_MS = 5000; // Al abrir la app no se bloquea más de esto esperando al backend

@Injectable({
  providedIn: 'root'
})
export class LoginService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly ngZone = inject(NgZone);
  private readonly dialog = inject(MatDialog);
  private readonly sesion = inject(SesionService);
  private readonly timeoutInMs: number = 10 * 60 * 1000; // 10 minutos
  private timeoutId: ReturnType<typeof setTimeout> | undefined;
  private inactivityDialogRef?: MatDialogRef<ModalInactividadComponent>;
  private cerrarDialogoSinCerrarSesion = false;
  private readonly activityEvents = ['mousemove', 'mousedown', 'keypress', 'touchstart', 'scroll'];
  private readonly resetearPorActividad = () => this.resetear();
  private readonly apiUrl: string = environment.API.auth + 'Usuario';

  constructor() {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart && event.url.startsWith('/login')) {
        this.detenerMonitoreo();
      }
    });
  }

  // El backend deja el token en una cookie HttpOnly y responde solo con los datos de la sesión
  login(credenciales: ILogin): Observable<ApiResponse<ISesion>> {
    return this.http.post<ApiResponse<ISesion>>(`${this.apiUrl}/login`, credenciales).pipe(
      tap((respuesta) => {
        if (respuesta?.isSuccess && respuesta.data) {
          this.sesion.establecer(respuesta.data);
        }
      })
    );
  }

  /** Al abrir o recargar la app: recupera la sesión desde la cookie (si sigue vigente). */
  async cargarSesion(): Promise<void> {
    try {
      const respuesta = await firstValueFrom(
        this.http
          .get<ApiResponse<ISesion>>(`${this.apiUrl}/sesion`, {
            context: new HttpContext().set(OMITIR_LOADER, true).set(SESION_OPCIONAL, true)
          })
          .pipe(timeout(ESPERA_SESION_MS))
      );

      if (respuesta?.isSuccess && respuesta.data) {
        this.sesion.establecer(respuesta.data);
        this.iniciarMonitoreo();
      } else {
        this.sesion.limpiar();
      }
    } catch {
      // Sin cookie, cookie expirada o backend caído: se entra como sin sesión
      this.sesion.limpiar();
    }
  }

  iniciarMonitoreo() {
    this.detenerMonitoreo();
    this.resetear();

    this.activityEvents.forEach((event) => {
      window.addEventListener(event, this.resetearPorActividad);
    });
  }

  resetear() {
    if (!this.obtenerSesionValida() || this.router.url.startsWith('/login')) {
      return;
    }

    if (this.inactivityDialogRef) {
      return;
    }

    clearTimeout(this.timeoutId);

    this.ngZone.runOutsideAngular(() => {
      this.timeoutId = setTimeout(() => {
        this.ngZone.run(() => {
          this.mostrarModalAdvertencia();
        });
      }, this.timeoutInMs - 60000);
    });
  }

  private mostrarModalAdvertencia() {
    if (!this.obtenerSesionValida() || this.router.url.startsWith('/login')) {
      return;
    }

    const dialogRef = this.dialog.open(ModalInactividadComponent, {
      width: '400px',
      disableClose: true,
      data: { tiempoRestante: 60 }
    });
    this.inactivityDialogRef = dialogRef;

    let segundos = 60;
    const interval = setInterval(() => {
      segundos--;
      dialogRef.componentInstance.data.tiempoRestante = segundos;

      if (segundos <= 0) {
        clearInterval(interval);
        dialogRef.close();
        this.logoutPorInactividad();
      }
    }, 1000);

    dialogRef.afterClosed().subscribe((result) => {
      clearInterval(interval);
      this.inactivityDialogRef = undefined;

      if (this.cerrarDialogoSinCerrarSesion) {
        this.cerrarDialogoSinCerrarSesion = false;
        return;
      }

      if (result === true) {
        this.resetear();
      } else {
        this.logoutPorInactividad();
      }
    });
  }

  detenerMonitoreo() {
    clearTimeout(this.timeoutId);
    this.timeoutId = undefined;

    this.activityEvents.forEach((event) => {
      window.removeEventListener(event, this.resetearPorActividad);
    });

    if (this.inactivityDialogRef) {
      this.cerrarDialogoSinCerrarSesion = true;
      this.inactivityDialogRef.close();
    }
    this.inactivityDialogRef = undefined;
  }

  private obtenerSesionValida(): boolean {
    return this.sesion.estaActiva();
  }

  private cerrarSesion(): void {
    this.detenerMonitoreo();
    this.sesion.limpiar();
    this.http
      .post(`${this.apiUrl}/logout`, {}, { context: new HttpContext().set(OMITIR_LOADER, true) })
      .subscribe({ error: () => undefined });
  }

  logoutPorInactividad() {
    this.cerrarSesion();
    this.router.navigate(['/login'], {
      queryParams: { motivo: 'inactividad' }
    });
  }

  logout() {
    this.cerrarSesion();
    this.router.navigate(['/login'], {
      queryParams: { motivo: 'sesion' }
    });
  }
}
