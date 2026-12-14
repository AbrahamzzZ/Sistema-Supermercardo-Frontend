import { email, maxLength, minLength, required, schema } from '@angular/forms/signals';
import { ICliente } from '../../core/interfaces/cliente';
import { Metodos } from './metodos';
import { Validaciones } from './validaciones';

// Modelo del formulario de cliente: todo como texto para enlazarlo a los inputs
export interface ClienteFormModel {
  codigo: string;
  nombres: string;
  apellidos: string;
  cedula: string;
  telefono: string;
  correo_Electronico: string;
  direccion: string;
}

export function clienteFormVacio(): ClienteFormModel {
  return {
    codigo: Metodos.generarCodigo(),
    nombres: '',
    apellidos: '',
    cedula: '',
    telefono: '',
    correo_Electronico: '',
    direccion: ''
  };
}

// Reglas compartidas por el módulo de clientes y el registro rápido desde la venta.
// Obligatorios: nombres, apellidos y cédula. Opcionales: teléfono, correo y dirección.
export const esquemaCliente = schema<ClienteFormModel>((s) => {
  required(s.nombres, { message: 'Ingrese un nombre.' });
  minLength(s.nombres, 3, { message: 'Nombres demasiado cortos.' });
  maxLength(s.nombres, 30, { message: 'Nombres demasiado largos.' });
  Validaciones.soloLetrasSignal(s.nombres);

  required(s.apellidos, { message: 'Ingrese sus apellidos.' });
  minLength(s.apellidos, 3, { message: 'Apellidos demasiado cortos.' });
  maxLength(s.apellidos, 30, { message: 'Apellidos demasiado largos.' });
  Validaciones.soloLetrasSignal(s.apellidos);

  required(s.cedula, { message: 'Ingrese su cédula.' });
  Validaciones.soloNumerosSignal(s.cedula, 10);

  Validaciones.soloNumerosSignal(s.telefono, 10, true);

  maxLength(s.correo_Electronico, 50, { message: 'El correo electrónico es demasiado largo.' });
  email(s.correo_Electronico, { message: 'Ingrese un correo válido.' });

  maxLength(s.direccion, 100, { message: 'La dirección no puede superar los 100 caracteres.' });
});

// Convierte el formulario al cliente que espera la API: sin espacios sobrantes y con los campos opcionales vacíos como null
export function clienteDesdeFormulario(valores: ClienteFormModel, idCliente = 0): ICliente {
  const opcional = (valor: string) => valor.trim() || null;
  return {
    id_Cliente: idCliente,
    codigo: valores.codigo,
    nombres: valores.nombres.trim(),
    apellidos: valores.apellidos.trim(),
    cedula: valores.cedula.trim(),
    telefono: opcional(valores.telefono),
    correo_Electronico: opcional(valores.correo_Electronico),
    direccion: opcional(valores.direccion)
  };
}
