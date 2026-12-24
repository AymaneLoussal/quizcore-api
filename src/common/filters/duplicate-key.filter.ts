import { type ArgumentsHost, Catch, ConflictException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { mongo } from 'mongoose';
import { isDuplicateKeyError } from './is-duplicate-key-error.js';

/** Traduit la violation d'un index unique MongoDB en réponse 409. */
@Catch(mongo.MongoServerError)
export class DuplicateKeyFilter extends BaseExceptionFilter {
  catch(exception: mongo.MongoServerError, host: ArgumentsHost): void {
    super.catch(
      isDuplicateKeyError(exception)
        ? new ConflictException('Cette ressource existe déjà')
        : exception,
      host,
    );
  }
}
