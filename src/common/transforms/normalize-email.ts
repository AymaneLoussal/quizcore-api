import { Transform } from 'class-transformer';

/** Met l'e-mail en minuscules et retire les espaces autour, avant validation. */
export const NormalizeEmail = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
