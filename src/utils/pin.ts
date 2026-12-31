export const PIN_STORAGE_KEY = 'gbh_badapatra_staff_pin_hash_v1';
export const DEFAULT_STAFF_PIN = '2083';

/**
 * Validate staff PIN format (4 to 6 ASCII digits).
 */
export function isValidPinFormat(pin: string): boolean {
  return /^\d{4,6}$/.test(pin.trim());
}

/**
 * Hash a staff PIN using SHA-256 with a static app salt.
 */
export async function hashPin(pin: string): Promise<string> {
  const normalized = `gbh-badapatra:${pin.trim()}`;
  const bytes = new TextEncoder().encode(normalized);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Verify a user-entered PIN against a stored SHA-256 hash.
 */
export async function verifyPin(
  inputPin: string,
  expectedHash: string
): Promise<boolean> {
  if (!isValidPinFormat(inputPin)) return false;
  const computed = await hashPin(inputPin);
  return computed === expectedHash;
}

/**
 * Load the stored PIN hash from localStorage or compute the default PIN hash.
 */
export async function getActivePinHash(): Promise<string> {
  try {
    const stored = window.localStorage.getItem(PIN_STORAGE_KEY);
    if (stored && /^[a-f0-9]{64}$/.test(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage errors
  }
  return hashPin(DEFAULT_STAFF_PIN);
}

/**
 * Persist a newly chosen staff PIN hash in localStorage.
 */
export async function saveNewPin(newPin: string): Promise<string> {
  if (!isValidPinFormat(newPin)) {
    throw new Error('PIN must be 4 to 6 digits.');
  }
  const hashed = await hashPin(newPin);
  try {
    window.localStorage.setItem(PIN_STORAGE_KEY, hashed);
  } catch {
    // Ignore storage errors
  }
  return hashed;
}
