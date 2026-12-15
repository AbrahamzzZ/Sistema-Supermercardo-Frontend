import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  viewChild
} from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { GoogleMapsModule } from '@angular/google-maps';
import * as L from 'leaflet';
import { MaterialModule } from '../../../../shared/ui/material-module';
import {
  ATRIBUCION_OPENSTREETMAP,
  CAPA_OPENSTREETMAP,
  CENTRO_PREDETERMINADO,
  googleMapsDisponible
} from '../../../../shared/utility/mapas';

export interface Ubicacion {
  latitud: number;
  longitud: number;
}

type Punto = google.maps.LatLngLiteral;

const ZOOM_GENERAL = 12;
const ZOOM_DETALLE = 17;
const redondear = (valor: number) => Math.round(valor * 1e6) / 1e6;
const aPunto = (lat: number, lng: number): Punto => ({ lat: redondear(lat), lng: redondear(lng) });

@Component({
  selector: 'app-modal-ubicacion',
  imports: [MaterialModule, GoogleMapsModule],
  templateUrl: './modal-ubicacion.component.html',
  styleUrl: './modal-ubicacion.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ModalUbicacionComponent implements AfterViewInit, OnDestroy {
  private readonly dialogRef = inject(MatDialogRef<ModalUbicacionComponent, Ubicacion>);
  private readonly datos = inject<Partial<Ubicacion> | null>(MAT_DIALOG_DATA, { optional: true });
  private readonly snackBar = inject(MatSnackBar);

  protected readonly usarGoogle = googleMapsDisponible();
  protected readonly seleccion = signal<Punto | null>(this.puntoInicial());
  protected readonly centro = signal<Punto>(this.seleccion() ?? CENTRO_PREDETERMINADO);
  protected readonly zoom = signal(this.seleccion() ? ZOOM_DETALLE : ZOOM_GENERAL);
  protected readonly ubicando = signal(false);

  protected readonly opcionesGoogle: google.maps.MapOptions = {
    streetViewControl: false,
    mapTypeControl: false,
    clickableIcons: false
  };
  protected readonly opcionesMarcadorGoogle: google.maps.MarkerOptions = { draggable: true };

  private readonly contenedorLeaflet = viewChild<ElementRef<HTMLDivElement>>('mapaLeaflet');
  private mapaLeaflet?: L.Map;
  private marcadorLeaflet?: L.Marker;
  private observadorTamano?: ResizeObserver;

  ngAfterViewInit(): void {
    if (!this.usarGoogle) this.iniciarLeaflet();
  }

  ngOnDestroy(): void {
    this.observadorTamano?.disconnect();
    this.mapaLeaflet?.remove();
  }

  /** Clic en el mapa o fin del arrastre del marcador de Google. */
  protected seleccionarGoogle(evento: google.maps.MapMouseEvent): void {
    const posicion = evento.latLng;
    if (posicion) this.seleccionar(aPunto(posicion.lat(), posicion.lng()));
  }

  protected usarMiUbicacion(): void {
    if (!('geolocation' in navigator)) {
      this.mostrarMensaje('Este navegador no permite obtener la ubicación.');
      return;
    }

    this.ubicando.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.ubicando.set(false);
        const punto = aPunto(coords.latitude, coords.longitude);
        this.seleccionar(punto);
        this.centrar(punto);
      },
      (error) => {
        this.ubicando.set(false);
        this.mostrarMensaje(
          error.code === error.PERMISSION_DENIED
            ? 'Permiso de ubicación denegado. Actívelo en el navegador o elija el punto en el mapa.'
            : 'No se pudo obtener su ubicación. Elija el punto en el mapa.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  protected confirmar(): void {
    const punto = this.seleccion();
    if (punto) this.dialogRef.close({ latitud: punto.lat, longitud: punto.lng });
  }

  protected cancelar(): void {
    this.dialogRef.close();
  }

  private seleccionar(punto: Punto): void {
    this.seleccion.set(punto);
    this.moverMarcadorLeaflet(punto);
  }

  private centrar(punto: Punto): void {
    this.centro.set(punto);
    this.zoom.set(ZOOM_DETALLE);
    this.mapaLeaflet?.setView([punto.lat, punto.lng], ZOOM_DETALLE);
  }

  private puntoInicial(): Punto | null {
    const { latitud, longitud } = this.datos ?? {};
    const valido =
      Number.isFinite(latitud) &&
      Number.isFinite(longitud) &&
      Math.abs(latitud!) <= 90 &&
      Math.abs(longitud!) <= 180 &&
      !(latitud === 0 && longitud === 0);
    return valido ? aPunto(latitud!, longitud!) : null;
  }

  // ---- Leaflet ----

  private iniciarLeaflet(): void {
    const contenedor = this.contenedorLeaflet()?.nativeElement;
    if (!contenedor) return;

    const { lat, lng } = this.centro();
    this.mapaLeaflet = L.map(contenedor).setView([lat, lng], this.zoom());
    L.tileLayer(CAPA_OPENSTREETMAP, { attribution: ATRIBUCION_OPENSTREETMAP }).addTo(
      this.mapaLeaflet
    );
    this.mapaLeaflet.on('click', (e: L.LeafletMouseEvent) =>
      this.seleccionar(aPunto(e.latlng.lat, e.latlng.lng))
    );

    const inicial = this.seleccion();
    if (inicial) this.moverMarcadorLeaflet(inicial);

    // Dentro del modal el mapa se crea antes de que termine la animación de apertura y Leaflet
    // calcula mal el tamaño (se ve gris o cortado); se recalcula cada vez que cambia.
    this.observadorTamano = new ResizeObserver(() => this.mapaLeaflet?.invalidateSize());
    this.observadorTamano.observe(contenedor);
  }

  private moverMarcadorLeaflet(punto: Punto): void {
    if (!this.mapaLeaflet) return;

    if (this.marcadorLeaflet) {
      this.marcadorLeaflet.setLatLng([punto.lat, punto.lng]);
      return;
    }

    this.marcadorLeaflet = L.marker([punto.lat, punto.lng], { draggable: true }).addTo(
      this.mapaLeaflet
    );
    this.marcadorLeaflet.on('dragend', () => {
      const { lat, lng } = this.marcadorLeaflet!.getLatLng();
      this.seleccion.set(aPunto(lat, lng));
    });
  }

  private mostrarMensaje(mensaje: string): void {
    this.snackBar.open(mensaje, 'Cerrar', {
      duration: 4000,
      horizontalPosition: 'end',
      verticalPosition: 'bottom',
      panelClass: ['error-snackbar']
    });
  }
}
