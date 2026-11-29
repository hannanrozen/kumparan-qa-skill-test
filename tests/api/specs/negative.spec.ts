import { test, expect } from '@playwright/test';
import { expectGraphQLError, gql } from '../helpers/graphql';
import { GET_USER, LIST_TODOS } from '../helpers/operations';

/**
 * Status codes below are what GraphQLZero (Apollo Server) returns today:
 * parse/validation errors -> 400, variable coercion errors -> 200.
 * They are asserted exactly so a server behaviour change is noticed.
 */
test.describe('GraphQL negative cases @api @negative', () => {
  test('GQL-N01 unknown field fails validation', async ({ request }) => {
    expectGraphQLError(await gql(request, `query($id: ID!) { user(id: $id) { id unknownField } }`, { id: '1' }), {
      status: 400,
      code: 'GRAPHQL_VALIDATION_FAILED',
      message: /Cannot query field "unknownField" on type "User"/,
    });
  });

  test('GQL-N02 syntax error is reported as a parse failure', async ({ request }) => {
    expectGraphQLError(await gql(request, `query($id: ID!) { user(id: $id) { id `, { id: '1' }), {
      status: 400,
      code: 'GRAPHQL_PARSE_FAILED',
      message: /Syntax Error/,
    });
  });

  test('GQL-N03 missing required variable', async ({ request }) => {
    expectGraphQLError(await gql(request, GET_USER, {}), {
      status: 200,
      code: 'BAD_USER_INPUT',
      message: /Variable "\$id" of required type "ID!" was not provided/,
    });
  });

  test('GQL-N04 variable of the wrong type', async ({ request }) => {
    expectGraphQLError(await gql(request, GET_USER, { id: { nested: true } }), {
      status: 200,
      code: 'BAD_USER_INPUT',
      message: /ID cannot represent value/,
    });
  });

  test('GQL-N05 invalid enum value in variables', async ({ request }) => {
    expectGraphQLError(
      await gql(request, LIST_TODOS, { options: { operators: [{ kind: 'EQ', field: 'id', value: '1' }] } }),
      { status: 200, code: 'BAD_USER_INPUT', message: /Value "EQ" does not exist in "OperatorKindEnum" enum/ },
    );
  });

  test('GQL-N06 empty query is a bad request', async ({ request }) => {
    expectGraphQLError(await gql(request, ''), {
      status: 400,
      code: 'BAD_REQUEST',
      message: /non-empty `query`/,
    });
  });

  test('GQL-N07 non-existent id returns no data and no error', async ({ request }) => {
    test.info().annotations.push({
      type: 'observation',
      description: 'API returns an object with null fields instead of user: null (see docs/bug-report.md OBS-API-01)',
    });
    const result = await gql(request, GET_USER, { id: '99999' });
    expect(result.status).toBe(200);
    expect(result.errors).toBeUndefined();
    expect(result.data!.user?.id ?? null).toBeNull();
    expect(result.data!.user?.name ?? null).toBeNull();
  });

  test('GQL-N08 authorization is not applicable: endpoint is public', async ({ request }) => {
    test.info().annotations.push({
      type: 'scope',
      description: 'GraphQLZero has no authentication, so auth tests are out of scope per the brief',
    });
    const anonymous = await request.post('/api', {
      data: { query: GET_USER, variables: { id: '1' } },
      headers: { 'content-type': 'application/json' },
    });
    expect(anonymous.status()).toBe(200);
    expect((await anonymous.json()).data.user.id).toBe('1');
  });
});
