export const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
export const PHONE_PATTERN = /^[+0-9][0-9\s-]{6,19}$/;

export const PASSWORD_HINT =
  'Use at least 8 characters, including an uppercase letter, a lowercase letter, and a number.';

export function validateRequired(value: string, message: string): string | undefined {
  return value.trim() ? undefined : message;
}

export function validateName(value: string, label = 'full name'): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length < 2) return `Enter your ${label}.`;
  if (trimmed.length > 100) return `${capitalize(label)} cannot exceed 100 characters.`;
  return undefined;
}

export function validateEmail(value: string): string | undefined {
  if (!value.trim()) return 'Enter an email address.';
  return EMAIL_PATTERN.test(value.trim()) ? undefined : 'Enter a valid email address.';
}

export function validatePhone(value: string, required = false): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return required ? 'Enter a valid phone number.' : undefined;
  return PHONE_PATTERN.test(trimmed) ? undefined : 'Enter a valid phone number.';
}

export function validateLength(
  value: string,
  min: number,
  max: number,
  emptyMessage: string,
  maxMessage?: string
): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length < min) return emptyMessage;
  if (trimmed.length > max) return maxMessage ?? `This field cannot exceed ${max} characters.`;
  return undefined;
}

export function validatePassword(value: string): string | undefined {
  if (!value) return 'Enter a password.';
  if (value.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(value)) return 'Password must include an uppercase letter.';
  if (!/[a-z]/.test(value)) return 'Password must include a lowercase letter.';
  if (!/\d/.test(value)) return 'Password must include a number.';
  return undefined;
}

export function validateConfirmPassword(password: string, confirmPassword: string): string | undefined {
  if (!confirmPassword) return 'Confirm the password.';
  return password === confirmPassword ? undefined : 'Passwords do not match.';
}

export function validateScore(value: string): string | undefined {
  if (!value.trim()) return 'Enter a score from 0 to 100.';
  const score = Number(value);
  if (!Number.isFinite(score) || score < 0 || score > 100) return 'Score must be a number from 0 to 100.';
  return undefined;
}

export function validateIntegerRange(value: string, min: number, max: number, label: string): string | undefined {
  if (!value.trim()) return `Enter ${label}.`;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    return `${capitalize(label)} must be a whole number from ${min} to ${max}.`;
  }
  return undefined;
}

export function validateTimeSlot(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return 'Enter the class time.';
  if (!/^([01]\d|2[0-3]):[0-5]\d(\s*-\s*([01]\d|2[0-3]):[0-5]\d)?$/.test(trimmed)) {
    return 'Use 24-hour time such as 18:00 or 18:00 - 20:00.';
  }
  return undefined;
}

export function validateImageFile(
  file: File,
  maxBytes: number,
  label: string
): string | undefined {
  if (!file.type.startsWith('image/')) return `${label} must be an image file.`;
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
    return `${label} must be a JPG, PNG, WEBP, or GIF image.`;
  }
  if (file.size > maxBytes) {
    const megabytes = Math.round(maxBytes / 1_000_000);
    return `${label} must be ${megabytes} MB or smaller.`;
  }
  return undefined;
}

export function compactErrors<T extends Record<string, string | undefined>>(errors: T): Partial<T> {
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => Boolean(message))) as Partial<T>;
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
