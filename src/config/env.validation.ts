import { plainToInstance, Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

export class EnvironmentVariables {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsString()
  @IsNotEmpty()
  MONGODB_URI: string;

  @IsString()
  @MinLength(32)
  JWT_SECRET: string;

  /** Durée de vie du jeton, en secondes. */
  @Type(() => Number)
  @IsInt()
  @Min(60)
  JWT_EXPIRES_IN: number = 3600;
}

/** Arrête l'application au démarrage si une variable manque ou est invalide. */
export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const env = plainToInstance(EnvironmentVariables, config);
  const errors = validateSync(env);
  if (errors.length > 0) {
    const details = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );
    throw new Error(`Configuration invalide (.env) : ${details.join(' ; ')}`);
  }
  return env;
}
