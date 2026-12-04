import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonContent,
  IonDatetime,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTextarea,
  IonTitle,
  IonToolbar,
  LoadingController,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cameraOutline, refreshOutline, saveOutline } from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { CATEGORIAS_GASTO } from '../../models/gasto.model';
import { GastosService } from '../../services/gastos.service';

function noFechaFuturaValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = control.value;
    if (!val) {
      return null;
    }
    const fechaStr = String(val).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaStr)) {
      return { fechaInvalida: true };
    }
    const [year, month, day] = fechaStr.split('-').map(Number);
    const selected = new Date(year, month - 1, day);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return selected > today ? { fechaFutura: true } : null;
  };
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

@Component({
  selector: 'app-nuevo-gasto',
  standalone: true,
  templateUrl: './nuevo-gasto.page.html',
  styleUrls: ['./nuevo-gasto.page.scss'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonCard,
    IonCardContent,
    IonItem,
    IonLabel,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonDatetime,
    IonTextarea,
    IonNote,
    IonButton,
    IonIcon,
    IonText,
  ],
})
export class NuevoGastoPage implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly gastosService = inject(GastosService);
  private readonly router = inject(Router);
  private readonly loadingCtrl = inject(LoadingController);
  private readonly toastCtrl = inject(ToastController);

  readonly categorias = CATEGORIAS_GASTO;
  readonly maxDate = getTodayIsoDate();

  gastoForm!: FormGroup;
  fotoDataUrl: string | null = null;
  permisoDenegadoMensaje: string | null = null;
  guardando = false;

  private categoriaSub?: Subscription;

  constructor() {
    addIcons({ cameraOutline, refreshOutline, saveOutline });
  }

  ngOnInit(): void {
    this.gastoForm = this.fb.group({
      descripcion: [
        '',
        [Validators.required, Validators.minLength(3), Validators.maxLength(50)],
      ],
      monto: [
        null,
        [
          Validators.required,
          Validators.min(0.01),
          Validators.pattern(/^\d+(\.\d{1,2})?$/),
        ],
      ],
      categoria: ['', [Validators.required]],
      fecha: [this.maxDate, [Validators.required, noFechaFuturaValidator()]],
      nota: ['', [Validators.maxLength(150)]],
    });

    this.categoriaSub = this.gastoForm
      .get('categoria')
      ?.valueChanges.subscribe((categoria: string) => {
        const notaControl = this.gastoForm.get('nota');
        if (!notaControl) return;

        if (categoria === 'Otros') {
          notaControl.setValidators([
            Validators.required,
            Validators.maxLength(150),
          ]);
        } else {
          notaControl.setValidators([Validators.maxLength(150)]);
        }
        notaControl.updateValueAndValidity();
      });
  }

  ngOnDestroy(): void {
    this.categoriaSub?.unsubscribe();
  }

  get requiereFoto(): boolean {
    const montoVal = Number(this.gastoForm?.get('monto')?.value);
    return Number.isFinite(montoVal) && montoVal >= 100;
  }

  get puedeGuardar(): boolean {
    if (!this.gastoForm || this.gastoForm.invalid || this.guardando) {
      return false;
    }
    if (this.requiereFoto && !this.fotoDataUrl) {
      return false;
    }
    return true;
  }

  get notaObligatoria(): boolean {
    return this.gastoForm?.get('categoria')?.value === 'Otros';
  }

  async tomarFoto(): Promise<void> {
    this.permisoDenegadoMensaje = null;

    try {
      const permisos = await Camera.checkPermissions();
      if (permisos.camera === 'denied') {
        const solicitados = await Camera.requestPermissions({
          permissions: ['camera', 'photos'],
        });
        if (solicitados.camera === 'denied') {
          this.permisoDenegadoMensaje =
            'Permiso de cámara denegado. Habilítalo en los ajustes de tu dispositivo para adjuntar recibos.';
          await this.mostrarToast(this.permisoDenegadoMensaje, 'danger');
          return;
        }
      }

      const photo = await Camera.getPhoto({
        quality: 60,
        width: 1024,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt,
      });

      if (photo.dataUrl) {
        this.fotoDataUrl = photo.dataUrl;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('denied')) {
        this.permisoDenegadoMensaje =
          'No se otorgaron permisos para acceder a la cámara.';
        await this.mostrarToast(this.permisoDenegadoMensaje, 'danger');
      } else if (!msg.toLowerCase().includes('cancel')) {
        await this.mostrarToast('No se pudo capturar la fotografía.', 'danger');
      }
    }
  }

  async guardarGasto(): Promise<void> {
    this.gastoForm.markAllAsTouched();
    if (!this.puedeGuardar) {
      return;
    }

    this.guardando = true;
    const loading = await this.loadingCtrl.create({
      message: 'Guardando gasto...',
    });
    await loading.present();

    const { descripcion, monto, categoria, fecha, nota } = this.gastoForm.value;
    const formData = new FormData();
    formData.append('descripcion', String(descripcion).trim());
    formData.append('monto', String(monto));
    formData.append('categoria', String(categoria));
    formData.append('fecha', String(fecha).slice(0, 10));
    if (nota && String(nota).trim().length > 0) {
      formData.append('nota', String(nota).trim());
    }

    if (this.fotoDataUrl) {
      const blob = this.dataUrlToBlob(this.fotoDataUrl);
      formData.append('recibo', blob, `recibo-${Date.now()}.jpg`);
    }

    this.gastosService.crearGasto(formData).subscribe({
      next: async () => {
        this.guardando = false;
        await loading.dismiss();
        await this.mostrarToast('Gasto registrado exitosamente.', 'success');
        await this.router.navigate(['/gastos'], { replaceUrl: true });
      },
      error: async (err) => {
        this.guardando = false;
        await loading.dismiss();
        const mensaje = err?.error?.error || 'Error al guardar el gasto.';
        await this.mostrarToast(mensaje, 'danger');
      },
    });
  }

  private dataUrlToBlob(dataUrl: string): Blob {
    const [header, base64] = dataUrl.split(',');
    const mimeMatch = header.match(/data:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }

  private async mostrarToast(message: string, color: 'success' | 'danger'): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2800,
      position: 'bottom',
      color,
    });
    await toast.present();
  }
}
