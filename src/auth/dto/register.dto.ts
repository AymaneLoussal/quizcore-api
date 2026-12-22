import { ApiProperty } from '@nestjs/swagger';
import {
  IsByteLength,
  IsEmail,
  IsEnum,
  IsString,
  Length,
} from 'class-validator';
import { NormalizeEmail } from '../../common/transforms/normalize-email.js';
import { Trim } from '../../common/transforms/trim.js';
import { UserRole } from '../../users/enums/user-role.enum.js';

export class RegisterDto {
  @ApiProperty({ example: 'Sara Alami', minLength: 2, maxLength: 100 })
  @Trim()
  @IsString()
  @Length(2, 100)
  name: string;

  @ApiProperty({ example: 'sara@example.com' })
  @NormalizeEmail()
  @IsEmail()
  email: string;

  /** 72 octets au maximum : bcrypt ignore ce qui dépasse. */
  @ApiProperty({ example: 'motdepasse123', minLength: 8, maxLength: 72 })
  @IsString()
  @IsByteLength(8, 72)
  password: string;

  @ApiProperty({ enum: UserRole, example: UserRole.TEACHER })
  @IsEnum(UserRole)
  role: UserRole;
}
