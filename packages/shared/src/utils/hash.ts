import { createHash } from 'crypto';

export function hashDocument(value: string): string {
  return createHash('sha256').update(value.trim().toLowerCase()).digest('hex');
}
