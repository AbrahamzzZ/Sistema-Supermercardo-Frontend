import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

const URLS_API = Object.values(environment.API);

// El token ya no se agrega a mano en el header Authorization: el navegador manda la cookie solo.
export const credencialesInterceptor: HttpInterceptorFn = (req, next) =>
  URLS_API.some((url) => req.url.startsWith(url)) ? next(req.clone({ withCredentials: true })) : next(req);
