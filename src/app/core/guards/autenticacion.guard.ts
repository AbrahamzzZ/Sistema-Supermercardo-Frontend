import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SesionService } from '../services/sesion.service';

// Deja entrar solo con una sesión vigente; si no, redirige al login.
export const autenticacionGuard: CanActivateFn = () =>
  inject(SesionService).estaActiva() || inject(Router).createUrlTree(['/login']);
