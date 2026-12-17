import { computed, Directive, signal } from '@angular/core';
import { BaseListComponent } from './baseListComponent';
import {
  formatearFechaParametro,
  ParamsRangoFechas
} from '../../core/setting/api/apiParamsRangoFechas';

@Directive()
export abstract class BaseHistorialComponent<
  T extends { numero_Documento: string }
> extends BaseListComponent<T> {
  readonly hoy = new Date();
  readonly desde = signal<Date | null>(null);
  readonly hasta = signal<Date | null>(null);
  readonly hayRango = computed(() => this.desde() !== null || this.hasta() !== null);

  protected readonly paramsHistorial = computed<ParamsRangoFechas>(() => ({
    ...this.params(),
    desde: formatearFechaParametro(this.desde()),
    hasta: formatearFechaParametro(this.hasta())
  }));


  abstract verDetalle(numeroDocumento: string): void;

  cambiarDesde(fecha: Date | null): void {
    this.desde.set(fecha);
    this.pagina.set(1);
  }

  cambiarHasta(fecha: Date | null): void {
    this.hasta.set(fecha);
    this.pagina.set(1);
  }

  limpiarFechas(): void {
    this.desde.set(null);
    this.hasta.set(null);
    this.pagina.set(1);
  }

  ver(fila: T): void {
    if (fila?.numero_Documento) {
      this.verDetalle(fila.numero_Documento);
    }
  }
}
