import { Component, inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { ICliente, esConsumidorFinal } from '../../../../core/interfaces/cliente';
import { ClienteService } from '../../../../core/services/cliente.service';
import { MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import { form, FormField, submit } from '@angular/forms/signals';
import { MaterialModule } from '../../../../shared/ui/material-module';
import { ESPACIO_FIJO_ERRORES } from '../../../../shared/ui/form-field-options';
import { DataTableComponent } from '../../../../shared/utility/components/data-table/data-table.component';
import { TableColumn } from '../../../../shared/utility/components/data-table/table-column';
import {
  clienteDesdeFormulario,
  clienteFormVacio,
  esquemaCliente
} from '../../../../shared/utility/esquema-cliente';

@Component({
  selector: 'app-modal-cliente',
  imports: [MaterialModule, DataTableComponent, FormField],
  providers: [ESPACIO_FIJO_ERRORES],
  templateUrl: './modal-cliente.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './modal-cliente.component.scss'
})
export class ModalClienteComponent {
  private readonly clienteService = inject(ClienteService);
  private readonly dialogRef = inject(MatDialogRef<ModalClienteComponent>);
  private readonly snackBar = inject(MatSnackBar);

  dataSource = new MatTableDataSource<ICliente>([]);
  columnas: TableColumn[] = [
    { key: 'id_Cliente', label: 'ID', type: 'number' },
    { key: 'nombres', label: 'Nombres', type: 'text' },
    { key: 'apellidos', label: 'Apellidos', type: 'text' },
    { key: 'cedula', label: 'Cédula', type: 'text' },
    { key: 'accion', label: 'Acción', type: 'select' }
  ];
  filtro = '';
  consumidorFinal: ICliente | null = null;

  protected readonly modo = signal<'lista' | 'registro'>('lista');
  protected readonly guardando = signal(false);
  protected readonly clienteModel = signal(clienteFormVacio());
  protected readonly clienteForm = form(this.clienteModel, esquemaCliente);

  constructor() {
    this.obtenerClientes();
  }

  obtenerClientes() {
    this.clienteService.lista().subscribe({
      next: (resp: ICliente[] | { data: ICliente[] }) => {
        const clientes = (Array.isArray(resp) ? resp : resp.data) ?? [];
        // Consumidor final tiene su propio botón: no se muestra en la tabla
        this.consumidorFinal = clientes.find((c) => esConsumidorFinal(c)) ?? null;
        this.dataSource.data = clientes.filter(
          (data: ICliente & { estado?: boolean }) =>
            data.estado !== false && !esConsumidorFinal(data)
        );
        this.dataSource.filterPredicate = (data: ICliente, filter: string) => {
          const termino = filter.trim().toLowerCase();
          return (
            data.nombres.toLowerCase().includes(termino) ||
            data.apellidos.toLowerCase().includes(termino) ||
            data.cedula.toLowerCase().includes(termino)
          );
        };
      },
      error: (e) => console.error(e)
    });
  }

  aplicarFiltro(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.filtro = value;
    this.dataSource.filter = value.trim().toLowerCase();
  }

  limpiarFiltro(input: HTMLInputElement) {
    input.value = '';
    this.filtro = '';
    this.dataSource.filter = '';
  }

  get sinResultados(): boolean {
    return this.filtro.trim() !== '' && this.dataSource.filteredData.length === 0;
  }

  seleccionarCliente(cliente: ICliente) {
    this.dialogRef.close(cliente);
  }

  seleccionarConsumidorFinal() {
    if (this.consumidorFinal) {
      this.dialogRef.close(this.consumidorFinal);
    }
  }

  abrirRegistro() {
    const busqueda = this.filtro.trim();
    this.clienteModel.set({
      ...clienteFormVacio(),
      cedula: /^\d{1,10}$/.test(busqueda) ? busqueda : ''
    });
    this.modo.set('registro');
  }

  cancelarRegistro() {
    this.modo.set('lista');
  }

  async guardarCliente() {
    await submit(this.clienteForm, async (f) => {
      const cliente = clienteDesdeFormulario(f().value());
      this.guardando.set(true);

      this.clienteService.registrar(cliente).subscribe({
        next: (resp) => {
          if (!resp.isSuccess) {
            this.guardando.set(false);
            this.mostrarMensaje(resp.message || 'No se pudo registrar el cliente.', 'error');
            return;
          }

          this.mostrarMensaje('¡Cliente registrado y seleccionado!', 'success');
          if (resp.data?.id_Cliente) {
            this.dialogRef.close(resp.data);
          } else {
            // Si la API no devuelve el cliente creado, se busca por su cédula
            this.seleccionarPorCedula(cliente.cedula);
          }
        },
        error: (err) => {
          console.error(err);
          this.guardando.set(false);
          this.mostrarMensaje(err?.message || 'Error al registrar el cliente.', 'error');
        }
      });
    });
  }

  private seleccionarPorCedula(cedula: string) {
    this.clienteService.lista().subscribe({
      next: (resp: ICliente[] | { data: ICliente[] }) => {
        const clientes = (Array.isArray(resp) ? resp : resp.data) ?? [];
        const registrado = clientes.find((c) => c.cedula === cedula);
        this.guardando.set(false);
        if (registrado) {
          this.dialogRef.close(registrado);
        } else {
          this.modo.set('lista');
          this.obtenerClientes();
        }
      },
      error: () => {
        this.guardando.set(false);
        this.modo.set('lista');
      }
    });
  }

  cerrar() {
    this.dialogRef.close();
  }

  private mostrarMensaje(mensaje: string, tipo: 'success' | 'error') {
    this.snackBar.open(mensaje, 'Cerrar', {
      duration: tipo === 'success' ? 3000 : 6000,
      horizontalPosition: 'end',
      verticalPosition: 'bottom',
      panelClass: [tipo === 'success' ? 'success-snackbar' : 'error-snackbar']
    });
  }
}
