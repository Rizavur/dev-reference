import { describe, expect, it } from 'vitest';
import { decide, type CorsRequest, type CorsServer } from './cors';

const simpleGet: CorsRequest = { method: 'GET', contentType: 'text/plain', authorization: false, credentials: false };
const openServer: CorsServer = {
  allowOrigin: 'exact',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowHeaders: ['Content-Type', 'Authorization'],
  allowCredentials: true,
};

describe('CORS model', () => {
  it('sends a simple GET without a preflight', () => {
    expect(decide(simpleGet, openServer)).toMatchObject({ preflight: false, serverRan: true, readable: true });
  });

  it('runs a simple request on the server even when the page may not read the answer', () => {
    const result = decide(simpleGet, { ...openServer, allowOrigin: 'missing' });
    expect(result).toMatchObject({ preflight: false, serverRan: true, readable: false });
    expect(result.error).toMatch(/No 'Access-Control-Allow-Origin'/);
  });

  it('preflights JSON bodies and stops before the real request when not allowed', () => {
    const json: CorsRequest = { ...simpleGet, method: 'POST', contentType: 'application/json' };
    const result = decide(json, { ...openServer, allowHeaders: [] });
    expect(result).toMatchObject({ preflight: true, preflightOk: false, serverRan: false });
    expect(result.error).toMatch(/content-type/);
  });

  it('preflights PUT and checks the allowed methods', () => {
    const put: CorsRequest = { ...simpleGet, method: 'PUT' };
    expect(decide(put, { ...openServer, allowMethods: ['GET', 'POST'] }).error).toMatch(/Method PUT/);
    expect(decide(put, openServer)).toMatchObject({ preflightOk: true, readable: true });
  });

  it('refuses * when cookies are sent', () => {
    const withCookies: CorsRequest = { ...simpleGet, credentials: true };
    expect(decide(withCookies, { ...openServer, allowOrigin: '*' }).error).toMatch(/wildcard/);
  });

  it('needs Allow-Credentials when cookies are sent', () => {
    const withCookies: CorsRequest = { ...simpleGet, credentials: true };
    expect(decide(withCookies, { ...openServer, allowCredentials: false }).error).toMatch(/Credentials/);
  });
});
