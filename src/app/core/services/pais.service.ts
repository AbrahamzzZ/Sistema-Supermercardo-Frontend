import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { IPais } from '../interfaces/pais';
import { ApiResponse } from '../setting/api/apiResponse';

@Injectable({
  providedIn: 'root'
})
export class PaisService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl: string = environment.API.admin + 'Paises';

  // Países de la API externa (countries.dev); el backend guarda la lista en caché 24 h
  lista() {
    return this.http.get<ApiResponse<IPais[]>>(this.apiUrl);
  }
}
