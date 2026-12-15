import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ModalUbicacionComponent, Ubicacion } from './modal-ubicacion.component';

// Sin Google Maps en las pruebas: el modal usa Leaflet, que necesita ResizeObserver
class ResizeObserverFalso {
  observe = vi.fn();
  disconnect = vi.fn();
}

describe('ModalUbicacionComponent', () => {
  let dialogRefMock: { close: ReturnType<typeof vi.fn> };
  let snackBarMock: { open: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', ResizeObserverFalso);
    dialogRefMock = { close: vi.fn() };
    snackBarMock = { open: vi.fn() };
  });

  afterEach(() => vi.unstubAllGlobals());

  function crear(data: Partial<Ubicacion> | null) {
    TestBed.configureTestingModule({
      imports: [ModalUbicacionComponent],
      providers: [
        { provide: MatDialogRef, useValue: dialogRefMock },
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatSnackBar, useValue: snackBarMock }
      ]
    });
    const fixture = TestBed.createComponent(ModalUbicacionComponent);
    fixture.detectChanges();
    // Acceso a miembros protegidos solo para la prueba
    return fixture.componentInstance as unknown as {
      seleccion: () => google.maps.LatLngLiteral | null;
      confirmar: () => void;
      cancelar: () => void;
      usarMiUbicacion: () => void;
    };
  }

  it('al editar marca la ubicación actual redondeada a 6 decimales', () => {
    const modal = crear({ latitud: -2.12345678, longitud: -79.87654321 });

    expect(modal.seleccion()).toEqual({ lat: -2.123457, lng: -79.876543 });
  });

  it('al registrar no marca ningún punto y no deja confirmar', () => {
    const modal = crear({ latitud: Number.NaN, longitud: Number.NaN });

    expect(modal.seleccion()).toBeNull();
    modal.confirmar();
    expect(dialogRefMock.close).not.toHaveBeenCalled();
  });

  it('ignora coordenadas fuera de rango', () => {
    const modal = crear({ latitud: 120, longitud: -79.9 });

    expect(modal.seleccion()).toBeNull();
  });

  it('confirmar devuelve latitud y longitud', () => {
    const modal = crear({ latitud: -2.2, longitud: -79.9 });

    modal.confirmar();

    expect(dialogRefMock.close).toHaveBeenCalledWith({ latitud: -2.2, longitud: -79.9 });
  });

  it('cancelar cierra sin devolver nada', () => {
    const modal = crear(null);

    modal.cancelar();

    expect(dialogRefMock.close).toHaveBeenCalledWith();
  });

  it('usar mi ubicación marca la posición del navegador', () => {
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (ok: PositionCallback) =>
          ok({ coords: { latitude: -2.1, longitude: -79.8 } } as GeolocationPosition)
      }
    });
    const modal = crear(null);

    modal.usarMiUbicacion();

    expect(modal.seleccion()).toEqual({ lat: -2.1, lng: -79.8 });
  });

  it('avisa si se niega el permiso de ubicación', () => {
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (_ok: PositionCallback, error: PositionErrorCallback) =>
          error({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError)
      }
    });
    const modal = crear(null);

    modal.usarMiUbicacion();

    expect(snackBarMock.open.mock.calls[0][0]).toContain('Permiso de ubicación denegado');
    expect(modal.seleccion()).toBeNull();
  });
});
