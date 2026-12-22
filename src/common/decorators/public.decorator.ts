import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Ouvre une route sans JWT (inscription, connexion). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
