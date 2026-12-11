import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FormularioProductoComponent } from './formulario-producto.component';
import { createPageFixture } from '../../../../shared/utility/test';
import { ProductoService } from '../../../../core/services/producto.service';
import { CategoriaService } from '../../../../core/services/categoria.service';
import { PaisService } from '../../../../core/services/pais.service';
import { of } from 'rxjs';

describe('FormularioProductoComponent', () => {
  let fixture: Awaited<ReturnType<typeof createPageFixture<FormularioProductoComponent>>>;
  let serviceMocks: ReturnType<typeof vi.fn>[];
  let paisServiceMock: { lista: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    serviceMocks = [vi.fn()];
    paisServiceMock = {
      lista: vi.fn().mockReturnValue(of({ isSuccess: true, message: '', data: [] }))
    };
    fixture = await createPageFixture(FormularioProductoComponent, [
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { params: {} }, queryParams: { subscribe: vi.fn() } }
      },
      { provide: Router, useValue: { navigate: vi.fn().mockResolvedValue(true) } },
      { provide: MatSnackBar, useValue: { open: vi.fn() } },
      {
        provide: ProductoService,
        useValue: { registrar: serviceMocks[0], editar: serviceMocks[0] }
      },
      {
        provide: CategoriaService,
        useValue: {
          registrar: serviceMocks[0],
          editar: serviceMocks[0],
          lista: vi.fn().mockReturnValue(of({ isSuccess: true, message: '', data: [] }))
        }
      },
      { provide: PaisService, useValue: paisServiceMock }
    ]);
  });

  it('allows leaving an untouched form', () => {
    expect(fixture.componentInstance.canDeactive()).toBe(true);
  });

  it('blocks leaving after a form value changes', () => {
    const model = (fixture.componentInstance as any).productoModel;
    model.update((value: any) => ({ ...value, nombre: 'Updated value' }));
    expect(fixture.componentInstance.canDeactive()).toBe(false);
  });

  it('does not call the save service while required fields are empty', async () => {
    await fixture.componentInstance.guardar();
    for (const serviceMock of serviceMocks) {
      expect(serviceMock).not.toHaveBeenCalled();
    }
  });

  it('allows an empty description', () => {
    const form = fixture.componentInstance as any;

    expect(form.productoForm.descripcion().invalid()).toBe(false);
  });

  describe('país de origen', () => {
    const paises = [
      { nombre: 'Ecuador', codigo: 'EC', imagenUrl: 'https://flagcdn.com/ec.svg' },
      { nombre: 'Perú', codigo: 'PE', imagenUrl: 'https://flagcdn.com/pe.svg' },
      { nombre: 'Guinea-Bisáu', codigo: 'GW', imagenUrl: 'https://flagcdn.com/gw.svg' }
    ];

    const escribirPais = (form: any, valor: string) =>
      form.productoModel.update((v: any) => ({ ...v, paisOrigen: valor }));

    it('carga el listado de países al iniciar', () => {
      const form = fixture.componentInstance as any;
      paisServiceMock.lista.mockReturnValue(of({ isSuccess: true, message: '', data: paises }));

      fixture.componentInstance.ngOnInit();

      expect(form.paises()).toEqual(paises);
    });

    it('filtra sin importar mayúsculas ni tildes', () => {
      const form = fixture.componentInstance as any;
      form.paises.set(paises);

      escribirPais(form, 'PERU');

      expect(form.paisesFiltrados().map((p: any) => p.codigo)).toEqual(['PE']);
    });

    it('acepta un país del listado aunque tenga guiones o tildes', () => {
      const form = fixture.componentInstance as any;
      form.paises.set(paises);

      escribirPais(form, 'Guinea-Bisáu');

      expect(form.productoForm.paisOrigen().invalid()).toBe(false);
    });

    it('rechaza un país que no está en el listado', () => {
      const form = fixture.componentInstance as any;
      form.paises.set(paises);

      escribirPais(form, 'Atlántida');

      expect(form.productoForm.paisOrigen().errors()[0]?.kind).toBe('paisInvalido');
    });

    it('no bloquea el formulario si el listado no se pudo cargar', () => {
      const form = fixture.componentInstance as any;

      escribirPais(form, 'Ecuador');

      expect(form.productoForm.paisOrigen().invalid()).toBe(false);
    });

    it('envía el nombre como aparece en el listado', async () => {
      const form = fixture.componentInstance as any;
      form.paises.set(paises);
      form.productoModel.update((v: any) => ({
        ...v,
        nombre: 'Cafe',
        categoria: 1,
        paisOrigen: 'peru'
      }));
      serviceMocks[0].mockReturnValue(of({ isSuccess: true, message: '', data: null }));

      await fixture.componentInstance.guardar();

      expect(serviceMocks[0]).toHaveBeenCalledWith(
        expect.objectContaining({ pais_Origen: 'Perú' })
      );
    });
  });
});
