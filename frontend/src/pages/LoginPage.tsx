import { LoginForm } from '@/features/authentication/LoginForm';

export function LoginPage() {
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Welcome back</p>
      <h2 className="mt-3 font-display text-4xl">Login to Talento Academy</h2>
      <p className="mt-3 text-muted">Use your academy email and password to continue.</p>
      <div className="mt-8">
        <LoginForm />
      </div>
    </div>
  );
}
