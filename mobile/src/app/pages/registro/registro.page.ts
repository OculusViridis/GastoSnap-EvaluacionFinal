import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonNote,
  IonText,
  IonTitle,
  IonToolbar,
  LoadingController,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { personAddOutline } from 'ionicons/icons';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-registro',
  standalone: true,
  templateUrl: './registro.page.html',
  styleUrls: ['./registro.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardContent,
    IonItem,
    IonInput,
    IonButton,
    IonText,
    IonNote,
    IonIcon,
  ],
})
export class RegistroPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly loadingCtrl = inject(LoadingController);
  private readonly toastCtrl = inject(ToastController);

  nombre = '';
  correo = '';
  password = '';
  confirmPassword = '';
  cargando = false;

  constructor() {
    addIcons({ personAddOutline });
  }

  get passwordsCoinciden(): boolean {
    return this.password === this.confirmPassword;
  }

  async onSubmit(form: NgForm): Promise<void> {
    if (form.invalid || !this.passwordsCoinciden || this.cargando) {
      return;
    }

    this.cargando = true;
    const loading = await this.loadingCtrl.create({
      message: 'Creando cuenta...',
    });
    await loading.present();

    this.authService
      .registro(this.nombre.trim(), this.correo.trim(), this.password)
      .subscribe({
        next: async () => {
          this.cargando = false;
          await loading.dismiss();
          await this.mostrarToast('Cuenta creada exitosamente.', 'success');
          await this.router.navigate(['/gastos'], { replaceUrl: true });
        },
        error: async (err) => {
          this.cargando = false;
          await loading.dismiss();
          const mensaje =
            err?.error?.error || 'No se pudo completar el registro.';
          await this.mostrarToast(mensaje, 'danger');
        },
      });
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
