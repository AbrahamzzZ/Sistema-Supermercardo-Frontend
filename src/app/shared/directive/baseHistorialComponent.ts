import { computed, Directive, output, signal } from '@angular/core';
import { BaseListComponent } from './baseListComponent';
import {
  formatearFechaParametro,
  ParamsRangoFechas
} from '../../core/setting/api/apiParamsRangoFechas';
import { TableColumn } from '../utility/components/data-table/table-column';

@Directive()
export abstract class BaseHistorialComponent<
  T extends { numero_Documento: string }
> extends BaseListComponent<T> {
  readonly seleccionar = output<string>();

  readonly hoy = new Date();
  readonly desde = signal<Date | null>(null);
  readonly hasta = signal<Date | null>(null);
  readonly hayRango = computed(() => this.desde() !== null || this.hasta() !== null);

  protected readonly paramsHistorial = computed<ParamsRangoFechas>(() => ({
    ...this.params(),
    desde: formatearFechaParametro(this.desde()),
    hasta: formatearFechaParametro(this.hasta())
  }));

  abstract readonly titulo: string;
  abstract readonly placeholder: string;
  abstract readonly mensajeSinDatos: string;
  abstract readonly columns: TableColumn[];

  get tituloExcel(): string {
    return this.titulo;
  }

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
      this.seleccionar.emit(fila.numero_Documento);
    }
  }
}
