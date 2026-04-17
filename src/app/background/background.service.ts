import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class BackgroundService {
  loadingComplete = new Subject<void>();

  notifyLoaded() {
    this.loadingComplete.next();
  }
}
