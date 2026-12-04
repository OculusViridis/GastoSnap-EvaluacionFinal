import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  AlertController,
  IonButton,
  IonCard,
  IonCardContent,
  IonChip,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonList,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonText,
  IonThumbnail,
  IonTitle,
  IonToolbar,
  ToastController,
  ViewWillEnter,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  add,
  calendarOutline,
  logOutOutline,
  receiptOutline,
  trashOutline,
} from 'ionicons/icons';
import { CATEGORIAS_GASTO, Gasto, Usuario } from '../../models/gasto.model';
import { AuthService } from '../../services/auth.service';
import { GastosService } from '../../services/gastos.service';

@Component({
  selector: 'app-gastos',
  standalone: true,
  templateUrl: './gastos.page.html',
  styleUrls: ['./gastos.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButton,
    IonIcon,
    IonContent,
    IonCard,
    IonCardContent,
    IonItem,
    IonSelect,
    IonSelectOption,
    IonList,
    IonItemSliding,
    IonItemOptions,
    IonItemOption,
    IonChip,
    IonThumbnail,
    IonSpinner,
    IonText,
    IonFab,
    IonFabButton,
  ],
})
export class GastosPage implements OnInit, ViewWillEnter {
  private readonly authService = inject(AuthService);
  private readonly gastosService = inject(GastosService);
  private readonly alertCtrl = inject(AlertController);
  private readonly toastCtrl = inject(ToastController);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly categoriasFiltro = ['Todas', ...CATEGORIAS_GASTO];
  readonly carneDigitos = '7381';

  usuario: Usuario | null = null;
  gastos: Gasto[] = [];
  categoriaSeleccionada = 'Todas';
  cargando = false;

  constructor() {
    addIcons({
      add,
      logOutOutline,
      trashOutline,
      receiptOutline,
      calendarOutline,
    });
  }

  async ngOnInit(): Promise<void> {
    this.usuario = await this.authService.getUsuario();
  }

  ionViewWillEnter(): void {
    void this.cargarUsuario();
    this.cargarGastos();
  }

  private async cargarUsuario(): Promise<void> {
    this.usuario = await this.authService.getUsuario();
  }

  get gastosFiltrados(): Gasto[] {
    if (this.categoriaSeleccionada === 'Todas') {
      return this.gastos;
    }
    return this.gastos.filter((g) => g.categoria === this.categoriaSeleccionada);
  }

  get totalAcumulado(): number {
    return this.gastosFiltrados.reduce((acc, g) => acc + Number(g.monto || 0), 0);
  }

  cargarGastos(): void {
    this.cargando = true;
    this.gastosService.getGastos().subscribe({
      next: (data) => {
        this.gastos = data;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: async (err) => {
        this.cargando = false;
        this.cdr.detectChanges();
        const msg = err?.error?.error || 'Error al cargar los gastos.';
        await this.mostrarToast(msg, 'danger');
      },
    });
  }

  async confirmarEliminar(gasto: Gasto, slidingItem?: IonItemSliding): Promise<void> {
    if (slidingItem) {
      await slidingItem.close();
    }

    const alert = await this.alertCtrl.create({
      header: 'Eliminar gasto',
      message: `¿Seguro que deseas eliminar "${gasto.descripcion}" (Q${Number(gasto.monto).toFixed(2)})?`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.eliminarGasto(gasto.id);
          },
        },
      ],
    });

    await alert.present();
  }

  private eliminarGasto(id: number): void {
    this.gastosService.eliminarGasto(id).subscribe({
      next: async () => {
        this.gastos = this.gastos.filter((g) => g.id !== id);
        await this.mostrarToast('Gasto eliminado correctamente.', 'success');
      },
      error: async (err) => {
        const msg = err?.error?.error || 'No se pudo eliminar el gasto.';
        await this.mostrarToast(msg, 'danger');
      },
    });
  }

  async cerrarSesion(): Promise<void> {
    await this.authService.logout();
  }

  private async mostrarToast(message: string, color: 'success' | 'danger'): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2600,
      position: 'bottom',
      color,
    });
    await toast.present();
  }
}
