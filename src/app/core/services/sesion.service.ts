import { Injectable, signal } from '@angular/core';
import { ISesion } from '../setting/sesion/sesion';

@Injectable({
  providedIn: 'root'
})
export class SesionService {
  private readonly datos = signal<ISesion | null>(null);
  readonly sesion = this.datos.asReadonly();

  establecer(sesion: ISesion): void {
    this.datos.set(sesion);
  }

  limpiar(): void {
    this.datos.set(null);
  }

  estaActiva(): boolean {
    const sesion = this.datos();
    return !!sesion && (!sesion.expira || sesion.expira * 1000 > Date.now());
  }

  esAdministrador(): boolean {
    const rol = String(this.datos()?.rol ?? '').trim().toLowerCase();
    
    return rol === '1' || rol === 'administrador';
  }

  permisos(): string[] {
    return this.datos()?.permisos ?? [];
  }
}
