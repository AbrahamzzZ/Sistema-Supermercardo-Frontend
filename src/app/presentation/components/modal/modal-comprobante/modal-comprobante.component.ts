import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';
import { MaterialModule } from '../../../../shared/ui/material-module';
import { VentaService } from '../../../../core/services/venta.service';
import { CompraService } from '../../../../core/services/compra.service';
import { NegocioService } from '../../../../core/services/negocio.service';
import { IErrorHttp } from '../../../../core/interceptor/error.interceptor';
import { cargarLogo, generarComprobantePdf } from '../../../../shared/utility/comprobante-pdf';
import {
  cargarCompra,
  cargarVenta,
  CONFIG_COMPROBANTE,
  DatosModalComprobante,
  VistaComprobante
} from './comprobante';

// Detalle de un comprobante de venta o de compra. Lo propio de cada tipo (cómo se carga y
// qué se muestra) está en comprobante.ts; aquí solo se dibuja el modelo común.
@Component({
  selector: 'app-modal-comprobante',
  imports: [MaterialModule, CurrencyPipe],
  templateUrl: './modal-comprobante.component.html',
  styleUrl: './modal-comprobante.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ModalComprobanteComponent {
  private readonly datos = inject<DatosModalComprobante>(MAT_DIALOG_DATA);
  private readonly ventaServicio = inject(VentaService);
  private readonly compraServicio = inject(CompraService);
  private readonly negocioServicio = inject(NegocioService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  readonly numeroDocumento = this.datos.numeroDocumento;
  readonly config = CONFIG_COMPROBANTE[this.datos.tipo];

  readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  readonly mensajeError = signal('');
  readonly vista = signal<VistaComprobante | null>(null);
  readonly avisoDetalle = signal('');
  readonly generandoPdf = signal(false);

  // Se expone para poder reemplazarlo en las pruebas sin generar un archivo real
  generadorPdf = { generar: generarComprobantePdf, cargarLogo };

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.estado.set('cargando');
    this.avisoDetalle.set('');

    const carga =
      this.datos.tipo === 'venta'
        ? cargarVenta(this.ventaServicio, this.numeroDocumento)
        : cargarCompra(this.compraServicio, this.numeroDocumento);

    carga.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (resultado) => {
        if (!resultado) {
          this.mostrarError(this.config.mensajeNoExiste);
          return;
        }
        this.vista.set(resultado.vista);
        this.avisoDetalle.set(resultado.aviso);
        this.estado.set('listo');
      },
      error: (err: IErrorHttp) =>
        this.mostrarError(
          err?.status === 404
            ? this.config.mensajeNoExiste
            : err?.message || this.config.mensajeErrorCarga
        )
    });
  }

  private mostrarError(mensaje: string): void {
    this.mensajeError.set(mensaje);
    this.estado.set('error');
  }

  async descargarPDF(): Promise<void> {
    const vista = this.vista();
    if (!vista || this.generandoPdf()) return;

    this.generandoPdf.set(true);
    try {
      const negocio = await firstValueFrom(this.negocioServicio.obtener(1)).catch(() => null);
      const logo = await this.generadorPdf.cargarLogo(
        negocio?.data?.logo || (negocio?.data?.imagenBase64 as string)
      );

      this.generadorPdf.generar({ ...vista.pdf, nombreNegocio: negocio?.data?.nombre ?? '', logo });
    } catch {
      this.snackBar.open('No se pudo generar el PDF.', 'Cerrar', {
        duration: 3000,
        horizontalPosition: 'end',
        verticalPosition: 'bottom',
        panelClass: ['error-snackbar']
      });
    } finally {
      this.generandoPdf.set(false);
    }
  }
}
