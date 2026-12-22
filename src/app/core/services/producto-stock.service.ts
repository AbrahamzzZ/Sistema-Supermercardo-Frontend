import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { IProducto } from '../interfaces/producto';
import { IProductoStock } from '../interfaces/Dto/iproducto-stock';
import { IErrorHttp } from '../interceptor/error.interceptor';
import { ApiResponse } from '../setting/api/apiResponse';

@Injectable({
  providedIn: 'root'
})
export class ProductoStockService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl: string = environment.API.inventory + 'ProductoStock';

  obtener(idProducto: number, idSucursal: number) {
    return this.lista(idSucursal).pipe(
      map((resp) => resp.data?.find((stock) => stock.id_Producto === idProducto))
    );
  }

  lista(idSucursal: number) {
    return this.http.get<ApiResponse<IProductoStock[]>>(this.apiUrl, {
      params: { idSucursal }
    });
  }

  completarLista(productos: IProducto[], idSucursal: number): Observable<IProducto[]> {
    return this.lista(idSucursal).pipe(
      map((resp) => {
        const stocks = new Map((resp.data ?? []).map((s) => [s.id_Producto, s]));
        return productos.map((p) => {
          const s = stocks.get(p.id_Producto);
          return this.conValores(p, s?.stock, s?.precio_Compra, s?.precio_Venta);
        });
      })
    );
  }

  completar(producto: IProducto, idSucursal: number): Observable<IProducto> {
    return this.obtener(producto.id_Producto, idSucursal).pipe(
      map((stock) =>
        this.conValores(
          producto,
          stock?.stock,
          stock?.precio_Compra,
          stock?.precio_Venta
        )
      ),
      catchError((error: IErrorHttp) =>
        error?.status === 404 ? of(this.conValores(producto)) : throwError(() => error)
      )
    );
  }

  private conValores(
    producto: IProducto,
    stock?: number | null,
    precioCompra?: number | null,
    precioVenta?: number | null
  ): IProducto {
    return {
      ...producto,
      stock: stock ?? 0,
      precio_Compra: precioCompra ?? 0,
      precio_Venta: precioVenta ?? 0
    };
  }
}
