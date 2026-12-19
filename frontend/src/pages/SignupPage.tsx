import { SignupForm } from '@/features/authentication/SignupForm';

export function SignupPage() {
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Create account</p>
      <h2 className="mt-3 font-display text-4xl">Join Talento Academy</h2>
      <p className="mt-3 text-muted">Set up your student account, then continue into onboarding.</p>
      <div className="mt-8">
        <SignupForm />
      </div>
    </div>
  );
}
