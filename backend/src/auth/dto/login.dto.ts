import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class LoginDto {
  @IsEmail()
  @MaxLength(320)
  email!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(15)
  @Matches(/^[\x21-\x7E]+$/, {
    message:
      'password must use only ASCII letters, numbers, or special characters',
  })
  password!: string;
}
