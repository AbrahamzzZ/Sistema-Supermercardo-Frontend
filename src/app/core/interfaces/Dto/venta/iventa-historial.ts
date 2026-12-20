export interface IVentaHistorial {
  id_Venta: number;
  numero_Documento: string;
  tipo_Documento: string | null;
  fecha_Venta: string;
  nombre_Cliente: string | null;
  cedula_Cliente: string | null;
  nombre_Sucursal: string | null;
  nombre_Usuario: string | null;
  monto_Total: number;
}
