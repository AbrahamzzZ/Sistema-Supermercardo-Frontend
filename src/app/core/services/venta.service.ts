import { HttpClient, HttpContext, httpResource } from '@angular/common/http';
import { inject, Injectable, Signal } from '@angular/core';
import { OMITIR_LOADER } from '../interceptor/loader.interceptor';
import { ApiPaginado } from '../setting/api/apiPaginado';
import { construirParametrosRango, ParamsRangoFechas } from '../setting/api/apiParamsRangoFechas';
import { IVentaHistorial } from '../interfaces/Dto/venta/iventa-historial';
import { environment } from '../../../../environments/environment';
import { IVenta } from '../interfaces/venta';
import { ApiResponse } from '../setting/api/apiResponse';
import { IVentaRepuesta } from '../interfaces/Dto/venta/iventa-repuesta';
import { IDetallesVenta } from '../interfaces/Dto/venta/idetalles-venta';
import { IVentaRegistrada } from '../interfaces/Dto/venta/iventa-registrada';

@Injectable({
  providedIn: 'root'
})
export class VentaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl: string = environment.API.order + 'Venta';

  listaPaginada(params: Signal<ParamsRangoFechas>) {
    return httpResource<ApiResponse<ApiPaginado<IVentaHistorial>>>(() => ({
      url: `${this.apiUrl}/paginacion`,
      params: construirParametrosRango(params()),
      context: new HttpContext().set(OMITIR_LOADER, true)
    }));
  }

  obtener(documento: string) {
    return this.http.get<ApiResponse<IVentaRepuesta>>(`${this.apiUrl}/${documento}`);
  }

  obtenerDetalleVenta(id: number) {
    return this.http.get<ApiResponse<IDetallesVenta[]>>(`${this.apiUrl}/detalles/${id}`);
  }

  registrar(venta: IVenta) {
    return this.http.post<ApiResponse<IVentaRegistrada>>(this.apiUrl, venta);
  }
}
