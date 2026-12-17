export interface ICompraHistorial {
  id_Compra: number;
  numero_Documento: string;
  tipo_Documento: string | null;
  fecha_Compra: string;
  nombre_Proveedor: string | null;
  nombre_Transportista: string | null;
  nombre_Sucursal: string | null;
  nombre_Usuario: string | null;
  monto_Total: number;
}
