import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { MaterialModule } from '../../../../shared/ui/material-module';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
  selector: 'app-modal-log',
  imports: [MaterialModule],
  templateUrl: './modal-log.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './modal-log.component.scss'
})
export class ModalLogComponent {
  public data = inject<{ mensaje: string; id_Log: number | string }>(MAT_DIALOG_DATA);

  async copy() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(this.data, null, 2));
    } catch (error) {
      console.error('No se pudo copiar al portapapeles', error);
    }
  }

  download() {
    const contenido = JSON.stringify(this.data, null, 2);
    const blob = new Blob([contenido], { type: 'text/plain' });
    const url = globalThis.URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `log_${this.data.id_Log}.txt`;
    a.click();

    globalThis.URL.revokeObjectURL(url);
  }
}
