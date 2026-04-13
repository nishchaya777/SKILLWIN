import { registerAs } from '@nestjs/config';

export default registerAs('s3', () => ({
  endpoint: process.env.S3_ENDPOINT || 'http://localhost:9000',
  accessKey: process.env.S3_ACCESS_KEY || 'skillwin',
  secretKey: process.env.S3_SECRET_KEY || 'skillwin_dev',
  bucket: process.env.S3_BUCKET || 'skillwin-uploads',
  region: process.env.S3_REGION || 'us-east-1',
}));
