export interface IVentaRepuesta {
  id_Venta: number;
  id_Usuario: number;
  codigo_Usuario: string;
  nombre_Completo: string;
  id_Sucursal: number;
  codigo: string;
  nombre_Sucursal: string;
  direccion_Sucursal: string;
  tipo_Documento: string;
  numero_Documento: string;
  id_Cliente: number;
  codigo_Cliente: string;
  nombres_Cliente: string;
  apellidos_Cliente: string;
  cedula_Cliente: string;
  direccion_Cliente?: string | null;
  monto_Pago: number;
  monto_Cambio: number;
  monto_Total: number;
  descuento: number;
  fecha_Venta: string;
}
