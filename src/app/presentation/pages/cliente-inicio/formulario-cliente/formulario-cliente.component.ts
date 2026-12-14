import {
  Component,
  HostListener,
  inject,
  OnInit,
  ChangeDetectionStrategy,
  signal,
  computed
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ClienteService } from '../../../../core/services/cliente.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable } from 'rxjs';
import { CanComponentDeactive } from '../../../../core/guards/formulario-incompleto.guard';
import { MaterialModule } from '../../../../shared/ui/material-module';
import { ESPACIO_FIJO_ERRORES } from '../../../../shared/ui/form-field-options';
import { form, FormField, submit } from '@angular/forms/signals';
import {
  clienteDesdeFormulario,
  clienteFormVacio,
  esquemaCliente
} from '../../../../shared/utility/esquema-cliente';

@Component({
  selector: 'app-formulario-cliente',
  imports: [MaterialModule, FormField],
  providers: [ESPACIO_FIJO_ERRORES],
  templateUrl: './formulario-cliente.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './formulario-cliente.component.scss'
})
export class FormularioClienteComponent implements OnInit, CanComponentDeactive {
  private readonly idCliente = signal<number>(0);
  private readonly salidaAutorizada = signal(false);
  protected readonly guardando = signal(false);
  protected readonly esEdicion = computed(() => this.idCliente() > 0);

  private readonly route = inject(ActivatedRoute);
  private readonly clienteServicio = inject(ClienteService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  protected readonly clienteModel = signal(clienteFormVacio());

  private valoresIniciales = this.clienteModel();

  // Mismas reglas que el registro rápido desde la venta (shared/utility/esquema-cliente.ts)
  protected readonly clienteForm = form(this.clienteModel, esquemaCliente);

  private tieneCambioSinGuardar(): boolean {
    const actual = this.clienteModel();
    const inicial = this.valoresIniciales;
    return (
      actual.nombres !== inicial.nombres ||
      actual.apellidos !== inicial.apellidos ||
      actual.cedula !== inicial.cedula ||
      actual.telefono !== inicial.telefono ||
      actual.correo_Electronico !== inicial.correo_Electronico ||
      actual.direccion !== inicial.direccion
    );
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeReload(e: BeforeUnloadEvent) {
    if (this.tieneCambioSinGuardar()) {
      e.preventDefault();
    }
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.params['id']);
    if (id > 0) {
      this.idCliente.set(id);
      this.cargarCliente();
    }
  }

  private cargarCliente(): void {
    this.clienteServicio.obtener(this.idCliente()).subscribe({
      next: (resp) => {
        if (resp.data) {
          this.clienteModel.set({
            codigo: resp.data.codigo,
            nombres: resp.data.nombres,
            apellidos: resp.data.apellidos,
            cedula: resp.data.cedula,
            telefono: resp.data.telefono ?? '',
            correo_Electronico: resp.data.correo_Electronico ?? '',
            direccion: resp.data.direccion ?? ''
          });
          this.valoresIniciales = this.clienteModel();
        }
      },
      error: (err) => {
        this.mostrarMensaje(err?.message || 'Error al cargar la infomación del cliente.', 'error');
        console.error(err);
      }
    });
  }

  async guardar() {
    await submit(this.clienteForm, async (form) => {
      const cliente = clienteDesdeFormulario(form().value(), this.idCliente());

      const peticion = this.esEdicion()
        ? this.clienteServicio.editar(cliente)
        : this.clienteServicio.registrar(cliente);
      const accion = this.esEdicion() ? 'editado' : 'registrado';

      this.guardando.set(true);

      peticion.subscribe({
        next: (data) => {
          if (data.isSuccess) {
            this.salidaAutorizada.set(true);
            this.router
              .navigate(['/cliente'], { skipLocationChange: true })
              .catch(() =>
                this.mostrarMensaje('No se pudo navegar a la lista de clientes.', 'error')
              );
            this.mostrarMensaje(`¡Cliente ${accion} exitosamente!`, 'success');
          }
        },
        error: (err) => {
          console.error(err);
          this.guardando.set(false);
          this.mostrarMensaje(
            err?.message ||
              (this.esEdicion() ? 'Error al editar el Cliente' : 'Error al registrar el Cliente'),
            'error'
          );
        },
        complete: () => this.guardando.set(false)
      });
    });
  }

  regresar() {
    this.router
      .navigate(['/cliente'])
      .catch(() => this.mostrarMensaje('No se pudo navegar a la lista de clientes.', 'error'));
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

  canDeactive(): boolean | Observable<boolean> {
    return this.salidaAutorizada() || !this.tieneCambioSinGuardar();
  }
}
