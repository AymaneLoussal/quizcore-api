import { ConflictException } from '@nestjs/common';
import mongoose, { type HydratedDocument } from 'mongoose';

/**
 * Enregistre un document dont le schéma active optimisticConcurrency.
 * Si une autre requête l'a modifié depuis sa lecture, Mongoose refuse d'écraser
 * ses changements et on répond 409.
 */
export async function saveOrConflict<T>(
  document: HydratedDocument<T>,
  message: string,
): Promise<void> {
  try {
    await document.save();
  } catch (error) {
    if (error instanceof mongoose.Error.VersionError)
      throw new ConflictException(message);
    throw error;
  }
}
