import { catchError, map, Observable, of, switchMap } from 'rxjs';
import { VentaService } from '../../../../core/services/venta.service';
import { CompraService } from '../../../../core/services/compra.service';
import { IVentaRepuesta } from '../../../../core/interfaces/Dto/venta/iventa-repuesta';
import { IDetallesVenta } from '../../../../core/interfaces/Dto/venta/idetalles-venta';
import { ICompraRepuesta } from '../../../../core/interfaces/Dto/compra/icompra-repuesta';
import { IDetallesCompra } from '../../../../core/interfaces/Dto/compra/idetalles-compra';
import { IErrorHttp } from '../../../../core/interceptor/error.interceptor';
import {
  ComprobantePdf,
  dinero,
  nombreCompleto,
  textoFecha
} from '../../../../shared/utility/comprobante-pdf';

export type TipoComprobante = 'venta' | 'compra';

export interface DatosModalComprobante {
  tipo: TipoComprobante;
  numeroDocumento: string;
}

export interface TarjetaComprobante {
  titulo: string;
  icono: string;
  principal: string;
  datos: string[];
}

export interface ColumnaComprobante {
  clave: string;
  etiqueta: string;
  formato?: 'dinero' | 'porcentaje';
}

export interface TotalComprobante {
  etiqueta: string;
  valor: number;
  principal?: boolean;
  esDescuento?: boolean;
}

export type FilaComprobante = Record<string, string | number | null | undefined>;

export interface VistaComprobante {
  tipoDocumento: string;
  fecha: string;
  tarjetas: TarjetaComprobante[];
  unidades: number;
  columnas: ColumnaComprobante[];
  filas: FilaComprobante[];
  totales: TotalComprobante[];
  pdf: Omit<ComprobantePdf, 'nombreNegocio' | 'logo'>;
}

export interface ResultadoCarga {
  vista: VistaComprobante;
  aviso: string;
}

export interface ConfigComprobante {
  nombre: string;
  icono: string;
  mensajeNoExiste: string;
  mensajeErrorCarga: string;
  sinProductos: string;
}

export const CONFIG_COMPROBANTE: Record<TipoComprobante, ConfigComprobante> = {
  venta: {
    nombre: 'Venta',
    icono: 'receipt_long',
    mensajeNoExiste: 'No existe ninguna venta con ese número de documento.',
    mensajeErrorCarga: 'No se pudo consultar la venta.',
    sinProductos: 'Esta venta no tiene productos registrados.'
  },
  compra: {
    nombre: 'Compra',
    icono: 'inventory_2',
    mensajeNoExiste: 'No existe ninguna compra con ese número de documento.',
    mensajeErrorCarga: 'No se pudo consultar la compra.',
    sinProductos: 'Esta compra no tiene productos registrados.'
  }
};

const conValor = (...datos: (string | false | null | undefined)[]): string[] =>
  datos.filter((d): d is string => !!d);

const sumarUnidades = (detalles: { cantidad: number }[]): number =>
  detalles.reduce((suma, d) => suma + (Number(d.cantidad) || 0), 0);

// Venta

