import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, ChangeDetectionStrategy, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, FormsModule } from '@angular/forms';
import { MatTableDataSource } from '@angular/material/table';
import { catchError, debounceTime, EMPTY, map, Observable, of, Subject, switchMap } from 'rxjs';
import { VentaService } from '../../../../core/services/venta.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MaterialModule } from '../../../../shared/ui/material-module';
import { NegocioService } from '../../../../core/services/negocio.service';
import { IVentaRepuesta } from '../../../../core/interfaces/Dto/venta/iventa-repuesta';
import { IDetallesVenta } from '../../../../core/interfaces/Dto/venta/idetalles-venta';
import { IErrorHttp } from '../../../../core/interceptor/error.interceptor';

const LOGO_POR_DEFECTO = 'assets/images/logo.png';
const MENSAJE_NO_EXISTE = 'No existe ninguna venta con ese número de documento.';

type ResultadoBusqueda =
  | { tipo: 'encontrada'; venta: IVentaRepuesta; detalles: IDetallesVenta[]; errorDetalle?: string }
  | { tipo: 'error'; mensaje: string };

@Component({
  selector: 'app-detalle-venta',
  imports: [MaterialModule, FormsModule, CurrencyPipe],
  templateUrl: './detalle-venta.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './detalle-venta.component.scss'
})
export class DetalleVentaComponent implements OnInit {
  public mensajeBusqueda = '';
  public venta!: FormGroup;
  public nombreNegocio = '';
  public logoBase64: string | null = null;
  public ventaCargada = false;
  public buscando = false;
  private readonly snackBar = inject(MatSnackBar);
  private readonly servicio = inject(VentaService);
  private readonly fb = inject(FormBuilder);
  private readonly negocioServicio = inject(NegocioService);
  private readonly destroyRef = inject(DestroyRef);
  // Cada número válido que se teclea entra aquí; '' cancela la búsqueda en curso
  private readonly busqueda$ = new Subject<string>();
  public dataSource = new MatTableDataSource<IDetallesVenta>();
  public columnasTabla: string[] = [
    'id',
    'nombre',
    'precio_Venta',
    'cantidad',
    'subTotal',
    'descuento'
  ];

