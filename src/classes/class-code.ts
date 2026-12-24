import { randomInt } from 'node:crypto';

/** Sans 0, O, 1, I ni L, faciles à confondre à la lecture. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

/** Génère un code de classe, par exemple « K7PWX3 ». */
export function generateClassCode(): string {
  return Array.from(
    { length: CODE_LENGTH },
    () => ALPHABET[randomInt(ALPHABET.length)],
  ).join('');
}
