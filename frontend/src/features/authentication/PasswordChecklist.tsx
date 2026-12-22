import { getPasswordStrength } from '@/features/authentication/passwordStrength';

export function PasswordChecklist({ password }: { password: string }) {
  const strength = getPasswordStrength(password);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="text-muted">Password strength</span>
        <span className="text-warm">{password ? strength.label : 'Not set'}</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {[1, 2, 3, 4].map((step) => (
          <span key={step} className={`h-1.5 rounded-full ${strength.score >= step ? 'bg-lime' : 'bg-line'}`} />
        ))}
      </div>
      <ul className="mt-3 grid gap-1 text-xs text-muted">
        <li>{strength.checks.length ? '✓' : '•'} At least 8 characters</li>
        <li>{strength.checks.upper ? '✓' : '•'} One uppercase letter</li>
        <li>{strength.checks.lower ? '✓' : '•'} One lowercase letter</li>
        <li>{strength.checks.number ? '✓' : '•'} One number</li>
      </ul>
    </div>
  );
}
