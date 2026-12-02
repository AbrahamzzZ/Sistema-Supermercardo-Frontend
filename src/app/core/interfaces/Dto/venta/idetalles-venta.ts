export interface IDetallesVenta {
  id_Producto: number;
  productos: string;
  precio_Venta: number;
  cantidad: number;
  subTotal: number;
  porcentaje_Descuento: number; // % de la oferta aplicada (el monto descontado está en IVentaRepuesta.descuento)
}
