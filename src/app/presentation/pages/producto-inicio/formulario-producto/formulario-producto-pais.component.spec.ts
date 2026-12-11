import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { OverlayContainer } from '@angular/cdk/overlay';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FormularioProductoComponent } from './formulario-producto.component';
import { ProductoService } from '../../../../core/services/producto.service';
import { CategoriaService } from '../../../../core/services/categoria.service';
import { PaisService } from '../../../../core/services/pais.service';

// Prueba con la plantilla real: el autocomplete de Angular Material debe funcionar junto con [formField]
describe('FormularioProductoComponent - autocomplete de país', () => {
  const paises = [
    { nombre: 'Ecuador', codigo: 'EC', imagenUrl: 'https://flagcdn.com/ec.svg' },
    { nombre: 'Perú', codigo: 'PE', imagenUrl: 'https://flagcdn.com/pe.svg' },
    { nombre: 'Portugal', codigo: 'PT', imagenUrl: 'https://flagcdn.com/pt.svg' }
  ];

  beforeEach(async () => {
    const respuesta = (data: unknown) => of({ isSuccess: true, message: '', data });
    await TestBed.configureTestingModule({
      imports: [FormularioProductoComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { params: {} } } },
        { provide: Router, useValue: { navigate: vi.fn().mockResolvedValue(true) } },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
        { provide: ProductoService, useValue: { registrar: vi.fn(), editar: vi.fn() } },
        { provide: CategoriaService, useValue: { lista: vi.fn().mockReturnValue(respuesta([])) } },
        { provide: PaisService, useValue: { lista: vi.fn().mockReturnValue(respuesta(paises)) } }
      ]
    }).compileComponents();
  });

  const renderizar = async () => {
    const fixture = TestBed.createComponent(FormularioProductoComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('#pais_Origen') as HTMLInputElement;
    return { fixture, input, form: fixture.componentInstance as any };
  };

  const escribir = async (fixture: any, input: HTMLInputElement, texto: string) => {
    input.focus();
    input.dispatchEvent(new Event('focusin'));
    input.value = texto;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  const opciones = () =>
    Array.from(
      TestBed.inject(OverlayContainer).getContainerElement().querySelectorAll('mat-option')
    ) as HTMLElement[];

  it('al escribir actualiza el modelo y filtra las opciones sin importar tildes', async () => {
    const { fixture, input, form } = await renderizar();

    await escribir(fixture, input, 'peru');

    expect(form.productoModel().paisOrigen).toBe('peru');
    expect(opciones().map((o) => o.textContent?.trim())).toEqual(['Perú']);
  });

  it('al elegir una opción guarda el nombre del país en el formulario', async () => {
    const { fixture, input, form } = await renderizar();

    await escribir(fixture, input, 'por');
    opciones()[0].click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(form.productoModel().paisOrigen).toBe('Portugal');
    expect(input.value).toBe('Portugal');
    expect(form.productoForm.paisOrigen().invalid()).toBe(false);
  });
});
