import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Gasto } from '../models/gasto.model';

@Injectable({
  providedIn: 'root',
})
export class GastosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/gastos`;

  getGastos(): Observable<Gasto[]> {
    return this.http.get<Gasto[]>(this.apiUrl);
  }

  crearGasto(formData: FormData): Observable<Gasto> {
    return this.http.post<Gasto>(this.apiUrl, formData);
  }

  eliminarGasto(id: number): Observable<{ message: string; id: number }> {
    return this.http.delete<{ message: string; id: number }>(`${this.apiUrl}/${id}`);
  }
}
