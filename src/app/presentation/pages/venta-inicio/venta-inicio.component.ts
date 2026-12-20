import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, map, Observable, of } from 'rxjs';
import { MatTableDataSource } from '@angular/material/table';
import { MatDialog } from '@angular/material/dialog';
import { IProducto } from '../../../core/interfaces/producto';
import { MatSnackBar } from '@angular/material/snack-bar';
import { VentaService } from '../../../core/services/venta.service';
import { ProductoStockService } from '../../../core/services/producto-stock.service';
import { ModalClienteComponent } from '../../components/modal/modal-cliente/modal-cliente.component';
import { ICliente, esConsumidorFinal } from '../../../core/interfaces/cliente';
import { ClienteService } from '../../../core/services/cliente.service';
import { ModalProductoComponent } from '../../components/modal/modal-producto/modal-producto.component';
import { OfertaService } from '../../../core/services/oferta.service';
import { IOfertaProducto } from '../../../core/interfaces/Dto/ioferta-producto';
import { Router } from '@angular/router';
import { IVenta } from '../../../core/interfaces/venta';
import { CurrencyPipe } from '@angular/common';
import { DialogoNumeroDocumentoComponent } from '../../components/dialog/dialogo-numero-documento/dialogo-numero-documento.component';
import { ModalSucursalComponent } from '../../components/modal/modal-sucursal/modal-sucursal.component';
import { ModalOfertaComponent } from '../../components/modal/modal-oferta/modal-oferta.component';
import { ISucursal } from '../../../core/interfaces/sucursal';
import { MaterialModule } from '../../../shared/ui/material-module';
import { IErrorHttp } from '../../../core/interceptor/error.interceptor';

interface ItemCarrito {
  id: number;
  nombre: string;
  precioVenta: number;
  cantidad: number;
  descuento: number;
  subtotal: number;
}

