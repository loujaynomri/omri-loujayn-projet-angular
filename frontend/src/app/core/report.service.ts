import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ReportTarget } from './models';

// A reader reports something that breaks the rules (a board, a picture, a comment, a collection).
@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);

  send(report: { targetType: ReportTarget; targetId: number; category: string; details: string }): Observable<{ id: number; status: string }> {
    return this.http.post<{ id: number; status: string }>('/api/reports', report);
  }
}
