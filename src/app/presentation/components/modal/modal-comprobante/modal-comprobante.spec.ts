import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VentaService } from '../../../../core/services/venta.service';
import { CompraService } from '../../../../core/services/compra.service';
import { NegocioService } from '../../../../core/services/negocio.service';
import { createPageFixture } from '../../../../shared/utility/test';
import { ModalComprobanteComponent } from './modal-comprobante.component';
import { DatosModalComprobante } from './comprobante';

const negocio = { obtener: vi.fn(() => of({ data: { nombre: 'Tienda' } })) };

const venta = {
  id_Venta: 3,
  numero_Documento: '00003',
  tipo_Documento: 'Factura',
  fecha_Venta: '15/12/2026',
  nombres_Cliente: 'Ana',
  apellidos_Cliente: 'Torres',
  cedula_Cliente: '0911111111',
  nombre_Sucursal: 'Centro',
  nombre_Completo: 'Cajero Uno',
  monto_Total: 40,
  descuento: 5,
  monto_Pago: 50,
  monto_Cambio: 10
};

const compra = {
  id_Compra: 7,
  numero_Documento: '00007',
  fecha_Compra: '2026-12-05T00:00:00',
  nombres_Proveedor: 'Distribuidora',
  apellidos_Proveedor: 'Norte',
  nombres_Transportista: 'Carlos',
  apellidos_Transportista: 'Ruiz',
  monto_Total: 100
};

type Servicio = Record<
  string,
  ReturnType<typeof vi.fn<(...args: unknown[]) => Observable<unknown>>>
>;

describe('ModalComprobanteComponent', () => {
  let ventaServicio: Servicio;
  let compraServicio: Servicio;

  async function crear(datos: DatosModalComprobante) {
    const fixture = await createPageFixture(ModalComprobanteComponent, [
      { provide: MAT_DIALOG_DATA, useValue: datos },
      { provide: VentaService, useValue: ventaServicio },
      { provide: CompraService, useValue: compraServicio },
      { provide: NegocioService, useValue: negocio },
      { provide: MatSnackBar, useValue: { open: vi.fn() } }
    ]);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  beforeEach(() => {
    ventaServicio = {
      obtener: vi.fn(() => of({ data: venta })),
      obtenerDetalleVenta: vi.fn(() =>
        of({
          data: [
            {
              productos: 'Arroz',
              cantidad: 2,
              precio_Venta: 10,
              subTotal: 18,
              porcentaje_Descuento: 10
            },
            {
              productos: 'Azúcar',
              cantidad: 1,
              precio_Venta: 22,
              subTotal: 22,
              porcentaje_Descuento: 0
            }
          ]
        })
      )
    };
    compraServicio = {
      obtener: vi.fn(() => of({ data: compra })),
      obtenerDetalleCompra: vi.fn(() =>
        of({
          data: {
            productos: 'Aceite',
            cantidad: 4,
            precio_Compra: 25,
            precio_Venta: 30,
            subTotal: 100
          }
        })
      )
    };
  });

  describe('venta', () => {
    it('loads the sale with its cards, products and totals', async () => {
      const modal = await crear({ tipo: 'venta', numeroDocumento: '00003' });
      const vista = modal.vista()!;

      expect(ventaServicio['obtenerDetalleVenta']).toHaveBeenCalledWith(3);
      expect(compraServicio['obtener']).not.toHaveBeenCalled();
      expect(modal.estado()).toBe('listo');
      expect(modal.config.nombre).toBe('Venta');
      expect(vista.fecha).toBe('15/12/2026');
      expect(vista.tarjetas.map((t) => t.titulo)).toEqual(['Cliente', 'Sucursal', 'Atendido por']);
      expect(vista.tarjetas[0].principal).toBe('Ana Torres');
      expect(vista.unidades).toBe(3);
      expect(vista.totales).toEqual([
        { etiqueta: 'Subtotal', valor: 45 },
        { etiqueta: 'Descuento', valor: 5, esDescuento: true },
        { etiqueta: 'Total', valor: 40, principal: true },
        { etiqueta: 'Pagó con', valor: 50 },
        { etiqueta: 'Cambio', valor: 10 }
      ]);
    });

    it('shows a not-found message when the sale does not exist', async () => {
      ventaServicio['obtener'] = vi.fn(() => throwError(() => ({ status: 404, message: 'x' })));

      const modal = await crear({ tipo: 'venta', numeroDocumento: '00003' });

      expect(modal.estado()).toBe('error');
      expect(modal.mensajeError()).toBe('No existe ninguna venta con ese número de documento.');
    });

    it('keeps the sale visible when only the products fail to load', async () => {
      ventaServicio['obtenerDetalleVenta'] = vi.fn(() =>
        throwError(() => ({ status: 500, message: 'Falló' }))
      );

      const modal = await crear({ tipo: 'venta', numeroDocumento: '00003' });

      expect(modal.estado()).toBe('listo');
      expect(modal.avisoDetalle()).toBe('Falló');
      expect(modal.vista()!.filas).toEqual([]);
    });

    it('builds the PDF with the business name and the sale data', async () => {
      const modal = await crear({ tipo: 'venta', numeroDocumento: '00003' });
      const generar = vi.fn();
      modal.generadorPdf = { generar, cargarLogo: vi.fn(async () => null) };

      await modal.descargarPDF();

      expect(generar).toHaveBeenCalledWith(
        expect.objectContaining({
          nombreNegocio: 'Tienda',
          logo: null,
          titulo: 'Comprobante de Venta N° 00003',
          nombreArchivo: 'detalle_venta_00003.pdf'
        })
      );
      expect(modal.generandoPdf()).toBe(false);
    });
  });

  describe('compra', () => {
    it('loads the purchase, accepting a single detail object', async () => {
      const modal = await crear({ tipo: 'compra', numeroDocumento: '00007' });
      const vista = modal.vista()!;

      expect(ventaServicio['obtener']).not.toHaveBeenCalled();
      expect(modal.config.nombre).toBe('Compra');
      expect(vista.filas.length).toBe(1);
      expect(vista.tarjetas.map((t) => t.principal)).toEqual([
        'Distribuidora Norte',
        'Carlos Ruiz',
        undefined
      ]);
      expect(vista.fecha).toBe('05/12/2026');
      expect(vista.totales).toEqual([{ etiqueta: 'Total', valor: 100, principal: true }]);
    });

    it('shows a not-found message when the purchase does not exist', async () => {
      compraServicio['obtener'] = vi.fn(() => of({ data: undefined }));

      const modal = await crear({ tipo: 'compra', numeroDocumento: '00007' });

      expect(modal.estado()).toBe('error');
      expect(modal.mensajeError()).toBe('No existe ninguna compra con ese número de documento.');
    });
  });
});
