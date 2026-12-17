import { ParamsPaginacion } from './apiParamsPaginacion';

// Paginación con rango de fechas opcional (yyyy-MM-dd; 'hasta' incluye el día completo)
export interface ParamsRangoFechas extends ParamsPaginacion {
  desde?: string;
  hasta?: string;
}

// Solo se envían las fechas que tienen valor: sin rango el backend no filtra por fecha
export function construirParametrosRango(p: ParamsRangoFechas): Record<string, string | number> {
  const parametros: Record<string, string | number> = {
    pageNumber: p.pageNumber,
    pageSize: p.pageSize,
    filtro: p.filtro
  };
  if (p.desde) parametros['desde'] = p.desde;
  if (p.hasta) parametros['hasta'] = p.hasta;
  return parametros;
}

// yyyy-MM-dd con la fecha local (toISOString usa UTC y puede cambiar el día)
export function formatearFechaParametro(fecha: Date | null): string {
  if (!fecha) return '';
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}
