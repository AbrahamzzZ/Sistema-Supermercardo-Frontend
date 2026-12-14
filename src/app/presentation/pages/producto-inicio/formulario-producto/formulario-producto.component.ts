import {
  Component,
  HostListener,
  inject,
  OnInit,
  ChangeDetectionStrategy,
  signal,
  computed
} from '@angular/core';
import { Validaciones } from '../../../../shared/utility/validaciones';
import { ActivatedRoute, Router } from '@angular/router';
import { IProducto } from '../../../../core/interfaces/producto';
import { Metodos } from '../../../../shared/utility/metodos';
import { ProductoService } from '../../../../core/services/producto.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CanComponentDeactive } from '../../../../core/guards/formulario-incompleto.guard';
import { CategoriaService } from '../../../../core/services/categoria.service';
import { ICategoria } from '../../../../core/interfaces/categoria';
import { PaisService } from '../../../../core/services/pais.service';
import { IPais } from '../../../../core/interfaces/pais';
import { MaterialModule } from '../../../../shared/ui/material-module';
import { ESPACIO_FIJO_ERRORES } from '../../../../shared/ui/form-field-options';
import { form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-formulario-producto',
  imports: [MaterialModule, FormField],
  providers: [ESPACIO_FIJO_ERRORES],
  templateUrl: './formulario-producto.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './formulario-producto.component.scss'
})
export class FormularioProductoComponent implements OnInit, CanComponentDeactive {
  private readonly idProducto = signal<number>(0);
  private readonly salidaAutorizada = signal(false);
  protected readonly guardando = signal(false);
  protected readonly esEdicion = computed(() => this.idProducto() > 0);

  private readonly route = inject(ActivatedRoute);
  private readonly productoServicio = inject(ProductoService);
  private readonly categoriaServicio = inject(CategoriaService);
  protected readonly categorias = signal<ICategoria[]>([]);
  private readonly paisServicio = inject(PaisService);
  protected readonly paises = signal<IPais[]>([]);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);

  protected readonly productoModel = signal({
    codigo: Metodos.generarCodigo(),
    nombre: '',
    descripcion: '',
    categoria: 0,
    paisOrigen: '',
    estado: false
  });

  private valoresIniciales = this.productoModel();

  protected readonly productoForm = form(this.productoModel, (schema) => {
    required(schema.nombre, { message: 'Ingrese un nombre.' });
    minLength(schema.nombre, 3, { message: 'El nombre del producto es demasiado corto.' });
    maxLength(schema.nombre, 30, { message: 'El nombre del producto es demasiado largo.' });
    minLength(schema.descripcion, 4, { message: 'Descripción demasiado corta.' });
    maxLength(schema.descripcion, 50, { message: 'Descripción demasiado larga.' });
    required(schema.categoria, { message: 'Debe seleccionar una categoría.' });
    required(schema.paisOrigen, { message: 'Seleccione un país.' });
    maxLength(schema.paisOrigen, 70, { message: 'El país es demasiado largo.' });
    Validaciones.soloLetrasSignal(schema.nombre);
    Validaciones.paisDeListaSignal(schema.paisOrigen, this.paises);
    Validaciones.categoriaRequeridaSignal(schema.categoria);
  });

  // Países que coinciden con lo escrito, sin importar mayúsculas ni tildes ("peru" encuentra "Perú")
  protected readonly paisesFiltrados = computed(() => {
    const texto = Metodos.normalizarTexto(this.productoModel().paisOrigen);
    const paises = this.paises();
    return texto
      ? paises.filter((pais) => Metodos.normalizarTexto(pais.nombre).includes(texto))
      : paises;
  });

  // País del listado que corresponde a lo escrito; se usa para mostrar su bandera en el campo
  protected readonly paisSeleccionado = computed(() =>
    this.buscarPais(this.productoModel().paisOrigen)
  );

  private buscarPais(nombre: string): IPais | undefined {
    const texto = Metodos.normalizarTexto(nombre);
    if (!texto) return undefined;
    return this.paises().find((pais) => Metodos.normalizarTexto(pais.nombre) === texto);
  }

  private tieneCambioSinGuardar(): boolean {
    const actual = this.productoModel();
    const inicial = this.valoresIniciales;
    return (
      actual.nombre !== inicial.nombre ||
      actual.descripcion !== inicial.descripcion ||
      actual.categoria !== inicial.categoria ||
      actual.paisOrigen !== inicial.paisOrigen ||
      actual.estado !== inicial.estado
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
      this.idProducto.set(id);
      this.cargarProducto();
    }

    this.categoriaServicio.lista().subscribe({
      next: (resp) => {
        this.categorias.set(resp.data);
      },
      error: (err) => {
        this.mostrarMensaje(err?.message || 'Error al cargar las categorías.', 'error');
        console.error('Error al obtener las categorías:', err);
      }
    });

    this.paisServicio.lista().subscribe({
      next: (resp) => {
        this.paises.set(resp.data ?? []);
      },
      error: (err) => {
        this.mostrarMensaje(err?.message || 'Error al cargar los países.', 'error');
        console.error('Error al obtener los países:', err);
      }
    });
  }

  private cargarProducto(): void {
    this.productoServicio.obtener(this.idProducto()).subscribe({
      next: (resp) => {
        if (resp.data) {
          this.productoModel.set({
            codigo: resp.data.codigo,
            nombre: resp.data.nombre_Producto,
            descripcion: resp.data.descripcion ?? '',
            categoria: resp.data.id_Categoria,
            paisOrigen: resp.data.pais_Origen,
            estado: resp.data.estado
          });
          this.valoresIniciales = this.productoModel();
        }
      },
      error: (err) => {
        this.mostrarMensaje(err?.message || 'Error al cargar la infomación del producto.', 'error');
        console.error(err);
      }
    });
  }

  async guardar() {
    await submit(this.productoForm, async (form) => {
      const valores = form().value();
      const producto: IProducto = {
        id_Producto: this.idProducto(),
        codigo: valores.codigo,
        nombre_Producto: valores.nombre.trim(),
        descripcion: valores.descripcion.trim(),
        id_Categoria: valores.categoria,
        // Se guarda el nombre como viene en el listado, aunque se haya escrito sin tildes
        pais_Origen: this.buscarPais(valores.paisOrigen)?.nombre ?? valores.paisOrigen.trim(),
        estado: valores.estado
      };

      const peticion = this.esEdicion()
        ? this.productoServicio.editar(producto)
        : this.productoServicio.registrar(producto);
      const accion = this.esEdicion() ? 'editado' : 'registrado';

      this.guardando.set(true);

      peticion.subscribe({
        next: (data) => {
          if (data.isSuccess) {
            this.salidaAutorizada.set(true);
            this.router
              .navigate(['/producto'], { skipLocationChange: true })
              .catch(() =>
                this.mostrarMensaje('No se pudo navegar a la lista de productos.', 'error')
              );
            this.mostrarMensaje(`¡Producto ${accion} exitosamente!`, 'success');
          }
        },
        error: (err) => {
          console.error(err);
          this.guardando.set(false);
          this.mostrarMensaje(
            err?.message ||
              (this.esEdicion() ? 'Error al editar el producto' : 'Error al registrar el producto'),
            'error'
          );
        },
        complete: () => this.guardando.set(false)
      });
    });
  }

  regresar() {
    this.router
      .navigate(['/producto'])
      .catch(() => this.mostrarMensaje('No se pudo navegar a la lista de productos.', 'error'));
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
