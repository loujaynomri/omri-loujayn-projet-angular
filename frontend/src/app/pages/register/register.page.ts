import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { apiErrorMessages } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { LogoComponent } from '../../shared/logo.component';
import { fieldsMatch, passwordStrength } from '../../shared/validators';

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink, LogoComponent],
  templateUrl: './register.page.html',
  styleUrl: './auth-form.scss',
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly route = inject(ActivatedRoute);

  readonly form = new FormGroup(
    {
      username: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/^[A-Za-z0-9_]{3,30}$/)] }),
      email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
      password: new FormControl('', { nonNullable: true, validators: [Validators.required, passwordStrength] }),
      confirm: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    },
    { validators: fieldsMatch('password', 'confirm') },
  );

  readonly submitting = signal(false);
  readonly errors = signal<string[]>([]);

  get f() { return this.form.controls; }

  // Live checklist under the password field
  readonly showPassword = signal(false);

  get rules() {
    const v = this.f.password.value;
    return [
      { label: 'At least 8 characters', ok: v.length >= 8 },
      { label: 'One letter', ok: /[A-Za-z]/.test(v) },
      { label: 'One digit', ok: /\d/.test(v) },
    ];
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.submitting.set(true);
    this.errors.set([]);
    const { username, email, password } = this.form.getRawValue();
    this.auth.register(username, email, password).subscribe({
      next: () => {
        const url = this.route.snapshot.queryParamMap.get('returnUrl');
        this.router.navigateByUrl(url && url.startsWith('/') && !url.startsWith('//') ? url : '/');
      },
      error: (err) => { this.submitting.set(false); this.errors.set(apiErrorMessages(err)); },
    });
  }
}
