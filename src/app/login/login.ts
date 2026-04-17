import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { TranslationService } from '../services/translation.service';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  @Output() switchToSignup = new EventEmitter<void>();

  loginForm: FormGroup;
  showPassword = false;
  message: string = '';
  isLoading = false;

  constructor(
    private fb: FormBuilder,
    public translate: TranslationService,
    private auth: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['maverickbussmann@gmail.com', [Validators.required, Validators.email]],
      password: ['Microsoft2014!', [Validators.required, Validators.minLength(6)]],
      remember: [false]
    });
  }

  switchLanguage(lang: string) {
    this.translate.setLanguage(lang);
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  goToSignUp(event: Event): void {
    event.preventDefault();
    this.switchToSignup.emit();
  }

  onSubmit(): void {

    if (this.loginForm.invalid) {
      this.message = 'Please enter valid credentials.';
      return;
    }

    this.isLoading = true;
    this.message = '';

    console.log('SENDING:', this.loginForm.value);

    this.auth.login(this.loginForm.value).subscribe({
      next: (res: any) => {

        console.log('RESPONSE:', res);

        if (res.success && res.token) {

          // save token
          localStorage.setItem('token', res.token);

          window.location.reload();

          // navigate to
          this.router.navigate(['/dashboard']);

        } else {
          this.message = res.error || 'Invalid credentials.';
        }
      },

      error: (err) => {
        console.error('ERROR:', err);
        this.message = err.error?.error || 'Server error.';
      },

      complete: () => {
        this.isLoading = false;
      }
    });
  }
}