import { type ArgumentsHost, Catch, ConflictException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { mongo } from 'mongoose';

const DUPLICATE_KEY_CODE = 11000;

/** Traduit la violation d'un index unique MongoDB en réponse 409. */
@Catch(mongo.MongoServerError)
export class DuplicateKeyFilter extends BaseExceptionFilter {
  catch(exception: mongo.MongoServerError, host: ArgumentsHost): void {
    const isDuplicate = exception.code === DUPLICATE_KEY_CODE;
    super.catch(
      isDuplicate
        ? new ConflictException('Cette ressource existe déjà')
        : exception,
      host,
    );
  }
}
