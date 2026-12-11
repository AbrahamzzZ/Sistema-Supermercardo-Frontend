import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { IMAGE_DEFAULT } from '../../core/constants/imageDefault.const';

export class Metodos {
  static formatearFecha(fecha: string | Date | null | undefined): string {
    if (!fecha) return '';

    const fechaLocal =
      typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha)
        ? (() => {
            const [anio, mes, dia] = fecha.split('-').map(Number);
            return new Date(anio, mes - 1, dia);
          })()
        : new Date(fecha);

    if (Number.isNaN(fechaLocal.getTime())) return '';

    return fechaLocal.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }

  // Minúsculas y sin tildes, para comparar textos escritos por el usuario ("peru" = "Perú")
  static normalizarTexto(valor: string | null | undefined): string {
    return (valor ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  }

  static generarCodigo(): string {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    const numero = 10000 + (array[0] % 90000);
    return numero.toString();
  }

  static base64AImagen(valor: string | null | undefined): string {
    const imagen = (valor ?? '').trim();
    if (!imagen) return IMAGE_DEFAULT.default;
    if (/^(data:image\/|https?:\/\/|blob:)/i.test(imagen)) return imagen;

    const base64Limpio = imagen.replace(/\s/g, '');
    const tipos: [string, string][] = [
      ['/9j/', 'image/jpeg'],
      ['iVBORw0KGgo', 'image/png'],
      ['R0lGOD', 'image/gif'],
      ['UklGR', 'image/webp'],
      ['Qk', 'image/bmp'],
      ['PHN2Zy', 'image/svg+xml'],
      ['PD94bWwg', 'image/svg+xml']
    ];
    const mime = tipos.find(([prefijo]) => base64Limpio.startsWith(prefijo))?.[1];
    if (mime) return `data:${mime};base64,${base64Limpio}`;
    if (/^(\/|assets\/)/i.test(imagen)) return imagen;

    return `data:image/png;base64,${base64Limpio}`;
  }

  static exportarExcel(nombreArchivo: string, datos: any[], columnas: string[]) {
    const ws = XLSX.utils.json_to_sheet(datos, { header: columnas });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '');

    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const data = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });

    saveAs(data, `${nombreArchivo}.xlsx`);
  }

  static async exportarExcelConImagenes(
    nombreArchivo: string,
    columnas: { header: string; key: string; width?: number }[],
    datos: Record<string, unknown>[],
    claveImagen: string,
    tamanoImagen = 60
  ): Promise<void> {
    const exceljs: any = await import('exceljs');
    const Workbook = exceljs.Workbook ?? exceljs.default.Workbook;

    const libro = new Workbook();
    const hoja = libro.addWorksheet(nombreArchivo);
    hoja.columns = columnas;
    hoja.getRow(1).font = { bold: true };

    const indiceImagen = columnas.findIndex((c) => c.key === claveImagen);

    for (const [i, fila] of datos.entries()) {
      const src = fila[claveImagen];
      const row = hoja.addRow({ ...fila, [claveImagen]: '' });
      row.alignment = { vertical: 'middle' };

      if (indiceImagen < 0 || typeof src !== 'string' || !src) continue;

      const png = await this.imagenAPng(src, tamanoImagen);
      if (!png) continue;

      row.height = tamanoImagen * 0.75 + 6;
      const idImagen = libro.addImage({ base64: png, extension: 'png' });
      hoja.addImage(idImagen, {
        tl: { col: indiceImagen + 0.1, row: i + 1 + 0.05 },
        ext: { width: tamanoImagen, height: tamanoImagen }
      });
    }

    const buffer = await libro.xlsx.writeBuffer();
    saveAs(
      new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      }),
      `${nombreArchivo}.xlsx`
    );
  }

  private static imagenAPng(src: string, tamano: number): Promise<string | null> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = tamano;
        canvas.height = tamano;
        const ctx = canvas.getContext('2d');
        const ancho = img.naturalWidth || tamano;
        const alto = img.naturalHeight || tamano;
        if (!ctx) return resolve(null);

        const escala = Math.min(tamano / ancho, tamano / alto);
        const w = ancho * escala;
        const h = alto * escala;
        ctx.drawImage(img, (tamano - w) / 2, (tamano - h) / 2, w, h);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }
}
