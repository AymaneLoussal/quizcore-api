import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';
import { NormalizeEmail } from '../../common/transforms/normalize-email.js';

export class CreateInvitationDto {
  @ApiProperty({
    example: 'lina@example.com',
    description: 'E-mail d’un compte Apprenant existant',
  })
  @NormalizeEmail()
  @IsEmail()
  email: string;
}
