import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';

export const GRAPHQL_PATH = '/api';

export type GraphQLError = {
  message: string;
  extensions?: { code?: string };
  locations?: { line: number; column: number }[];
};

export type GraphQLResult<T> = {
  status: number;
  response: APIResponse;
  data?: T | null;
  errors?: GraphQLError[];
};

/**
 * Sends a GraphQL operation. Dynamic values always travel in `variables`,
 * never by concatenating them into the query string.
 */
export async function gql<T = any>(
  request: APIRequestContext,
  query: string,
  variables?: Record<string, unknown>,
): Promise<GraphQLResult<T>> {
  const response = await request.post(GRAPHQL_PATH, {
    data: { query, variables },
    headers: { 'content-type': 'application/json', accept: 'application/json' },
  });
  const body = await response.json();
  return { status: response.status(), response, data: body.data, errors: body.errors };
}

/** Success = HTTP 200, `data` present and no `errors` key. */
export function expectSuccess<T>(result: GraphQLResult<T>): T {
  expect(result.status, 'HTTP status').toBe(200);
  expect(result.errors, `unexpected GraphQL errors: ${JSON.stringify(result.errors)}`).toBeUndefined();
  expect(result.data, 'data').toBeTruthy();
  return result.data as T;
}

/** Failure = expected HTTP status, no `data`, and one error with the expected code/message. */
export function expectGraphQLError(
  result: GraphQLResult<unknown>,
  expected: { status: number; code: string; message: RegExp },
) {
  expect(result.status, 'HTTP status').toBe(expected.status);
  expect(result.data ?? null, 'data must be absent on request errors').toBeNull();
  expect(result.errors, 'errors').toHaveLength(1);
  expect(result.errors![0].extensions?.code).toBe(expected.code);
  expect(result.errors![0].message).toMatch(expected.message);
}