export function vistaVenta(v: IVentaRepuesta, detalles: IDetallesVenta[]): VistaComprobante {
  const fecha = textoFecha(v.fecha_Venta);
  const cliente = nombreCompleto(v.nombres_Cliente, v.apellidos_Cliente);
  const total = Number(v.monto_Total) || 0;
  const descuento = Number(v.descuento) || 0;

  return {
    tipoDocumento: v.tipo_Documento ?? '',
    fecha,
    tarjetas: [
      {
        titulo: 'Cliente',
        icono: 'person',
        principal: cliente,
        datos: conValor(
          `Cédula: ${v.cedula_Cliente || '—'}`,
          v.codigo_Cliente && `Código: ${v.codigo_Cliente}`,
          v.direccion_Cliente
        )
      },
      {
        titulo: 'Sucursal',
        icono: 'store',
        principal: v.nombre_Sucursal,
        datos: conValor(v.direccion_Sucursal)
      },
      {
        titulo: 'Atendido por',
        icono: 'badge',
        principal: v.nombre_Completo,
        datos: conValor(v.codigo_Usuario && `Código: ${v.codigo_Usuario}`)
      }
    ],
    unidades: sumarUnidades(detalles),
    columnas: [
      { clave: 'productos', etiqueta: 'Producto' },
      { clave: 'cantidad', etiqueta: 'Cant.' },
      { clave: 'precio_Venta', etiqueta: 'Precio', formato: 'dinero' },
      { clave: 'porcentaje_Descuento', etiqueta: 'Desc.', formato: 'porcentaje' },
      { clave: 'subTotal', etiqueta: 'Subtotal', formato: 'dinero' }
    ],
    filas: detalles as unknown as FilaComprobante[],
    totales: [
      { etiqueta: 'Subtotal', valor: total + descuento },
      ...(descuento ? [{ etiqueta: 'Descuento', valor: descuento, esDescuento: true }] : []),
      { etiqueta: 'Total', valor: total, principal: true },
      { etiqueta: 'Pagó con', valor: Number(v.monto_Pago) || 0 },
      { etiqueta: 'Cambio', valor: Number(v.monto_Cambio) || 0 }
    ],
    pdf: {
      titulo: `Comprobante de Venta N° ${v.numero_Documento}`,
      datos: [
        { etiqueta: 'Fecha', valor: fecha },
        { etiqueta: 'Tipo Doc', valor: v.tipo_Documento },
        { etiqueta: 'Sucursal', valor: v.nombre_Sucursal },
        { etiqueta: 'Dirección', valor: v.direccion_Sucursal },
        { etiqueta: 'Vendedor', valor: v.nombre_Completo },
        { etiqueta: 'Código', valor: v.codigo_Usuario },
        { etiqueta: 'Cliente', valor: cliente },
        { etiqueta: 'Cédula', valor: v.cedula_Cliente },
        ...(v.direccion_Cliente
          ? [{ etiqueta: 'Dirección cliente', valor: v.direccion_Cliente }]
          : [])
      ],
      columnas: [
        { header: 'Producto', dataKey: 'producto' },
        { header: 'Cantidad', dataKey: 'cantidad' },
        { header: 'Precio', dataKey: 'precio' },
        { header: 'Descuento', dataKey: 'descuento' },
        { header: 'Subtotal', dataKey: 'subtotal' }
      ],
      filas: detalles.map((d) => ({
        producto: d.productos,
        cantidad: d.cantidad,
        precio: dinero(d.precio_Venta),
        descuento: `${d.porcentaje_Descuento ?? 0}%`,
        subtotal: dinero(d.subTotal)
      })),
      totales: [
        { etiqueta: 'Total a pagar', valor: dinero(total) },
        { etiqueta: 'Descuento aplicado', valor: dinero(descuento) },
        { etiqueta: 'Pagó con', valor: dinero(v.monto_Pago) },
        { etiqueta: 'Cambio', valor: dinero(v.monto_Cambio) }
      ],
      mensajeFinal: '¡Gracias por su compra!',
      nombreArchivo: `detalle_venta_${v.numero_Documento}.pdf`
    }
  };
}

export function cargarVenta(
  servicio: VentaService,
  numero: string
): Observable<ResultadoCarga | null> {
  return servicio.obtener(numero).pipe(
    switchMap((resp) => {
      const venta = resp?.data;
      if (!venta) return of(null);
      return servicio.obtenerDetalleVenta(venta.id_Venta).pipe(
        map((r) => ({ vista: vistaVenta(venta, r?.data ?? []), aviso: '' })),
        catchError((err: IErrorHttp) =>
          of({
            vista: vistaVenta(venta, []),
            aviso: err?.message || 'No se pudieron cargar los productos de la venta.'
          })
        )
      );
    })
  );
}

// Compra

