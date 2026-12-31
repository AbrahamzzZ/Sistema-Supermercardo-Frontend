import { ApplicationConfig, inject, provideAppInitializer } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { credencialesInterceptor } from './core/interceptor/credenciales.interceptor';
import { errorInterceptor } from './core/interceptor/error.interceptor';
import { loaderInterceptor } from './core/interceptor/loader.interceptor';
import { LoginService } from './core/services/login.service';
import { setOptions, importLibrary } from '@googlemaps/js-api-loader';
import { environment as ENV } from '../../environments/environment';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { PaginadorEspanol } from './shared/ui/paginador-espanol';

async function loadGoogleMaps() {
  if (!ENV.API_GOOGLE_MAPS) {
    console.warn('Google Maps API Key no definida. Usando Leaflet.');
    return;
  }

  try {
    setOptions({
      key: ENV.API_GOOGLE_MAPS
    });

    await importLibrary('maps');
  } catch (error) {
    console.warn('Google Maps no disponible. Fallback a Leaflet.', error);
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideAnimationsAsync(),
    provideHttpClient(
      withXhr(),
      withInterceptors([loaderInterceptor, credencialesInterceptor, errorInterceptor])
    ),
    {
      provide: MatPaginatorIntl,
      useClass: PaginadorEspanol
    },

    // Recupera la sesión desde la cookie HttpOnly antes de que los guards decidan la primera ruta
    provideAppInitializer(() => inject(LoginService).cargarSesion()),
    provideAppInitializer(loadGoogleMaps)
  ]
};