  ngOnInit(): void {
    this.venta = this.fb.group({
      fecha: [''],
      tipoDocumento: [''],
      numeroDocumento: [''],
      codigoUsuario: [''],
      nombreUsuario: [''],
      nombreSucursal: [''],
      direccionSucursal: [''],
      codigoCliente: [''],
      cliente: [''],
      cedulaCliente: [''],
      direccionCliente: [''],
      totalPagar: [''],
      pagaCon: [''],
      cambio: [''],
      conDescuento: ['']
    });

    this.negocioServicio.obtener(1).subscribe({
      next: (resp: any) => {
        this.nombreNegocio = resp.data.nombre;
        this.logoBase64 = resp.data.logo || resp.data.imagenBase64 || null;
      },
      error: () => {
        this.logoBase64 = null;
      }
    });

    // debounceTime: espera a que el usuario deje de teclear antes de consultar.
    // switchMap: cancela la consulta anterior, así una respuesta vieja nunca pisa a la nueva.
    this.busqueda$
      .pipe(
        debounceTime(400),
        switchMap((numero) => (numero ? this.buscarVenta(numero) : EMPTY)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((resultado) => this.mostrarResultado(resultado));
  }

  private getLogoSrc(): string {
    if (!this.logoBase64) {
      return LOGO_POR_DEFECTO;
    }

    const trimmed = this.logoBase64.toString().trim();
    if (trimmed.startsWith('data:image/')) {
      return trimmed;
    }

    return `data:image/png;base64,${trimmed}`;
  }

  filtrarVenta(numeroDocumento: string) {
    this.mensajeBusqueda = '';
    numeroDocumento = numeroDocumento.trim();

    if (!numeroDocumento) {
      this.cancelarBusqueda();
      return;
    }

    if (!/^\d+$/.test(numeroDocumento)) {
      this.cancelarBusqueda();
      this.limpiar();
      this.mensajeBusqueda = 'El número de documento solo puede contener dígitos.';
      return;
    }

    // Los números tienen al menos 5 dígitos (00001) y desde la venta 100000 tienen más
    if (numeroDocumento.length < 5) {
      this.cancelarBusqueda();
      this.limpiar();
      return;
    }

    this.buscando = true;
    this.busqueda$.next(numeroDocumento);
  }

  private cancelarBusqueda() {
    this.buscando = false;
    this.busqueda$.next('');
  }

  private buscarVenta(numero: string): Observable<ResultadoBusqueda> {
    return this.servicio.obtener(numero).pipe(
      switchMap((resp): Observable<ResultadoBusqueda> => {
        const venta = resp?.data;
        if (!venta) {
          return of({ tipo: 'error', mensaje: MENSAJE_NO_EXISTE });
        }

        return this.servicio.obtenerDetalleVenta(venta.id_Venta).pipe(
          map((r): ResultadoBusqueda => ({ tipo: 'encontrada', venta, detalles: r?.data ?? [] })),
          catchError((err: IErrorHttp) =>
            of<ResultadoBusqueda>({
              tipo: 'encontrada',
              venta,
              detalles: [],
              errorDetalle: err?.message || 'Error al obtener el detalle de la venta.'
            })
          )
        );
      }),
      catchError((err: IErrorHttp) =>
        of<ResultadoBusqueda>({
          tipo: 'error',
          mensaje:
            err?.status === 404 ? MENSAJE_NO_EXISTE : err?.message || 'No se pudo consultar la venta.'
        })
      )
    );
  }

  private mostrarResultado(resultado: ResultadoBusqueda) {
    this.buscando = false;

    if (resultado.tipo === 'error') {
      this.limpiar();
      this.mensajeBusqueda = resultado.mensaje;
      return;
    }

    const { venta, detalles, errorDetalle } = resultado;

    this.venta.patchValue({
      fecha: venta.fecha_Venta,
      tipoDocumento: venta.tipo_Documento,
      numeroDocumento: venta.numero_Documento,
      codigoUsuario: venta.codigo_Usuario,
      nombreUsuario: venta.nombre_Completo,
      nombreSucursal: venta.nombre_Sucursal,
      direccionSucursal: venta.direccion_Sucursal,
      codigoCliente: venta.codigo_Cliente,
      cliente: `${venta.nombres_Cliente} ${venta.apellidos_Cliente}`,
      cedulaCliente: venta.cedula_Cliente,
      direccionCliente: venta.direccion_Cliente ?? '',
      totalPagar: venta.monto_Total,
      pagaCon: venta.monto_Pago,
      cambio: venta.monto_Cambio,
      conDescuento: venta.descuento
    });
    this.dataSource.data = detalles;
    this.ventaCargada = true;

    if (errorDetalle) {
      this.mostrarMensaje(errorDetalle, 'error');
    }
  }

  async descargarPDF() {
    if (!this.ventaCargada) {
      this.mostrarMensaje('Primero busque una venta para descargar su comprobante.', 'error');
      return;
    }

    // Si no carga el logo del negocio se usa el de por defecto; si tampoco, el PDF sale sin logo
    const logo =
      (await this.cargarImagen(this.getLogoSrc())) ?? (await this.cargarImagen(LOGO_POR_DEFECTO));

    this.generarPDF(logo);
  }

  private cargarImagen(src: string): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  private generarPDF(logo: HTMLImageElement | null) {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const datos = this.venta.value;
    const dinero = (valor: unknown) => `$${(Number(valor) || 0).toFixed(2)}`;

    // Logo centrado
    if (logo) {
      doc.addImage(logo, 'PNG', (pageWidth - 30) / 2, 10, 30, 30);
    }

    // Nombre de la empresa
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(this.nombreNegocio, pageWidth / 2, 45, { align: 'center' });

    // Subtítulo
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`Comprobante de Venta N° ${datos.numeroDocumento}`, pageWidth / 2, 53, {
      align: 'center'
    });

    // Línea separadora
    doc.setDrawColor(0);
    doc.setLineWidth(0.5);
    doc.line(10, 58, pageWidth - 10, 58);

    // Información de la venta
    doc.setFontSize(10);
    doc.text(`Fecha: ${datos.fecha}`, 10, 66);
    doc.text(`Tipo Doc: ${datos.tipoDocumento}`, 110, 66);

    doc.text(`Sucursal: ${datos.nombreSucursal}`, 10, 72);
    doc.text(`Dirección: ${datos.direccionSucursal}`, 110, 72);

    doc.text(`Vendedor: ${datos.nombreUsuario}`, 10, 78);
    doc.text(`Código: ${datos.codigoUsuario}`, 110, 78);

    doc.text(`Cliente: ${datos.cliente}`, 10, 84);
    doc.text(`Cédula: ${datos.cedulaCliente}`, 110, 84);

    // La dirección es opcional: si el cliente la dio, va en una línea más y la tabla baja
    let inicioTabla = 90;
    if (datos.direccionCliente) {
      doc.text(`Dirección cliente: ${datos.direccionCliente}`, 10, 90, {
        maxWidth: pageWidth - 20
      });
      inicioTabla = 96;
    }

    // Columnas de la tabla
    const columnas = [
      { header: 'Producto', dataKey: 'nombre' },
      { header: 'Cantidad', dataKey: 'cantidad' },
      { header: 'Precio', dataKey: 'precio_Venta' },
      { header: 'Subtotal', dataKey: 'subTotal' },
      { header: 'Descuento', dataKey: 'descuento' }
    ];

    // Filas de datos
    const filas = this.dataSource.data.map((item) => ({
      nombre: item.productos,
      cantidad: item.cantidad,
      precio_Venta: dinero(item.precio_Venta),
      subTotal: dinero(item.subTotal),
      descuento: `${item.porcentaje_Descuento}%`
    }));

    autoTable(doc, {
      columns: columnas,
      body: filas,
      startY: inicioTabla,
      theme: 'grid',
      headStyles: { fillColor: [41, 128, 185], textColor: 255, fontSize: 10 },
      bodyStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      styles: { halign: 'center', cellPadding: 2 }
    });

    // Totales en recuadro gris; si no caben en la página actual pasan a una nueva
    let finalY: number = (doc as any).lastAutoTable?.finalY || 85;
    if (finalY + 30 > pageHeight - 15) {
      doc.addPage();
      finalY = 10;
    }

    doc.setFillColor(240, 240, 240);
    doc.rect(10, finalY + 5, pageWidth - 20, 20, 'F');

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(`Total a pagar: ${dinero(datos.totalPagar)}`, 12, finalY + 12);
    doc.text(`Descuento aplicado: ${dinero(datos.conDescuento)}`, 100, finalY + 12);
    doc.text(`Pagó con: ${dinero(datos.pagaCon)}`, 12, finalY + 18);
    doc.text(`Cambio: ${dinero(datos.cambio)}`, 100, finalY + 18);

    // Mensaje final
    doc.setFontSize(9);
    doc.setFont('helvetica', 'italic');
    doc.text('¡Gracias por su compra!', pageWidth / 2, pageHeight - 10, { align: 'center' });

    doc.save(`detalle_venta_${datos.numeroDocumento}.pdf`);
  }

  limpiar() {
    this.venta.reset();
    this.dataSource.data = [];
    this.ventaCargada = false;
  }

  mostrarMensaje(mensaje: string, tipo: 'success' | 'error' = 'success') {
    const className = tipo === 'success' ? 'success-snackbar' : 'error-snackbar';

    this.snackBar.open(mensaje, 'Cerrar', {
      duration: 3000,
      horizontalPosition: 'end',
      verticalPosition: 'bottom',
      panelClass: [className]
    });
  }
}
