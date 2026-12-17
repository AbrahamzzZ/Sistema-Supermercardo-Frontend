import { HttpClient, HttpContext, httpResource } from '@angular/common/http';
import { inject, Injectable, Signal } from '@angular/core';
import { OMITIR_LOADER } from '../interceptor/loader.interceptor';
import { ApiPaginado } from '../setting/api/apiPaginado';
import { construirParametrosRango, ParamsRangoFechas } from '../setting/api/apiParamsRangoFechas';
import { ICompraHistorial } from '../interfaces/Dto/compra/icompra-historial';
import { environment } from '../../../../environments/environment';
import { ICompra } from '../interfaces/compra';
import { ApiResponse } from '../setting/api/apiResponse';
import { ICompraRepuesta } from '../interfaces/Dto/compra/icompra-repuesta';
import { IDetallesCompra } from '../interfaces/Dto/compra/idetalles-compra';

@Injectable({
  providedIn: 'root'
})
export class CompraService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl: string = environment.API.order + 'Compra';

  obtenerNuevoNumeroDocumento() {
    return this.http.get<{ numeroDocumento: string }>(`${this.apiUrl}/numero-documento`);
  }

  listaPaginada(params: Signal<ParamsRangoFechas>) {
    return httpResource<ApiResponse<ApiPaginado<ICompraHistorial>>>(() => ({
      url: `${this.apiUrl}/paginacion`,
      params: construirParametrosRango(params()),
      context: new HttpContext().set(OMITIR_LOADER, true)
    }));
  }

  obtener(documento: string) {
    return this.http.get<ApiResponse<ICompraRepuesta>>(`${this.apiUrl}/${documento}`);
  }

  obtenerDetalleCompra(id: number) {
    return this.http.get<ApiResponse<IDetallesCompra>>(`${this.apiUrl}/detalles/${id}`);
  }

  registrar(compra: ICompra) {
    return this.http.post<ApiResponse<ICompra>>(this.apiUrl, compra);
  }
}