export function vistaCompra(c: ICompraRepuesta, detalles: IDetallesCompra[]): VistaComprobante {
  const fecha = textoFecha(c.fecha_Compra);
  const proveedor = nombreCompleto(c.nombres_Proveedor, c.apellidos_Proveedor);
  const transportista = nombreCompleto(c.nombres_Transportista, c.apellidos_Transportista);
  const total = Number(c.monto_Total) || 0;

  return {
    tipoDocumento: c.tipo_Documento ?? '',
    fecha,
    tarjetas: [
      {
        titulo: 'Proveedor',
        icono: 'business',
        principal: proveedor,
        datos: conValor(
          `Cédula: ${c.cedula_Proveedor || '—'}`,
          c.codigo_Proveedor && `Código: ${c.codigo_Proveedor}`
        )
      },
      {
        titulo: 'Transportista',
        icono: 'local_shipping',
        principal: transportista,
        datos: conValor(
          `Cédula: ${c.cedula_Transportista || '—'}`,
          c.codigo_Transportista && `Código: ${c.codigo_Transportista}`
        )
      },
      {
        titulo: 'Sucursal',
        icono: 'store',
        principal: c.nombre_Sucursal,
        datos: conValor(c.direccion_Sucursal, `Registrado por: ${c.nombre_Completo || '—'}`)
      }
    ],
    unidades: sumarUnidades(detalles),
    columnas: [
      { clave: 'productos', etiqueta: 'Producto' },
      { clave: 'cantidad', etiqueta: 'Cant.' },
      { clave: 'precio_Compra', etiqueta: 'P. compra', formato: 'dinero' },
      { clave: 'precio_Venta', etiqueta: 'P. venta', formato: 'dinero' },
      { clave: 'subTotal', etiqueta: 'Subtotal', formato: 'dinero' }
    ],
    filas: detalles as unknown as FilaComprobante[],
    totales: [{ etiqueta: 'Total', valor: total, principal: true }],
    pdf: {
      titulo: `Comprobante de Compra N° ${c.numero_Documento}`,
      datos: [
        { etiqueta: 'Fecha', valor: fecha },
        { etiqueta: 'Tipo Doc', valor: c.tipo_Documento },
        { etiqueta: 'Sucursal', valor: c.nombre_Sucursal },
        { etiqueta: 'Dirección', valor: c.direccion_Sucursal },
        { etiqueta: 'Registrado por', valor: c.nombre_Completo },
        { etiqueta: 'Código', valor: c.codigo_Usuario },
        { etiqueta: 'Proveedor', valor: proveedor },
        { etiqueta: 'Cédula', valor: c.cedula_Proveedor },
        { etiqueta: 'Transportista', valor: transportista },
        { etiqueta: 'Cédula', valor: c.cedula_Transportista }
      ],
      columnas: [
        { header: 'Producto', dataKey: 'producto' },
        { header: 'Cantidad', dataKey: 'cantidad' },
        { header: 'Precio Compra', dataKey: 'precioCompra' },
        { header: 'Precio Venta', dataKey: 'precioVenta' },
        { header: 'Subtotal', dataKey: 'subtotal' }
      ],
      filas: detalles.map((d) => ({
        producto: d.productos,
        cantidad: d.cantidad,
        precioCompra: dinero(d.precio_Compra),
        precioVenta: dinero(d.precio_Venta),
        subtotal: dinero(d.subTotal)
      })),
      totales: [{ etiqueta: 'Total', valor: dinero(total) }],
      mensajeFinal: '¡Gracias por su preferencia!',
      nombreArchivo: `detalle_compra_${c.numero_Documento}.pdf`
    }
  };
}

export function cargarCompra(
  servicio: CompraService,
  numero: string
): Observable<ResultadoCarga | null> {
  return servicio.obtener(numero).pipe(
    switchMap((resp) => {
      const compra = resp?.data;
      if (!compra) return of(null);
      return servicio.obtenerDetalleCompra(compra.id_Compra).pipe(
        map((r) => {
          const detalle = r?.data as IDetallesCompra | IDetallesCompra[] | undefined;
          const detalles = Array.isArray(detalle) ? detalle : detalle ? [detalle] : [];
          return { vista: vistaCompra(compra, detalles), aviso: '' };
        }),
        catchError((err: IErrorHttp) =>
          of({
            vista: vistaCompra(compra, []),
            aviso: err?.message || 'No se pudieron cargar los productos de la compra.'
          })
        )
      );
    })
  );
}
