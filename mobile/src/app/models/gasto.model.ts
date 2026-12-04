export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
}

export interface AuthResponse {
  token: string;
  usuario: Usuario;
  message?: string;
}

export type CategoriaGasto =
  | 'Alimentación'
  | 'Transporte'
  | 'Servicios'
  | 'Entretenimiento'
  | 'Otros';

export const CATEGORIAS_GASTO: CategoriaGasto[] = [
  'Alimentación',
  'Transporte',
  'Servicios',
  'Entretenimiento',
  'Otros',
];

export interface Gasto {
  id: number;
  usuario_id: number;
  descripcion: string;
  monto: number;
  categoria: CategoriaGasto;
  fecha: string;
  nota?: string | null;
  recibo_url?: string | null;
  creado_en?: string;
}
