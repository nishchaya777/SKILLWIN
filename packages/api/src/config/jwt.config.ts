import { registerAs } from '@nestjs/config';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

export default registerAs('jwt', () => {
  const keysDir = join(__dirname, '..', '..', 'keys');
  const privatePath = join(keysDir, 'private.pem');
  const publicPath = join(keysDir, 'public.pem');

  // In dev, keys might not exist yet — fall back to HS256 secret
  const privateKey = existsSync(privatePath) ? readFileSync(privatePath, 'utf-8') : undefined;
  const publicKey = existsSync(publicPath) ? readFileSync(publicPath, 'utf-8') : undefined;

  return {
    privateKey,
    publicKey,
    algorithm: privateKey ? 'RS256' : 'HS256',
    secret: process.env.JWT_SECRET || 'dev-fallback-secret-change-in-production',
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '30d',
  };
});
