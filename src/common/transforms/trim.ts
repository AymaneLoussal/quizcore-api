import { Transform } from 'class-transformer';

/** Retire les espaces autour d'un texte, avant validation. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
