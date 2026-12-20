export type ClassValue = string | false | null | undefined;

/**
 * Lightweight shadcn/ui-compatible class name joiner.
 */
export function cn(...inputs: ClassValue[]): string {
  return inputs.filter(Boolean).join(' ');
}
