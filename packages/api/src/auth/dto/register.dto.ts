import { IsString, IsEmail, MinLength, MaxLength, Matches, IsDateString, IsOptional, Length } from 'class-validator';

export class RegisterDto {
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9_]+$/, { message: 'Username can only contain letters, numbers, and underscores' })
  username: string;

  @IsEmail()
  email: string;

  @IsString()
  @Matches(/^[6-9]\d{9}$/, { message: 'Invalid Indian phone number' })
  phone: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  password: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  displayName?: string;

  @IsDateString()
  dateOfBirth: string;

  @IsString()
  @MaxLength(50)
  state: string;

  @IsOptional()
  @IsString()
  @Length(6, 6)
  pincode?: string;
}
