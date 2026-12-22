import {
  AfterViewInit,
  Component,
  inject,
  OnInit,
  ViewChild,
  ChangeDetectionStrategy
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ModalProveedorComponent } from '../../components/modal/modal-proveedor/modal-proveedor.component';
import { IProveedor } from '../../../core/interfaces/proveedor';
import { MatDialog } from '@angular/material/dialog';
import { ITransportista } from '../../../core/interfaces/transportista';
import { ModalTransportistaComponent } from '../../components/modal/modal-transportista/modal-transportista.component';
import { IProducto } from '../../../core/interfaces/producto';
import { ModalProductoComponent } from '../../components/modal/modal-producto/modal-producto.component';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { IDetalleCompra } from '../../../core/interfaces/detalle-compra';
import { ICompra } from '../../../core/interfaces/compra';
import { CompraService } from '../../../core/services/compra.service';
import { ProductoStockService } from '../../../core/services/producto-stock.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { IErrorHttp } from '../../../core/interceptor/error.interceptor';
import { DialogoNumeroDocumentoComponent } from '../../components/dialog/dialogo-numero-documento/dialogo-numero-documento.component';
import { ISucursal } from '../../../core/interfaces/sucursal';
import { ModalSucursalComponent } from '../../components/modal/modal-sucursal/modal-sucursal.component';
import { MaterialModule } from '../../../shared/ui/material-module';
import { MatPaginator } from '@angular/material/paginator';

