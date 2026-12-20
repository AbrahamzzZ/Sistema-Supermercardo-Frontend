import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { MaterialModule } from '../../../../shared/ui/material-module';
import { DataTableComponent } from '../../../../shared/utility/components/data-table/data-table.component';
import { TableColumn } from '../../../../shared/utility/components/data-table/table-column';
import { BaseHistorialComponent } from '../../../../shared/directive/baseHistorialComponent';
import { CompraService } from '../../../../core/services/compra.service';
import { ICompraHistorial } from '../../../../core/interfaces/Dto/compra/icompra-historial';
import { ModalComprobanteComponent } from '../../../components/modal/modal-comprobante/modal-comprobante.component';
import { DatosModalComprobante } from '../../../components/modal/modal-comprobante/comprobante';

// Comprobantes de compra: lista paginada con búsqueda y rango de fechas; al elegir uno se abre su detalle
@Component({
  selector: 'app-detalle-compra',
  imports: [MaterialModule, DataTableComponent],
  providers: [provideNativeDateAdapter(), { provide: MAT_DATE_LOCALE, useValue: 'es-EC' }],
  templateUrl: './detalle-compra.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './detalle-compra.component.scss'
})
export class DetalleCompraComponent extends BaseHistorialComponent<ICompraHistorial> {
  private readonly dialog = inject(MatDialog);
  private readonly servicio = inject(CompraService);

  readonly tituloExcel = 'Comprobantes de compra';
  readonly columns: TableColumn[] = [
    { key: 'numero_Documento', label: 'N° Documento', type: 'text' },
    { key: 'fecha_Compra', label: 'Fecha', type: 'date' },
    { key: 'nombre_Proveedor', label: 'Proveedor', type: 'text' },
    { key: 'nombre_Transportista', label: 'Transportista', type: 'text' },
    { key: 'nombre_Sucursal', label: 'Sucursal', type: 'text' },
    { key: 'nombre_Usuario', label: 'Usuario', type: 'text' },
    { key: 'monto_Total', label: 'Total', type: 'currency' },
    { key: 'accion', label: 'Ver', type: 'view' }
  ];

  protected readonly recurso = this.servicio.listaPaginada(this.paramsHistorial);

  verDetalle(numeroDocumento: string): void {
    this.dialog.open(ModalComprobanteComponent, {
      width: '860px',
      maxWidth: '95vw',
      autoFocus: false,
      ariaLabel: `Detalle de la compra N° ${numeroDocumento}`,
      data: { tipo: 'compra', numeroDocumento } satisfies DatosModalComprobante
    });
  }
}
