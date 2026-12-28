import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { SesionService } from '../services/sesion.service';

// La ruta debe empezar con alguno de los permisos del usuario; si no, vuelve al inicio.
export const rolGuard: CanMatchFn = (_route, segments) => {
  const url = '/' + segments.map((s) => s.path).join('/');
  const permisos = inject(SesionService).permisos();

  return permisos.some((p) => url.startsWith(p)) || inject(Router).createUrlTree(['/home']);
};
