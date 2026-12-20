// @ts-check
import { rules } from '@core/services';

export const profileSchema = {
  fullName: [rules.required('Enter your name.'), rules.maxLength(100)],
  phone: [
    rules.pattern(/^\+?[0-9 ()-]{7,20}$/, 'Enter a phone number, for example +254 700 000 000.'),
  ],
};

export const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

/** @param {{type: string, size: number}} file @returns {string|null} error message */
export function validateAvatarFile(file) {
  if (!AVATAR_TYPES.includes(file.type)) return 'Choose a PNG, JPEG or WebP image.';
  if (file.size > AVATAR_MAX_BYTES) return 'Choose an image smaller than 2 MB.';
  return null;
}
