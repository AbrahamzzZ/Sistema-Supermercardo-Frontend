export interface ICliente {
  id_Cliente: number;
  codigo: string;
  nombres: string;
  apellidos: string;
  cedula: string;
  telefono: string | null;
  correo_Electronico: string | null;
  direccion?: string | null;
  fecha_Creacion?: string;
}

export const CEDULA_CONSUMIDOR_FINAL = '9999999999';

export function esConsumidorFinal(cliente: Pick<ICliente, 'cedula'> | null | undefined): boolean {
  return cliente?.cedula === CEDULA_CONSUMIDOR_FINAL;
}
