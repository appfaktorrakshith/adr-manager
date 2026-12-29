import { HttpException, HttpStatus } from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter';

function makeMockContext(statusFn: jest.Mock, jsonFn: jest.Mock, url = '/test') {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ url, method: 'GET', headers: {} }),
      getResponse: () => ({
        status: statusFn,
        json: jsonFn,
      }),
    }),
  } as any;
}

describe('HttpExceptionFilter', () => {
  let filter: HttpExceptionFilter;
  let jsonFn: jest.Mock;
  let statusFn: jest.Mock;

  beforeEach(() => {
    filter = new HttpExceptionFilter();
    jsonFn = jest.fn();
    statusFn = jest.fn().mockReturnValue({ json: jsonFn });
  });

  it('formats a 401 HttpException into the error envelope', () => {
    const exception = new HttpException('Missing bearer token', HttpStatus.UNAUTHORIZED);
    const host = makeMockContext(statusFn, jsonFn);
    filter.catch(exception, host);
    expect(statusFn).toHaveBeenCalledWith(401);
    expect(jsonFn).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 401,
        message: 'Missing bearer token',
        path: '/test',
      }),
    );
  });

  it('formats a 404 HttpException correctly', () => {
    const exception = new HttpException('Not Found', HttpStatus.NOT_FOUND);
    const host = makeMockContext(statusFn, jsonFn);
    filter.catch(exception, host);
    expect(statusFn).toHaveBeenCalledWith(404);
    expect(jsonFn).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404 }));
  });

  it('joins array messages into a single string', () => {
    const exception = new HttpException(
      { message: ['field1 is required', 'field2 must be a string'], error: 'Bad Request' },
      HttpStatus.BAD_REQUEST,
    );
    const host = makeMockContext(statusFn, jsonFn);
    filter.catch(exception, host);
    const body = jsonFn.mock.calls[0][0] as Record<string, unknown>;
    expect((body['message'] as string).includes('field1 is required')).toBe(true);
  });
});
