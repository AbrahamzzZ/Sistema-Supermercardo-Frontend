import { signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CompraService } from '../../../../core/services/compra.service';
import { ICompraHistorial } from '../../../../core/interfaces/Dto/compra/icompra-historial';
import { ParamsRangoFechas } from '../../../../core/setting/api/apiParamsRangoFechas';
import { ModalComprobanteComponent } from '../../../components/modal/modal-comprobante/modal-comprobante.component';
import { createPageFixture } from '../../../../shared/utility/test';
import { DetalleCompraComponent } from './detalle-compra.component';

describe('DetalleCompraComponent', () => {
  let fixture: Awaited<ReturnType<typeof createPageFixture<DetalleCompraComponent>>>;
  let dialog: { open: ReturnType<typeof vi.fn> };
  let listaPaginada: ReturnType<typeof vi.fn>;
  const parametros = (): ParamsRangoFechas => listaPaginada.mock.calls[0][0]();

  beforeEach(async () => {
    dialog = { open: vi.fn() };
    listaPaginada = vi.fn(() => ({
      hasValue: signal(true),
      value: signal({ data: { items: [], totalCount: 0, pageNumber: 1, pageSize: 5 } }),
      isLoading: signal(false),
      error: signal(undefined),
      reload: vi.fn()
    }));
    fixture = await createPageFixture(DetalleCompraComponent, [
      { provide: MatDialog, useValue: dialog },
      { provide: CompraService, useValue: { listaPaginada } }
    ]);
    fixture.detectChanges();
  });

  it('lists every receipt when no date range is chosen', () => {
    expect(parametros()).toEqual({ pageNumber: 1, pageSize: 5, filtro: '', desde: '', hasta: '' });
    expect(fixture.componentInstance.hayRango()).toBe(false);
  });

  it('sends the chosen range as yyyy-MM-dd and goes back to the first page', () => {
    const component = fixture.componentInstance;
    component.pagina.set(3);

    component.cambiarDesde(new Date(2026, 11, 1));
    component.cambiarHasta(new Date(2026, 11, 15));

    expect(parametros().desde).toBe('2026-12-01');
    expect(parametros().hasta).toBe('2026-12-15');
    expect(component.pagina()).toBe(1);
    expect(component.hayRango()).toBe(true);
  });

  it('clears the date range', () => {
    const component = fixture.componentInstance;
    component.cambiarDesde(new Date(2026, 11, 1));

    component.limpiarFechas();

    expect(parametros().desde).toBe('');
    expect(component.hayRango()).toBe(false);
  });

  it('opens the detail of the clicked receipt in a dialog', () => {
    fixture.componentInstance.ver({ numero_Documento: '00042' } as ICompraHistorial);

    expect(dialog.open).toHaveBeenCalledWith(
      ModalComprobanteComponent,
      expect.objectContaining({
        data: { tipo: 'compra', numeroDocumento: '00042' },
        maxWidth: '95vw'
      })
    );
  });
});
