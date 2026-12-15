import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { SchemaPath, validate } from '@angular/forms/signals';
import { IPais } from '../../core/interfaces/pais';
import { Metodos } from './metodos';

export class Validaciones {
  static soloLetrasSignal(path: SchemaPath<string>): void {
    validate(path, ({ value }) => {
      const regex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
      return regex.test(value())
        ? null
        : { kind: 'soloLetras', message: 'Solo debe contener letras.' };
    });
  }

  static soloNumerosSignal(path: SchemaPath<string>, cantidad = 10, opcional = false): void {
    validate(path, ({ value }) => {
      if (opcional && !value().trim()) return null;
      const regex = new RegExp(String.raw`^\d{${cantidad}}$`);
      return regex.test(value())
        ? null
        : { kind: 'soloNumeros', message: `Debe contener exactamente ${cantidad} dígitos.` };
    });
  }

  static formatoClaveSignal(path: SchemaPath<string>): void {
    validate(path, ({ value }) => {
      const valor = value().trim();
      if (!valor) return null;
      const regex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d])[A-Za-z\d\W]{8,}$/;
      return regex.test(valor)
        ? null
        : {
            kind: 'formatoClave',
            message: 'La clave debe incluir letras, números y un carácter especial.'
          };
    });
  }

  static rolRequeridoSignal(path: SchemaPath<number>): void {
    validate(path, ({ value }) =>
      value() > 0 ? null : { kind: 'rolInvalido', message: 'Debe seleccionar un rol.' }
    );
  }

  static stockValido(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const valor = control.value;
      if (valor === null || valor === undefined || valor === '') return { stockValido: true };
      const numero = Number(valor);
      return Number.isInteger(numero) && numero >= 0 ? null : { stockValido: true };
    };
  }

  static formatoPrecio(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null =>
      /^(?:\d+|\d*\.\d{1,2})$/.test(String(control.value)) ? null : { formatoPrecio: true };
  }

  static productoRequeridoSignal(path: SchemaPath<number>): void {
    validate(path, ({ value }) =>
      value() > 0 ? null : { kind: 'productoInvalido', message: 'Debe seleccionar un producto.' }
    );
  }

  static fechaFinValidaSignal(
    fechaFinPath: SchemaPath<Date>,
    fechaInicioPath: SchemaPath<Date>
  ): void {
    validate(fechaFinPath, ({ value, valueOf }) => {
      const fechaFin = value();
      const fechaInicio = valueOf(fechaInicioPath);

      if (!fechaFin || !fechaInicio) return null;
      return fechaFin < fechaInicio
        ? {
            kind: 'fechaFinInvalida',
            message: 'La fecha fin debe ser posterior a la fecha inicio.'
          }
        : null;
    });
  }

  static paisDeListaSignal(path: SchemaPath<string>, paises: () => readonly IPais[]): void {
    validate(path, ({ value }) => {
      const valor = Metodos.normalizarTexto(value());
      const lista = paises();
      if (!valor || lista.length === 0) return null;
      return lista.some((pais) => Metodos.normalizarTexto(pais.nombre) === valor)
        ? null
        : { kind: 'paisInvalido', message: 'Seleccione un país de la lista.' };
    });
  }

  static categoriaRequeridaSignal(path: SchemaPath<number>): void {
    validate(path, ({ value }) =>
      value() > 0 ? null : { kind: 'categoriaInvalida', message: 'Debe seleccionar una categoría.' }
    );
  }

  static coordenadaValidaSignal(path: SchemaPath<string>, nombre: 'latitud' | 'longitud'): void {
    // Latitud entre -90 y 90; longitud entre -180 y 180 (igual que el validador del backend)
    const limite = nombre === 'latitud' ? 90 : 180;
    validate(path, ({ value }) => {
      const valor = value().trim();
      if (!valor) return null;
      const numero = Number.parseFloat(valor);
      return Number.isNaN(numero) || numero < -limite || numero > limite
        ? { kind: 'coordenadaInvalida', message: `Ingrese una ${nombre} válida.` }
        : null;
    });
  }
}
