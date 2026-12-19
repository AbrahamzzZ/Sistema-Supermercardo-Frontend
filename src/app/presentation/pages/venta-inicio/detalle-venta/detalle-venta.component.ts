import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { MaterialModule } from '../../../../shared/ui/material-module';
import { DataTableComponent } from '../../../../shared/utility/components/data-table/data-table.component';
import { TableColumn } from '../../../../shared/utility/components/data-table/table-column';
import { BaseHistorialComponent } from '../../../../shared/directive/baseHistorialComponent';
import { VentaService } from '../../../../core/services/venta.service';
import { IVentaHistorial } from '../../../../core/interfaces/Dto/venta/iventa-historial';
import { ModalComprobanteComponent } from '../../../components/modal/modal-comprobante/modal-comprobante.component';
import { DatosModalComprobante } from '../../../components/modal/modal-comprobante/comprobante';

// Comprobantes de venta: lista paginada con búsqueda y rango de fechas; al elegir uno se abre su detalle
@Component({
  selector: 'app-detalle-venta',
  imports: [MaterialModule, DataTableComponent],
  providers: [provideNativeDateAdapter(), { provide: MAT_DATE_LOCALE, useValue: 'es-EC' }],
  templateUrl: './detalle-venta.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './detalle-venta.component.scss'
})
export class DetalleVentaComponent extends BaseHistorialComponent<IVentaHistorial> {
  private readonly dialog = inject(MatDialog);
  private readonly servicio = inject(VentaService);

  readonly tituloExcel = 'Comprobantes de venta';
  readonly columns: TableColumn[] = [
    { key: 'numero_Documento', label: 'N° Documento', type: 'text' },
    { key: 'fecha_Venta', label: 'Fecha', type: 'date' },
    { key: 'nombre_Cliente', label: 'Cliente', type: 'text' },
    { key: 'cedula_Cliente', label: 'Cédula', type: 'text' },
    { key: 'nombre_Sucursal', label: 'Sucursal', type: 'text' },
    { key: 'nombre_Usuario', label: 'Vendedor', type: 'text' },
    { key: 'monto_Total', label: 'Total', type: 'currency' },
    { key: 'accion', label: 'Ver', type: 'view' }
  ];

  protected readonly recurso = this.servicio.listaPaginada(this.paramsHistorial);

  verDetalle(numeroDocumento: string): void {
    this.dialog.open(ModalComprobanteComponent, {
      width: '860px',
      maxWidth: '95vw',
      autoFocus: false,
      ariaLabel: `Detalle de la venta N° ${numeroDocumento}`,
      data: { tipo: 'venta', numeroDocumento } satisfies DatosModalComprobante
    });
  }
}
