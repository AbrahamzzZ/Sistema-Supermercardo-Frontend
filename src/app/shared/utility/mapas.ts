import * as L from 'leaflet';

// Leaflet busca sus íconos por una ruta relativa que no existe en el build de Angular;
// se apuntan a los que están en assets. Basta con importar este archivo una vez.
// @ts-expect-error - Leaflet icon configuration
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'assets/images/marker-icon-2x.png',
  iconUrl: 'assets/images/marker-icon.png',
  shadowUrl: 'assets/images/marker-shadow.png'
});

export const CAPA_OPENSTREETMAP = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
export const ATRIBUCION_OPENSTREETMAP = '© OpenStreetMap contributors';

/** Centro por defecto de los mapas (Guayaquil). */
export const CENTRO_PREDETERMINADO: google.maps.LatLngLiteral = { lat: -2.187746, lng: -79.894365 };

/** true si Google Maps cargó (hay API key válida); si no, se usa Leaflet. */
export function googleMapsDisponible(): boolean {
  return !!(window as { google?: { maps?: unknown } }).google?.maps;
}
