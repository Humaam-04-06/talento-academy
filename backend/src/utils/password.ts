export const PASSWORD_REQUIREMENT_MESSAGE =
  'Password must be at least 8 characters and include an uppercase letter, a lowercase letter, and a number';

export function isStrongPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /\d/.test(password)
  );
}
