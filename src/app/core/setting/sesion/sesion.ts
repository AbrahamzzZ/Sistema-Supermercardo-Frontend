// El token JWT no llega al frontend: viaja en una cookie HttpOnly que JavaScript no puede leer.
export interface ISesion {
  id_Usuario: number;
  codigo: string;
  nombre_Completo: string;
  correo_Electronico: string;
  rol: string;
  permisos: string[];
  expira: number;
}
