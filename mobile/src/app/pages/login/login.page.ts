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
import { logInOutline, walletOutline } from 'ionicons/icons';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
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
export class LoginPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly loadingCtrl = inject(LoadingController);
  private readonly toastCtrl = inject(ToastController);

  correo = '';
  password = '';
  cargando = false;

  constructor() {
    addIcons({ logInOutline, walletOutline });
  }

  async onSubmit(form: NgForm): Promise<void> {
    if (form.invalid || this.cargando) {
      return;
    }

    this.cargando = true;
    const loading = await this.loadingCtrl.create({
      message: 'Iniciando sesión...',
    });
    await loading.present();

    this.authService.login(this.correo.trim(), this.password).subscribe({
      next: async () => {
        this.cargando = false;
        await loading.dismiss();
        await this.mostrarToast('¡Bienvenido a GastoSnap!', 'success');
        await this.router.navigate(['/gastos'], { replaceUrl: true });
      },
      error: async (err) => {
        this.cargando = false;
        await loading.dismiss();
        const mensaje =
          err?.error?.error || 'No se pudo iniciar sesión. Verifica tus credenciales.';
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