@Component({
  selector: 'app-compra-inicio',
  imports: [MaterialModule, FormsModule],
  templateUrl: './compra-inicio.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './compra-inicio.component.scss'
})
export class CompraInicioComponent implements OnInit, AfterViewInit {
  private readonly servicioCompra = inject(CompraService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly servicioProductoStock = inject(ProductoStockService);
  public hoy = new Date().toISOString().substring(0, 10);
  public tipoComprobante = 'Boleta';
  public proveedorSeleccionado: IProveedor | null = null;
  public transportistaSeleccionado: ITransportista | null = null;
  public productoSeleccionado: IProducto | null = null;
  public sucursalSelecionada: ISucursal | null = null;
  public producto = { precioVenta: 0, precioCompra: 0, cantidad: 0, subTotal: 0 };
  public productosAgregados: any[] = [];
  public dataSource = new MatTableDataSource<any>();
  public columnasTabla: string[] = [
    'ID',
    'nombre',
    'precioCompra',
    'precioVenta',
    'cantidad',
    'subtotal',
    'accion'
  ];
  public numeroDocumento = '';
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  ngOnInit(): void {
    this.obtenerNumeroDocumento();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
  }

  abrirModalSucursales() {
    const dialogoRef = this.dialog.open(ModalSucursalComponent, {
      width: '800px'
    });

    dialogoRef.afterClosed().subscribe((result: ISucursal) => {
      if (result) {
        this.sucursalSelecionada = result;
      }
    });
  }

  abrirModalProveedores() {
    const dialogRef = this.dialog.open(ModalProveedorComponent, {
      width: '800px'
    });

    dialogRef.afterClosed().subscribe((result: IProveedor) => {
      if (result) {
        this.proveedorSeleccionado = result;
      }
    });
  }

  abrirModalTransportistas() {
    const dialogRef = this.dialog.open(ModalTransportistaComponent, {
      width: '800px'
    });

    dialogRef.afterClosed().subscribe((result: ITransportista) => {
      if (result) {
        this.transportistaSeleccionado = result;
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
          this.productoSeleccionado = producto;
          this.producto.precioCompra = Number(producto.precio_Compra) || 0;
          this.producto.precioVenta = Number(producto.precio_Venta) || 0;
        },
        error: (err: IErrorHttp) => {
          this.productoSeleccionado = result;
          this.producto.precioCompra = 0;
          this.producto.precioVenta = 0;
          this.mostrarMensaje(
            `No se pudieron cargar los precios del producto. ${err.message}`,
            'error'
          );
        }
      });
    });
  }

  verDetalleCompra() {
    this.router.navigate(['compra/detalle-compra']);
  }

  obtenerNumeroDocumento() {
    this.servicioCompra.obtenerNuevoNumeroDocumento().subscribe({
      next: (resp: any) => {
        this.numeroDocumento = resp.data;
      }
    });
  }

  agregarProducto() {
    if (this.productoSeleccionado && this.producto.cantidad > 0) {
      if (this.producto.precioCompra >= 0 && this.producto.precioVenta >= 0) {
        if (!Number.isInteger(this.producto.cantidad)) {
          this.mostrarMensaje('La cantidad debe ser un número entero.', 'error');
          return;
        }

        const subtotalCalculado = this.redondearDinero(
          Number(this.producto.precioCompra) * Number(this.producto.cantidad)
        );
        const productoExistente = this.productosAgregados.find(
          (item) => item.id === this.productoSeleccionado?.id_Producto
        );

        if (productoExistente) {
          productoExistente.cantidad += Number(this.producto.cantidad);
          productoExistente.subtotal = this.redondearDinero(
            productoExistente.precioCompra * productoExistente.cantidad
          );
        } else {
          this.productosAgregados.push({
            id: this.productoSeleccionado.id_Producto,
            nombre: this.productoSeleccionado.nombre_Producto,
            precioCompra: Number(this.producto.precioCompra),
            precioVenta: Number(this.producto.precioVenta),
            cantidad: Number(this.producto.cantidad),
            subtotal: subtotalCalculado
          });
        }

        this.dataSource.data = [...this.productosAgregados];

        this.productoSeleccionado = null;
        this.producto = { precioVenta: 0, precioCompra: 0, cantidad: 0, subTotal: 0 };
      } else {
        this.mostrarMensaje('El precio debe ser un número válido.', 'error');
      }
    } else {
      this.mostrarMensaje('No se acepta cantidades negativas.', 'error');
    }
  }

  eliminarProducto(index: number) {
    this.productosAgregados.splice(index, 1);
    this.dataSource.data = [...this.productosAgregados];
  }

  calcularTotal() {
    return this.redondearDinero(
      this.productosAgregados.reduce((acc, producto) => acc + Number(producto.subtotal), 0)
    );
  }

  private redondearDinero(valor: number): number {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }

  registrarCompra() {
    if (!this.proveedorSeleccionado) {
      this.mostrarMensaje('Debe seleccionar un proveedor.', 'error');
      return;
    } else if (!this.transportistaSeleccionado) {
      this.mostrarMensaje('Debe seleccionar un transportista.', 'error');
      return;
    } else if (!this.sucursalSelecionada) {
      this.mostrarMensaje('Debe seleccionar una sucursal.', 'error');
      return;
    } else if (this.productosAgregados.length === 0) {
      this.mostrarMensaje('Debe agregar al menos un producto.', 'error');
      return;
    }

    const detalles: IDetalleCompra[] = this.productosAgregados.map((p) => ({
      id_Producto: p.id,
      precio_Compra: Number(p.precioCompra),
      precio_Venta: Number(p.precioVenta),
      cantidad: p.cantidad,
      subTotal: p.subtotal
    }));

    const compra: ICompra = {
      id: 0,
      numero_Documento: this.numeroDocumento,
      id_Sucursal: this.sucursalSelecionada.id_Sucursal,
      id_Proveedor: this.proveedorSeleccionado.id_Proveedor,
      id_Transportista: this.transportistaSeleccionado.id_Transportista,
      tipo_Documento: this.tipoComprobante,
      monto_Total: this.calcularTotal().toFixed(2),
      detalles: detalles
    };

    this.servicioCompra.registrar(compra).subscribe({
      next: (response) => {
        if (response.isSuccess) {
          this.mostrarMensaje('¡Compra registrada exitosamente!', 'success');
          this.dialog.open(DialogoNumeroDocumentoComponent, {
            width: '450px',
            data: { numeroDocumento: this.numeroDocumento }
          });
          this.limpiar();
          this.obtenerNumeroDocumento();
          this.router.navigate(['/compra']);
        } else {
          this.mostrarMensaje(response.message || 'Error al registrar la compra', 'error');
        }
      },
      error: (err: IErrorHttp) => {
        this.mostrarMensaje(err?.message || 'Error al registrar la compra', 'error');
      }
    });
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

  limpiar() {
    this.sucursalSelecionada = null;
    this.proveedorSeleccionado = null;
    this.transportistaSeleccionado = null;
    this.productoSeleccionado = null;

    this.producto = {
      precioVenta: 0,
      precioCompra: 0,
      cantidad: 0,
      subTotal: 0
    };

    this.tipoComprobante = 'Boleta';

    this.productosAgregados = [];
    this.dataSource.data = [];
  }
}
