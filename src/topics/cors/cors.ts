/**
 * A small model of the browser's CORS decision, for the simulator.
 * Simplified from the Fetch standard: enough to explain the common cases and errors.
 */

export type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';
export type ContentType = 'text/plain' | 'application/json';
export type AllowOrigin = 'missing' | '*' | 'exact';

export interface CorsRequest {
  method: Method;
  contentType: ContentType;
  authorization: boolean;
  /** fetch(…, { credentials: 'include' }): send cookies */
  credentials: boolean;
}

export interface CorsServer {
  allowOrigin: AllowOrigin;
  allowMethods: readonly Method[];
  allowHeaders: readonly string[];
  allowCredentials: boolean;
}

export interface CorsResult {
  preflight: boolean;
  /** Headers the browser asks permission for in the preflight. */
  requestedHeaders: string[];
  /** Did the preflight succeed? null when there was none. */
  preflightOk: boolean | null;
  /** Did the real request reach the server? */
  serverRan: boolean;
  /** Can the page's JavaScript read the response? */
  readable: boolean;
  /** The console error, close to the browser's wording. */
  error: string | null;
  fix: string | null;
}

const SAFE_METHODS: readonly Method[] = ['GET', 'POST'];

const hasBody = (method: Method) => method === 'POST' || method === 'PUT';

function requestedHeadersFor(request: CorsRequest): string[] {
  const headers: string[] = [];
  if (hasBody(request.method) && request.contentType === 'application/json') headers.push('Content-Type');
  if (request.authorization) headers.push('Authorization');
  return headers;
}

/** Checks shared by the preflight and the real response. */
function originProblem(request: CorsRequest, server: CorsServer): Pick<CorsResult, 'error' | 'fix'> | null {
  if (server.allowOrigin === 'missing') {
    return {
      error: "No 'Access-Control-Allow-Origin' header is present on the requested resource.",
      fix: 'Have the API send Access-Control-Allow-Origin: https://app.example.com',
    };
  }
  if (request.credentials && server.allowOrigin === '*') {
    return {
      error: "The 'Access-Control-Allow-Origin' header must not be the wildcard '*' when the request's credentials mode is 'include'.",
      fix: 'With cookies, the API must name the exact origin instead of *.',
    };
  }
  if (request.credentials && !server.allowCredentials) {
    return {
      error: "The 'Access-Control-Allow-Credentials' header is '' which must be 'true' when the request's credentials mode is 'include'.",
      fix: 'Have the API send Access-Control-Allow-Credentials: true',
    };
  }
  return null;
}

export function decide(request: CorsRequest, server: CorsServer): CorsResult {
  const requestedHeaders = requestedHeadersFor(request);
  const preflight = !SAFE_METHODS.includes(request.method) || requestedHeaders.length > 0;

  if (preflight) {
    const problem =
      originProblem(request, server) ??
      (!SAFE_METHODS.includes(request.method) && !server.allowMethods.includes(request.method)
        ? {
            error: `Method ${request.method} is not allowed by Access-Control-Allow-Methods in preflight response.`,
            fix: `Add ${request.method} to Access-Control-Allow-Methods.`,
          }
        : null) ??
      (() => {
        const missing = requestedHeaders.find((h) => !server.allowHeaders.includes(h));
        return missing
          ? {
              error: `Request header field ${missing.toLowerCase()} is not allowed by Access-Control-Allow-Headers in preflight response.`,
              fix: `Add ${missing} to Access-Control-Allow-Headers.`,
            }
          : null;
      })();

    if (problem) {
      return { preflight, requestedHeaders, preflightOk: false, serverRan: false, readable: false, ...problem };
    }
  }

  // The real request is sent. Whether the page may READ the answer is decided afterwards.
  const problem = originProblem(request, server);
  return {
    preflight,
    requestedHeaders,
    preflightOk: preflight ? true : null,
    serverRan: true,
    readable: problem === null,
    error: problem?.error ?? null,
    fix: problem?.fix ?? null,
  };
}
