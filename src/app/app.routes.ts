import { Routes } from '@angular/router';
import { FormularioIncompleto } from './core/guards/formulario-incompleto.guard';
import { LoginLayoutComponent } from './presentation/components/layouts/login-layout/login-layout.component';
import { MainLayoutComponent } from './presentation/components/layouts/main-layout/main-layout.component';
import { autenticacionGuard } from './core/guards/autenticacion.guard';
import { rolGuard } from './core/guards/rol.guard';

export const routes: Routes = [
  {
    path: '',
    component: LoginLayoutComponent,
    children: [
      { path: '', redirectTo: 'login', pathMatch: 'full' },
      {
        path: 'login',
        loadComponent: () =>
          import('./presentation/pages/login/login.component').then((m) => m.LoginComponent),
        title: 'Iniciar Sesión'
      }
    ]
  },
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      {
        path: 'home',
        loadComponent: () =>
          import('./presentation/pages/inicio/inicio.component').then((m) => m.InicioComponent),
        canActivate: [autenticacionGuard],
        title: 'Inicio'
      },

      //Modulo Usuario
      {
        path: 'usuario',
        loadComponent: () =>
          import('./presentation/pages/usuario-inicio/usuario-inicio.component').then(
            (m) => m.UsuarioInicioComponent
          ),
        canMatch: [rolGuard],
        canActivate: [autenticacionGuard],
        title: 'Usuarios'
      },
      {
        path: 'usuario/registro',
        canMatch: [rolGuard],
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        loadComponent: () =>
          import('./presentation/pages/usuario-inicio/formulario-usuario/formulario-usuario.component').then(
            (m) => m.FormularioUsuarioComponent
          ),
        title: 'Registro de Usuarios'
      },
      {
        path: 'usuario/editar/:id',
        canMatch: [rolGuard],
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        loadComponent: () =>
          import('./presentation/pages/usuario-inicio/formulario-usuario/formulario-usuario.component').then(
            (m) => m.FormularioUsuarioComponent
          ),
        title: 'Editar Usuario'
      },

      //Modulo Cliente
      {
        path: 'cliente',
        loadComponent: () =>
          import('./presentation/pages/cliente-inicio/cliente-inicio.component').then(
            (m) => m.ClienteInicioComponent
          ),
        canMatch: [rolGuard],
        canActivate: [autenticacionGuard],
        title: 'Clientes'
      },
      {
        path: 'cliente/registro',
        canMatch: [rolGuard],
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        loadComponent: () =>
          import('./presentation/pages/cliente-inicio/formulario-cliente/formulario-cliente.component').then(
            (m) => m.FormularioClienteComponent
          ),
        title: 'Registro de Clientes'
      },
      {
        path: 'cliente/editar/:id',
        canMatch: [rolGuard],
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        loadComponent: () =>
          import('./presentation/pages/cliente-inicio/formulario-cliente/formulario-cliente.component').then(
            (m) => m.FormularioClienteComponent
          ),
        title: 'Editar Cliente'
      },

      //Modulo Transportista
      {
        path: 'transportista',
        loadComponent: () =>
          import('./presentation/pages/transportista-inicio/transportista-inicio.component').then(
            (m) => m.TransportistaInicioComponent
          ),
        canMatch: [rolGuard],
        canActivate: [autenticacionGuard],
        title: 'Transportistas'
      },
      {
        path: 'transportista/registro',
        canMatch: [rolGuard],
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        loadComponent: () =>
          import('./presentation/pages/transportista-inicio/formulario-transportista/formulario-transportista.component').then(
            (m) => m.FormularioTransportistaComponent
          ),
        title: 'Registro de Transportistas'
      },
      {
        path: 'transportista/editar/:id',
        canMatch: [rolGuard],
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        loadComponent: () =>
          import('./presentation/pages/transportista-inicio/formulario-transportista/formulario-transportista.component').then(
            (m) => m.FormularioTransportistaComponent
          ),
        title: 'Editar Transportista'
      },

      //Modulo Proveedor
      {
        path: 'proveedor',
        loadComponent: () =>
          import('./presentation/pages/proveedor-inicio/proveedor-inicio.component').then(
            (m) => m.ProveedorInicioComponent
          ),
        canMatch: [rolGuard],
        canActivate: [autenticacionGuard],
        title: 'Proveedor'
      },
      {
        path: 'proveedor/registro',
        canMatch: [rolGuard],
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        loadComponent: () =>
          import('./presentation/pages/proveedor-inicio/formulario-proveedor/formulario-proveedor.component').then(
            (m) => m.FormularioProveedorComponent
          ),
        title: 'Registro de Proveedores'
      },
      {
        path: 'proveedor/editar/:id',
        canMatch: [rolGuard],
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        loadComponent: () =>
          import('./presentation/pages/proveedor-inicio/formulario-proveedor/formulario-proveedor.component').then(
            (m) => m.FormularioProveedorComponent
          ),
        title: 'Editar Proveedor'
      },

      //Modulo Categoría
      {
        path: 'categoria',
        loadComponent: () =>
          import('./presentation/pages/categoria-inicio/categoria-inicio.component').then(
            (m) => m.CategoriaInicioComponent
          ),
        canActivate: [autenticacionGuard],
        title: 'Categoria'
      },
      {
        path: 'categoria/registro',
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        loadComponent: () =>
          import('./presentation/pages/categoria-inicio/formulario-categoria/formulario-categoria.component').then(
            (m) => m.FormularioCategoriaComponent
          ),
        title: 'Registro de Categorías'
      },
      {
        path: 'categoria/editar/:id',
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        loadComponent: () =>
          import('./presentation/pages/categoria-inicio/formulario-categoria/formulario-categoria.component').then(
            (m) => m.FormularioCategoriaComponent
          ),
        title: 'Editar Categoría'
      },

      //Modulo Producto
      {
        path: 'producto',
        loadComponent: () =>
          import('./presentation/pages/producto-inicio/producto-inicio.component').then(
            (m) => m.ProductoInicioComponent
          ),
        canActivate: [autenticacionGuard],
        title: 'Producto'
      },
      {
        path: 'producto/registro',
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        loadComponent: () =>
          import('./presentation/pages/producto-inicio/formulario-producto/formulario-producto.component').then(
            (m) => m.FormularioProductoComponent
          ),
        title: 'Registro de Productos'
      },
      {
        path: 'producto/editar/:id',
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        loadComponent: () =>
          import('./presentation/pages/producto-inicio/formulario-producto/formulario-producto.component').then(
            (m) => m.FormularioProductoComponent
          ),
        title: 'Editar Producto'
      },

      //Modulo Oferta
      {
        path: 'oferta',
        loadComponent: () =>
          import('./presentation/pages/oferta-inicio/oferta-inicio.component').then(
            (m) => m.OfertaInicioComponent
          ),
        canActivate: [autenticacionGuard],
        title: 'Oferta'
      },
      {
        path: 'oferta/registro',
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        loadComponent: () =>
          import('./presentation/pages/oferta-inicio/formulario-oferta/formulario-oferta.component').then(
            (m) => m.FormularioOfertaComponent
          ),
        title: 'Registro de Ofertas'
      },
      {
        path: 'oferta/editar/:id',
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        loadComponent: () =>
          import('./presentation/pages/oferta-inicio/formulario-oferta/formulario-oferta.component').then(
            (m) => m.FormularioOfertaComponent
          ),
        title: 'Editar Oferta'
      },

      //Modulo Compra
      {
        path: 'compra',
        loadComponent: () =>
          import('./presentation/pages/compra-inicio/compra-inicio.component').then(
            (m) => m.CompraInicioComponent
          ),
        canActivate: [autenticacionGuard],
        title: 'Registrar Compras'
      },
      {
        path: 'compra/detalle-compra',
        canActivate: [autenticacionGuard],
        loadComponent: () =>
          import('./presentation/pages/compra-inicio/detalle-compra/detalle-compra.component').then(
            (m) => m.DetalleCompraComponent
          ),
        title: 'Ver el detalle de la compra'
      },

      //Modulo Venta
      {
        path: 'venta',
        loadComponent: () =>
          import('./presentation/pages/venta-inicio/venta-inicio.component').then(
            (m) => m.VentaInicioComponent
          ),
        canActivate: [autenticacionGuard],
        title: 'Registrar Ventas'
      },
      {
        path: 'venta/detalle-venta',
        canActivate: [autenticacionGuard],
        loadComponent: () =>
          import('./presentation/pages/venta-inicio/detalle-venta/detalle-venta.component').then(
            (m) => m.DetalleVentaComponent
          ),
        title: 'Ver el detalle de la venta'
      },

      //Modulo Sucursal
      {
        path: 'sucursal',
        loadComponent: () =>
          import('./presentation/pages/sucursal-inicio/sucursal-inicio.component').then(
            (m) => m.SucursalInicioComponent
          ),
        canMatch: [rolGuard],
        canActivate: [autenticacionGuard],
        title: 'Sucursales nacionales'
      },
      {
        path: 'sucursal/registro',
        canMatch: [rolGuard],
        loadComponent: () =>
          import('./presentation/pages/sucursal-inicio/formulario-sucursal/formulario-sucursal.component').then(
            (m) => m.FormularioSucursalComponent
          ),
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        title: 'Registar Sucursal'
      },
      {
        path: 'sucursal/editar/:id',
        canMatch: [rolGuard],
        loadComponent: () =>
          import('./presentation/pages/sucursal-inicio/formulario-sucursal/formulario-sucursal.component').then(
            (m) => m.FormularioSucursalComponent
          ),
        canActivate: [autenticacionGuard],
        canDeactivate: [FormularioIncompleto],
        title: 'Editar Sucursal'
      },
      {
        path: 'sucursal/mapa',
        loadComponent: () =>
          import('./presentation/pages/sucursal-inicio/mapa-sucursal/mapa-sucursal.component').then(
            (m) => m.MapaSucursalComponent
          ),
        canActivate: [autenticacionGuard],
        title: 'Mapa de sucursales'
      },

      //Modulo Negocio
      { path: 'negocio/1', redirectTo: 'home', pathMatch: 'full' },
      { path: 'negocio/1/estadistica', redirectTo: 'home', pathMatch: 'full' },

      //Modulo Log
      {
        path: 'log',
        loadComponent: () =>
          import('./presentation/pages/log-inicio/log-inicio.component').then(
            (m) => m.LogInicioComponent
          ),
        canMatch: [rolGuard],
        canActivate: [autenticacionGuard],
        title: 'Log'
      }
    ]
  },
  {
    path: '**',
    loadComponent: () =>
      import('./presentation/pages/pagina-no-encontrada/pagina-no-encontrada.component').then(
        (m) => m.PaginaNoEncontradaComponent
      ),
    title: 'Página no encontrada'
  }
];
