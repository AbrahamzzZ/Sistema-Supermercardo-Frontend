import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, ActivatedRoute } from '@angular/router';
import { ILogin } from '../../../core/interfaces/Dto/login';
import { LoginService } from '../../../core/services/login.service';
import { MaterialModule } from '../../../shared/ui/material-module';
import { CLAVES_STORAGE } from '../../../core/constants/storage.const';
import { SesionService } from '../../../core/services/sesion.service';

@Component({
  selector: 'app-login',
  imports: [MaterialModule],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './login.component.scss'
})
export class LoginComponent implements OnInit {
  public hide = true;
  private readonly loginServicio = inject(LoginService);
  private readonly sesionServicio = inject(SesionService);
  public loginForm!: FormGroup;
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  ngOnInit() {
    this.loginForm = new FormGroup({
      correoElectronico: new FormControl('', [Validators.required, Validators.email]),
      clave: new FormControl('', [Validators.required])
    });

    const tieneSesion = this.sesionServicio.estaActiva();
    const yaShownMessage = sessionStorage.getItem(CLAVES_STORAGE.mensajeLogoutMostrado);

    this.route.queryParams.subscribe((params) => {
      if (params['motivo'] && !tieneSesion && !yaShownMessage) {
        if (params['motivo'] === 'inactividad') {
          this.mostrarMensaje('La sesión fue cerrada por inactividad', 'inactivity');
        } else if (params['motivo'] === 'sesion') {
          this.mostrarMensaje('La sesión fue cerrada exitosamente', 'logout');
        } else if (params['motivo'] === 'expirada') {
          this.mostrarMensaje('Su sesión expiró. Vuelva a iniciar sesión', 'inactivity');
        }

        sessionStorage.setItem(CLAVES_STORAGE.mensajeLogoutMostrado, 'true');
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: {},
          queryParamsHandling: 'merge'
        });
      }
    });
  }

  login() {
    if (this.loginForm.valid) {
      const credenciales: ILogin = {
        correo_Electronico: this.loginForm.get('correoElectronico')?.value,
        clave: this.loginForm.get('clave')?.value
      };
      this.loginServicio.login(credenciales).subscribe({
        next: (response) => {
          if (response?.isSuccess) {
            sessionStorage.removeItem(CLAVES_STORAGE.mensajeLogoutMostrado);
            this.loginServicio.iniciarMonitoreo();
            this.mostrarMensaje('Inicio de sesión exitoso', 'success');
            this.router.navigate(['/home']);
          }
        },
        error: (error) => {
          // 401 llega sin transformar (lo deja pasar el interceptor) y el backend explica el motivo:
          // credenciales inválidas, usuario inactivo o campos vacíos.
          // El resto ya viene como { status, message } desde el interceptor (sin conexión, 429, 500...).
          const mensaje =
            error?.status === 401
              ? error.error?.message || 'Correo o clave incorrecta.'
              : error?.message || 'Error inesperado al iniciar sesión.';
          this.mostrarMensaje(mensaje, 'error');
        }
      });
    }
  }

  mostrarMensaje(mensaje: string, tipo: 'success' | 'error' | 'logout' | 'inactivity' = 'success') {
    let className: string;
    let textoAccion: string;

    switch (tipo) {
      case 'success':
        className = 'success-snackbar';
        textoAccion = 'Bienvenido al Sistema';
        break;
      case 'logout':
        className = 'logout-snackbar';
        textoAccion = 'Sesión Cerrada';
        break;
      case 'inactivity':
        className = 'inactivity-snackbar';
        textoAccion = 'Sesión Cerrada';
        break;
      case 'error':
      default:
        className = 'error-snackbar';
        textoAccion = 'Error';
        break;
    }

    this.snackBar.open(mensaje, textoAccion, {
      duration: 3000,
      horizontalPosition: 'end',
      verticalPosition: 'bottom',
      panelClass: [className]
    });
  }
}
