import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Metodos } from './metodos';

export const LOGO_POR_DEFECTO = 'assets/images/logo.png';

export interface DatoComprobante {
  etiqueta: string;
  valor: string | number | null | undefined;
}

export interface ComprobantePdf {
  nombreNegocio: string;
  logo: HTMLImageElement | null;
  titulo: string;
  datos: DatoComprobante[];
  columnas: { header: string; dataKey: string }[];
  filas: Record<string, string | number>[];
  totales: DatoComprobante[];
  mensajeFinal: string;
  nombreArchivo: string;
}

export function dinero(valor: unknown): string {
  return `$${(Number(valor) || 0).toFixed(2)}`;
}

// El monolito envía la fecha como dd/MM/yyyy y los microservicios como fecha ISO: se muestran igual
export function textoFecha(valor: string | Date | null | undefined): string {
  if (!valor) return '';
  if (typeof valor === 'string' && /^\d{2}\/\d{2}\/\d{4}$/.test(valor)) return valor;
  return Metodos.formatearFecha(valor) || String(valor);
}

export function nombreCompleto(nombres?: string | null, apellidos?: string | null): string {
  return `${nombres ?? ''} ${apellidos ?? ''}`.trim();
}

function srcLogoNegocio(logoBase64: string | null | undefined): string {
  const limpio = logoBase64?.toString().trim();
  if (!limpio) return LOGO_POR_DEFECTO;
  return limpio.startsWith('data:image/') ? limpio : `data:image/png;base64,${limpio}`;
}

function cargarImagen(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Si no carga el logo del negocio se usa el de por defecto; si tampoco, el PDF sale sin logo
export async function cargarLogo(
  logoBase64: string | null | undefined
): Promise<HTMLImageElement | null> {
  return (await cargarImagen(srcLogoNegocio(logoBase64))) ?? (await cargarImagen(LOGO_POR_DEFECTO));
}

export function generarComprobantePdf(c: ComprobantePdf): void {
  const doc = new jsPDF();
  const anchoPagina = doc.internal.pageSize.getWidth();
  const altoPagina = doc.internal.pageSize.getHeight();
  const texto = (v: DatoComprobante) => `${v.etiqueta}: ${v.valor ?? ''}`;

  if (c.logo) {
    doc.addImage(c.logo, 'PNG', (anchoPagina - 30) / 2, 10, 30, 30);
  }

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(c.nombreNegocio, anchoPagina / 2, 45, { align: 'center' });

  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text(c.titulo, anchoPagina / 2, 53, { align: 'center' });

  doc.setDrawColor(0);
  doc.setLineWidth(0.5);
  doc.line(10, 58, anchoPagina - 10, 58);

  // Datos en dos columnas; un texto largo (una dirección) se corta para no invadir la otra columna
  doc.setFontSize(10);
  let y = 66;
  for (let i = 0; i < c.datos.length; i += 2) {
    doc.text(texto(c.datos[i]), 10, y, { maxWidth: 95 });
    if (c.datos[i + 1]) doc.text(texto(c.datos[i + 1]), 110, y, { maxWidth: 90 });
    y += 6;
  }

  autoTable(doc, {
    columns: c.columnas,
    body: c.filas,
    startY: y + 2,
    theme: 'grid',
    headStyles: { fillColor: [41, 128, 185], textColor: 255, fontSize: 10 },
    bodyStyles: { fontSize: 9 },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    styles: { halign: 'center', cellPadding: 2 }
  });

  // Totales en recuadro gris; si no caben en la página actual pasan a una nueva
  const filasTotales = Math.ceil(c.totales.length / 2);
  const altoTotales = 8 + filasTotales * 6;
  let finalY: number =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y;
  if (finalY + altoTotales + 10 > altoPagina - 15) {
    doc.addPage();
    finalY = 10;
  }

  doc.setFillColor(240, 240, 240);
  doc.rect(10, finalY + 5, anchoPagina - 20, altoTotales, 'F');
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  c.totales.forEach((total, i) => {
    const x = i % 2 === 0 ? 12 : 110;
    doc.text(texto(total), x, finalY + 12 + Math.floor(i / 2) * 6);
  });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'italic');
  doc.text(c.mensajeFinal, anchoPagina / 2, altoPagina - 10, { align: 'center' });

  doc.save(c.nombreArchivo);
}
