import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { AccountService } from '../../core/account.service';
import { apiErrorMessages } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { ConfirmService } from '../../core/confirm.service';
import { LightStyle, ThemeService } from '../../core/theme.service';
import { ToastService } from '../../core/toast.service';
import { AvatarComponent } from '../../shared/avatar.component';
import { ThemeSwitchComponent } from '../../shared/theme-switch.component';
import { fieldsMatch, passwordStrength } from '../../shared/validators';

type Availability = 'idle' | 'checking' | 'free' | 'taken';
type Section = 'bio' | 'username' | 'email' | 'password' | 'delete';

@Component({
  selector: 'app-settings-page',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, AvatarComponent, ThemeSwitchComponent],
  templateUrl: './settings.page.html',
  styleUrl: './settings.page.scss',
})
export class SettingsPage {
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  private readonly account = inject(AccountService);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  readonly user = computed(() => this.auth.user()!);
  readonly lightStyles: { key: LightStyle; label: string; color: string }[] = [
    { key: 'sage', label: 'Brown denim', color: '#5a3a2c' },
    { key: 'blue', label: 'Blue linen', color: '#aebfdb' },
  ];

  // ---- forms ----
  readonly reveal = signal(false); // the "Show password" boxes (all password fields of this page)
  readonly usernameForm = new FormGroup({
    username: new FormControl(this.auth.user()?.username ?? '', { nonNullable: true, validators: [Validators.required, Validators.pattern(/^[A-Za-z0-9_]{3,30}$/)] }),
  });
  readonly bioForm = new FormGroup({
    bio: new FormControl(this.auth.user()?.bio ?? '', { nonNullable: true, validators: [Validators.maxLength(300)] }),
  });
  readonly emailForm = new FormGroup({
    email: new FormControl(this.auth.user()?.email ?? '', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    currentPassword: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  readonly passwordForm = new FormGroup(
    {
      currentPassword: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      newPassword: new FormControl('', { nonNullable: true, validators: [Validators.required, passwordStrength] }),
      confirmPassword: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    },
    { validators: fieldsMatch('newPassword', 'confirmPassword') },
  );
  readonly deleteForm = new FormGroup({
    currentPassword: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  readonly usernameState = signal<Availability>('idle');
  readonly emailState = signal<Availability>('idle');
  readonly busy = signal<Section | null>(null);
  readonly errors = signal<Partial<Record<Section, string[]>>>({});

  constructor() {
    // "Is this username / email already used?" asked live, 0.4 s after the reader stops typing
    this.watch(this.usernameForm.controls.username, 'username', () => this.user().username, this.usernameState, false);
    this.watch(this.emailForm.controls.email, 'email', () => this.user().email, this.emailState, true);
  }

  private watch(control: FormControl<string>, field: 'username' | 'email', current: () => string, state: ReturnType<typeof signal<Availability>>, lower: boolean): void {
    control.valueChanges.pipe(
      map((v) => (lower ? v.trim().toLowerCase() : v.trim())),
      tap(() => state.set('idle')),
      debounceTime(400),
      distinctUntilChanged(),
      switchMap((v) => {
        if (!v || control.invalid || v === current()) return of(null);
        state.set('checking');
        return this.account.availability({ [field]: v }).pipe(catchError(() => of(null)));
      }),
      takeUntilDestroyed(),
    ).subscribe((r) => state.set(r == null ? 'idle' : r[field] ? 'free' : 'taken'));
  }

  // ---- helpers for the template ----
  get un() { return this.usernameForm.controls.username; }
  get em() { return this.emailForm.controls; }
  get pw() { return this.passwordForm.controls; }
  get del() { return this.deleteForm.controls.currentPassword; }

  readonly usernameChanged = computed(() => { this.usernameState(); return this.un.value.trim() !== this.user().username; });
  canSaveUsername(): boolean { return this.un.valid && this.un.value.trim() !== this.user().username && this.usernameState() !== 'taken' && this.usernameState() !== 'checking' && !this.busy(); }
  canSaveEmail(): boolean { return this.emailForm.valid && this.em.email.value.trim().toLowerCase() !== this.user().email && this.emailState() !== 'taken' && this.emailState() !== 'checking' && !this.busy(); }

  get rules() {
    const v = this.pw.newPassword.value;
    return [
      { label: 'At least 8 characters', ok: v.length >= 8 },
      { label: 'One letter', ok: /[A-Za-z]/.test(v) },
      { label: 'One digit', ok: /\d/.test(v) },
    ];
  }

  private fail(section: Section, err: unknown): void { this.busy.set(null); this.errors.update((e) => ({ ...e, [section]: apiErrorMessages(err) })); }
  private start(section: Section): void { this.busy.set(section); this.errors.update((e) => ({ ...e, [section]: [] })); }

  // ---- actions ----
  get bio() { return this.bioForm.controls.bio; }
  canSaveBio(): boolean { return this.bio.valid && this.bio.value.trim() !== (this.user().bio ?? '') && !this.busy(); }
  saveBio(): void {
    if (!this.canSaveBio()) return;
    this.start('bio');
    this.account.changeBio(this.bio.value.trim()).subscribe({
      next: (u) => {
        this.auth.setUser(u);
        this.busy.set(null);
        this.bio.setValue(u.bio ?? '', { emitEvent: false });
        this.toasts.show(u.bio ? 'Bio saved.' : 'Bio removed.', 'success');
      },
      error: (err) => this.fail('bio', err),
    });
  }

  saveUsername(): void {
    if (!this.canSaveUsername()) return;
    this.start('username');
    this.account.changeUsername(this.un.value.trim()).subscribe({
      next: (r) => {
        this.auth.updateSession(r);
        this.busy.set(null);
        this.usernameState.set('idle');
        this.un.setValue(r.user.username, { emitEvent: false });
        this.toasts.show('Username updated.', 'success');
      },
      error: (err) => this.fail('username', err),
    });
  }

  saveEmail(): void {
    if (!this.canSaveEmail()) { this.emailForm.markAllAsTouched(); return; }
    this.start('email');
    this.account.changeEmail(this.em.email.value.trim(), this.em.currentPassword.value).subscribe({
      next: (user) => {
        this.auth.setUser(user);
        this.busy.set(null);
        this.emailState.set('idle');
        this.emailForm.reset({ email: user.email, currentPassword: '' }, { emitEvent: false });
        this.toasts.show('Email updated.', 'success');
      },
      error: (err) => this.fail('email', err),
    });
  }

  async changePassword(): Promise<void> {
    if (this.passwordForm.invalid) { this.passwordForm.markAllAsTouched(); return; }
    const ok = await this.confirm.ask({
      title: 'Change your password?',
      message: 'From now on you will log in with the new password.',
      confirmLabel: 'Yes, change it',
      cancelLabel: 'Not now',
    });
    if (!ok) return;
    this.start('password');
    const { currentPassword, newPassword, confirmPassword } = this.passwordForm.getRawValue();
    this.account.changePassword(currentPassword, newPassword, confirmPassword).subscribe({
      next: () => {
        this.busy.set(null);
        this.passwordForm.reset();
        this.toasts.show('Password changed.', 'success');
      },
      error: (err) => this.fail('password', err),
    });
  }

  async logout(): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Log out?',
      message: 'You will need to log in again to see your library.',
      confirmLabel: 'Log out',
      cancelLabel: 'Stay',
    });
    if (ok) this.auth.logout();
  }

  async deleteAccount(): Promise<void> {
    if (this.deleteForm.invalid) { this.deleteForm.markAllAsTouched(); return; }
    const ok = await this.confirm.ask({
      title: 'Delete your account?',
      message: 'This permanently erases your library, boards, collections and pictures. It cannot be undone.',
      confirmLabel: 'Delete forever',
      cancelLabel: 'Keep my account',
      danger: true,
    });
    if (!ok) return;
    this.start('delete');
    this.account.deleteAccount(this.del.value).subscribe({
      next: () => {
        this.auth.clearSession();
        this.router.navigate(['/']);
        this.toasts.show('Your account has been deleted. Take care!', 'info');
      },
      error: (err) => this.fail('delete', err),
    });
  }
}