function fechaLocalHoy(): string {
  const d = new Date();
  const dosDigitos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}`;
}

@Component({
  selector: 'app-venta-inicio',
  imports: [MaterialModule, FormsModule, CurrencyPipe],
  templateUrl: './venta-inicio.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './venta-inicio.component.scss'
})
export class VentaInicioComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly servicioVenta = inject(VentaService);
  private readonly ofertaServicio = inject(OfertaService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly servicioProductoStock = inject(ProductoStockService);
  private readonly servicioCliente = inject(ClienteService);
  public hoy = fechaLocalHoy();
  public tipoComprobante = 'Boleta';
  public clienteSeleccionado: ICliente | null = null;
  // Cliente por defecto: la venta empieza a Consumidor final y vuelve a él al limpiar
  private consumidorFinal: ICliente | null = null;
  public ofertaAplicada: IOfertaProducto | null = null;
  private ofertaSeleccionada: IOfertaProducto | null = null;
  public productoSeleccionado: IProducto | null = null;
  public sucursalSelecionada: ISucursal | null = null;
  public producto = { precioVenta: 0, cantidad: 0, subTotal: 0, descuento: 0 };
  public productosAgregados: ItemCarrito[] = [];
  public dataSource = new MatTableDataSource<ItemCarrito>();
  public columnasTabla: string[] = [
    'ID',
    'nombre',
    'precioVenta',
    'cantidad',
    'subtotal',
    'descuento',
    'accion'
  ];

  public totalSinDescuento = 0;
  public pagaCon: number | null = 0;
  public cambio = 0;
  public totalConDescuento = 0;
  public montoDescuento = 0;
  public registrando = false;
  private ofertas: IOfertaProducto[] = [];

  ngOnInit(): void {
    this.cargarOfertas();
    this.cargarConsumidorFinal();
  }

  private cargarConsumidorFinal() {
    this.servicioCliente.consumidorFinal().subscribe({
      next: (resp) => {
        if (resp.isSuccess && resp.data) {
          this.consumidorFinal = resp.data;
          // Solo si el cajero todavía no eligió otro cliente
          this.clienteSeleccionado ??= resp.data;
        }
      },
      // Si no está disponible, el cajero elige el cliente desde el modal como antes
      error: (err) => console.warn('No se pudo cargar el cliente Consumidor final.', err)
    });
  }

  get esVentaAConsumidorFinal(): boolean {
    return esConsumidorFinal(this.clienteSeleccionado);
  }

  abrirModalSucursal() {
    const dialogRef = this.dialog.open(ModalSucursalComponent, {
      width: '800px'
    });

    dialogRef.afterClosed().subscribe((result: ISucursal) => {
      if (result) {
        this.sucursalSelecionada = result;
      }
    });
  }

  abrirModalClientes() {
    const dialogRef = this.dialog.open(ModalClienteComponent, {
      width: '800px'
    });

    dialogRef.afterClosed().subscribe((result: ICliente) => {
      if (result) {
        this.clienteSeleccionado = result;
      }
    });
  }

  abrirModalProductos() {
    if (!this.sucursalSelecionada) {
      this.mostrarMensaje('Debe seleccionar una sucursal antes de buscar productos.', 'error');
      return;
    }

    const idSucursal = this.sucursalSelecionada.id_Sucursal;
    const dialogRef = this.dialog.open(ModalProductoComponent, {
      width: '800px',
      data: { idSucursal }
    });

    dialogRef.afterClosed().subscribe((result: IProducto) => {
      if (!result) return;

      this.servicioProductoStock.completar(result, idSucursal).subscribe({
        next: (producto) => {
          this.aplicarProductoYOferta(producto);

          // Actualiza las ofertas en segundo plano. El aviso anterior se muestra
          // inmediatamente con la información ya cargada, sin esperar esta consulta.
          this.actualizarOfertas().subscribe({
            next: () => this.aplicarProductoYOferta(producto, false)
          });
        },
        error: (err: IErrorHttp) => {
          this.productoSeleccionado = null;
          this.producto.precioVenta = 0;
          this.mostrarMensaje(`No se pudo obtener el stock del producto. ${err.message}`, 'error');
        }
      });
    });
  }

  abrirModalOfertas() {
    const dialogRef = this.dialog.open(ModalOfertaComponent, {
      width: '800px'
    });

    dialogRef.afterClosed().subscribe((result: IOfertaProducto) => {
      if (!result) return;

      if (
        this.productoSeleccionado &&
        result.id_Producto !== this.productoSeleccionado.id_Producto
      ) {
        this.mostrarMensaje(
          `La oferta "${result.nombre_Oferta}" corresponde a otro producto.`,
          'error'
        );
        return;
      }

      this.ofertaSeleccionada = result;
      this.ofertaAplicada = result;
      this.mostrarMensaje(`Hay una oferta para ${result.nombre_Producto}!`, 'oferta');
    });
  }

  private aplicarProductoYOferta(producto: IProducto, mostrarAviso = true): void {
    const ofertaAnterior = this.ofertaAplicada;
    const cambiosCarrito = this.recalcularDescuentosCarrito();

    this.productoSeleccionado = producto;
    this.producto.precioVenta = Number(producto.precio_Venta) || 0;
    const ofertaSeleccionada =
      this.ofertaSeleccionada?.id_Producto === producto.id_Producto
        ? this.ofertaSeleccionada
        : null;
    this.ofertaAplicada = ofertaSeleccionada ?? this.ofertaVigente(producto.id_Producto);

    const ofertaCambio =
      ofertaAnterior?.id_Oferta !== this.ofertaAplicada?.id_Oferta;
    const mensajeOferta = this.ofertaAplicada
      ? `Hay una oferta para ${producto.nombre_Producto}!`
      : '';

    if (cambiosCarrito.length > 0) {
      this.mostrarMensaje(
        `Se actualizaron ofertas de productos del carrito: ${cambiosCarrito.join(', ')}. ${mensajeOferta}`.trim(),
        'aviso'
      );
    } else if (mensajeOferta && (mostrarAviso || ofertaCambio)) {
      this.mostrarMensaje(mensajeOferta, 'oferta');
    }
  }

  cargarOfertas() {
    this.actualizarOfertas().subscribe();
  }

  // Descarga las ofertas y recalcula "hoy" (la pantalla puede quedar abierta de un día para otro).
  // Si la consulta falla se conservan las ofertas que ya se tenían.
  private actualizarOfertas(): Observable<void> {
    return this.ofertaServicio.lista().pipe(
      map((resp) => {
        this.ofertas = resp.data ?? [];
        this.hoy = fechaLocalHoy();
      }),
      catchError(() => of(undefined))
    );
  }

  private recalcularDescuentosCarrito(): string[] {
    const cambios: string[] = [];

    for (const item of this.productosAgregados) {
      const descuento = this.ofertaVigente(item.id)?.descuento ?? 0;
      if (descuento !== item.descuento) {
        cambios.push(`"${item.nombre}" ${item.descuento}% → ${descuento}%`);
        item.descuento = descuento;
        item.subtotal = this.calcularSubtotal(item.precioVenta, item.cantidad, descuento);
      }
    }

    if (cambios.length > 0) {
      this.dataSource.data = [...this.productosAgregados];
      this.calcularTotal();
    }

    return cambios;
  }

  private calcularSubtotal(precioVenta: number, cantidad: number, descuento: number): number {
    const subtotal = precioVenta * cantidad;
    return this.redondearDinero(subtotal - subtotal * (descuento / 100));
  }

  ofertaVigente(idProducto: number): IOfertaProducto | null {
    const vigentes = this.ofertas.filter(
      (oferta) =>
        oferta.id_Producto === idProducto &&
        oferta.estado &&
        oferta.fecha_Inicio.substring(0, 10) <= this.hoy &&
        this.hoy <= oferta.fecha_Fin.substring(0, 10)
    );

    return vigentes.reduce<IOfertaProducto | null>(
      (mejor, oferta) => (!mejor || oferta.descuento > mejor.descuento ? oferta : mejor),
      null
    );
  }

  verDetalleVenta() {
    this.router.navigate(['venta/detalle-venta']);
  }

  agregarProducto() {
    if (!this.productoSeleccionado) {
      this.mostrarMensaje('Debe seleccionar un producto.', 'error');
      return;
    }

    const cantidad = Number(this.producto.cantidad);
    if (!cantidad || cantidad <= 0) {
      this.mostrarMensaje('La cantidad debe ser mayor que 0.', 'error');
      return;
    }

    if (!Number.isInteger(cantidad)) {
      this.mostrarMensaje('La cantidad debe ser un número entero.', 'error');
      return;
    }

    const productoExistente = this.productosAgregados.find(
      (item) => item.id === this.productoSeleccionado?.id_Producto
    );
    const cantidadExistente = productoExistente?.cantidad ?? 0;

    if (cantidadExistente + cantidad > (this.productoSeleccionado.stock ?? 0)) {
      this.mostrarMensaje('La cantidad acumulada supera al stock del producto.', 'error');
      return;
    }

    const precioVenta = Number(this.productoSeleccionado.precio_Venta);
    const descuento =
      this.ofertaAplicada?.id_Producto === this.productoSeleccionado.id_Producto
        ? this.ofertaAplicada.descuento
        : (this.ofertaVigente(this.productoSeleccionado.id_Producto)?.descuento ?? 0);

    if (productoExistente) {
      productoExistente.cantidad = cantidadExistente + cantidad;
      productoExistente.precioVenta = precioVenta;
      productoExistente.descuento = descuento;
      productoExistente.subtotal = this.calcularSubtotal(
        precioVenta,
        productoExistente.cantidad,
        descuento
      );
    } else {
      this.productosAgregados.push({
        id: this.productoSeleccionado.id_Producto,
        nombre: this.productoSeleccionado.nombre_Producto,
        precioVenta,
        cantidad,
        descuento,
        subtotal: this.calcularSubtotal(precioVenta, cantidad, descuento)
      });
    }

    this.dataSource.data = [...this.productosAgregados];

    this.calcularTotal();
    this.productoSeleccionado = null;
    this.ofertaAplicada = null;
    this.ofertaSeleccionada = null;
    this.producto.cantidad = 0;
    this.producto.precioVenta = 0;
  }

  eliminarProducto(idProducto: number) {
    this.productosAgregados = this.productosAgregados.filter((item) => item.id !== idProducto);
    this.dataSource.data = [...this.productosAgregados];
    this.calcularTotal();
  }

  calcularTotal() {
    const total = this.redondearDinero(
      this.productosAgregados.reduce(
        (acc, item) => acc + Number(item.precioVenta) * Number(item.cantidad),
        0
      )
    );
    const totalConDescuento = this.redondearDinero(
      this.productosAgregados.reduce((acc, item) => acc + Number(item.subtotal), 0)
    );
    const montoDescuento = this.redondearDinero(total - totalConDescuento);

    this.totalSinDescuento = total;
    this.totalConDescuento = totalConDescuento;
    this.montoDescuento = montoDescuento;

    const pago = Number(this.pagaCon);
    this.cambio = pago >= totalConDescuento ? this.redondearDinero(pago - totalConDescuento) : 0;

    return totalConDescuento;
  }

  private redondearDinero(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }

  // Mientras el cajero escribe solo se actualiza el cambio, sin mensajes
  calcularCambio() {
    this.calcularTotal();
  }

  // Se valida al salir del campo, cuando el cajero ya terminó de escribir
  validarPago() {
    this.calcularTotal();

    if (this.pagaCon === null || String(this.pagaCon).trim() === '') {
      return;
    }

    const pago = Number(this.pagaCon);
    if (Number.isNaN(pago)) {
      this.mostrarMensaje('Debe ingresar un número válido en "Paga con".', 'error');
    } else if (pago < 0) {
      this.mostrarMensaje('No se permiten valores negativos en "Paga con".', 'error');
    } else if (this.productosAgregados.length > 0 && pago < this.totalConDescuento) {
      this.mostrarMensaje('El monto ingresado en "Paga con" es insuficiente.', 'error');
    }
  }

  mostrarTotal() {
    return this.totalSinDescuento;
  }

  registrarVenta() {
    if (!this.clienteSeleccionado) {
      this.mostrarMensaje('Debe seleccionar un cliente.', 'error');
      return;
    } else if (!this.sucursalSelecionada) {
      this.mostrarMensaje('Debe seleccionar una sucursal.', 'error');
      return;
    } else if (this.productosAgregados.length === 0) {
      this.mostrarMensaje('Debe agregar al menos un producto.', 'error');
      return;
    }

    this.calcularTotal();
    if (!(Number(this.pagaCon) >= this.totalConDescuento)) {
      this.mostrarMensaje('El monto ingresado en "Paga con" es insuficiente.', 'error');
      return;
    }

    if (this.registrando) {
      return;
    }

    const venta: IVenta = {
      id_Sucursal: this.sucursalSelecionada.id_Sucursal,
      id_Cliente: this.clienteSeleccionado.id_Cliente,
      tipo_Documento: this.tipoComprobante,
      monto_Pago: Number(this.pagaCon),
      detalles: this.productosAgregados.map((p) => ({
        id_Producto: p.id,
        cantidad: p.cantidad
      }))
    };

    const totalEnPantalla = this.totalConDescuento;

    this.registrando = true;
    this.servicioVenta.registrar(venta).subscribe({
      next: (response) => {
        this.registrando = false;

        if (!response.isSuccess) {
          this.mostrarMensaje(response.message || 'No se pudo registrar la venta.', 'error');
          return;
        }

        const registrada = response.data;
        const total = registrada.monto_Total.toFixed(2);
        const cambio = registrada.monto_Cambio.toFixed(2);

        // El servidor decide el total; si no coincide con la pantalla (cambió una oferta o un precio) se avisa con un mensaje que no se cierra solo, para que el cajero entregue el cambio correcto
        if (Math.abs(registrada.monto_Total - totalEnPantalla) >= 0.01) {
          this.mostrarMensaje(
            `Atención: el total cobrado fue $${total} (en pantalla decía $${totalEnPantalla.toFixed(2)}) porque cambió una oferta o un precio. Cambio a entregar: $${cambio}.`,
            'aviso'
          );
        } else {
          this.mostrarMensaje(`Venta registrada. Total cobrado: $${total} — Cambio: $${cambio}`, 'success');
        }
        this.dialog.open(DialogoNumeroDocumentoComponent, {
          width: '400px',
          data: { numeroDocumento: registrada.numero_Documento }
        });
        this.limpiar();
      },
      error: (err: IErrorHttp) => {
        this.registrando = false;
        this.mostrarMensaje(err?.message || 'No se pudo registrar la venta.', 'error');
      }
    });
  }

  mostrarMensaje(mensaje: string, tipo: 'success' | 'error' | 'oferta' | 'aviso' = 'success') {
    const configuracion = {
      success: { className: 'success-snackbar', duracion: 3000 },
      oferta:  { className: 'oferta-snackbar',  duracion: 3000 },
      error:   { className: 'error-snackbar',   duracion: 6000 },
      aviso:   { className: 'error-snackbar',   duracion: undefined },
    }[tipo];

    this.snackBar.open(mensaje, 'Cerrar', {
      duration: configuracion.duracion,
      horizontalPosition: 'end',
      verticalPosition: 'bottom',
      panelClass: [configuracion.className]
    });
  }

  limpiar() {
    this.sucursalSelecionada = null;
    this.clienteSeleccionado = this.consumidorFinal;
    this.ofertaAplicada = null;
    this.ofertaSeleccionada = null;
    this.productoSeleccionado = null;

    this.producto = {
      precioVenta: 0,
      cantidad: 0,
      subTotal: 0,
      descuento: 0
    };

    this.tipoComprobante = 'Boleta';

    this.productosAgregados = [];
    this.dataSource.data = [];
    this.totalSinDescuento = 0;
    this.totalConDescuento = 0;
    this.montoDescuento = 0;
    this.pagaCon = 0;
    this.cambio = 0;
  }
}
