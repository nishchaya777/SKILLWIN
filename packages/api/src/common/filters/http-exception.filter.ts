import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { FastifyReply } from 'fastify';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    const error =
      typeof exceptionResponse === 'string'
        ? { message: exceptionResponse }
        : (exceptionResponse as Record<string, unknown>);

    if (status >= 500) {
      this.logger.error(exception.message, exception.stack);
    }

    response.status(status).send({
      success: false,
      error: error.message || 'Internal server error',
      code: error.code || `HTTP_${status}`,
      ...(error.details ? { details: error.details } : {}),
      statusCode: status,
      timestamp: new Date().toISOString(),
    });
  }
}
