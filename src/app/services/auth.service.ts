import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = 'http://localhost/Zenmaster/ZenmasterBackend/api'; // <- dein PHP Backend

  constructor(private http: HttpClient) { }

  register(userData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register.php`, userData, {
      headers: new HttpHeaders({ 'Content-Type': 'application/json' }),
    }).pipe(
      map(res => res),
      catchError(err => throwError(() => err))
    );
  }

  login(credentials: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/login.php`, credentials, {
      headers: new HttpHeaders({ 'Content-Type': 'application/json' }),
    }).pipe(
      map(res => res),
      catchError(err => throwError(() => err))
    );
  }

  getUser(): Observable<any> {
    return this.http.get(`${this.apiUrl}/get_user.php`);
  }
  getDashboard(projectId: number): Observable<any> {
    return this.http.get(
      `${this.apiUrl}/get_task.php?project_id=${projectId}`,
      {
        headers: {
          Authorization: 'Bearer ' + localStorage.getItem('token')
        }
      }
    );
  }
  createTask(task: any, projectId: number) {
    return this.http.post(
      `${this.apiUrl}/create_task.php`,
      {
        ...task,
        project_id: projectId
      },
      {
        headers: {
          Authorization: 'Bearer ' + localStorage.getItem('token')
        }
      }
    );
  }
  updateTask(id: number, task: any, projectId: number) {
    return this.http.put(
      `${this.apiUrl}/update_task.php?id=${id}&project_id=${projectId}`,
      task,
      {
        headers: {
          Authorization: 'Bearer ' + localStorage.getItem('token')
        }
      }
    );
  }

  getProjects(): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.apiUrl}/get_projects.php`,
      {
        headers: {
          Authorization: 'Bearer ' + localStorage.getItem('token')
        }
      }
    );
  }
}
