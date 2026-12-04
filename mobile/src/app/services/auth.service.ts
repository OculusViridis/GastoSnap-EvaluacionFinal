import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { Observable, from, switchMap, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthResponse, Usuario } from '../models/gasto.model';

const TOKEN_KEY = 'gastosnap_token';
const USER_KEY = 'gastosnap_user';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = environment.apiUrl;

  registro(nombre: string, correo: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/auth/registro`, {
        nombre,
        correo,
        password,
      })
      .pipe(
        switchMap((res) => from(this.saveSession(res.token, res.usuario)).pipe(switchMap(() => [res])))
      );
  }

  login(correo: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/auth/login`, {
        correo,
        password,
      })
      .pipe(
        switchMap((res) => from(this.saveSession(res.token, res.usuario)).pipe(switchMap(() => [res])))
      );
  }

  async saveSession(token: string, usuario: Usuario): Promise<void> {
    await Preferences.set({ key: TOKEN_KEY, value: token });
    await Preferences.set({ key: USER_KEY, value: JSON.stringify(usuario) });
  }

  async getToken(): Promise<string | null> {
    const { value } = await Preferences.get({ key: TOKEN_KEY });
    return value;
  }

  async getUsuario(): Promise<Usuario | null> {
    const { value } = await Preferences.get({ key: USER_KEY });
    if (!value) {
      return null;
    }
    try {
      return JSON.parse(value) as Usuario;
    } catch {
      return null;
    }
  }

  async isAuthenticated(): Promise<boolean> {
    const token = await this.getToken();
    return Boolean(token && token.trim().length > 0);
  }

  async logout(): Promise<void> {
    await Preferences.remove({ key: TOKEN_KEY });
    await Preferences.remove({ key: USER_KEY });
    await this.router.navigate(['/login'], { replaceUrl: true });
  }
}
