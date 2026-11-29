import { test, expect } from '@playwright/test';
import { expectGraphQLError, expectSuccess, gql } from '../helpers/graphql';
import { CREATE_POST, DELETE_POST, GET_POST_WITH_AUTHOR, UPDATE_POST } from '../helpers/operations';

/**
 * GraphQLZero mutations are simulated: the response echoes the change but nothing is persisted,
 * so no cleanup is needed. GQL-M04 documents that behaviour explicitly.
 */
test.describe('GraphQL mutations @api', () => {
  test('GQL-M01 createPost returns the new post with a generated id', async ({ request }) => {
    const input = { title: 'QA automation post', body: 'Created by Playwright' };
    const data = expectSuccess(await gql(request, CREATE_POST, { input }));
    expect(data.createPost).toEqual({ id: '101', ...input });
  });

  test('GQL-M02 updatePost changes only the provided field', async ({ request }) => {
    const data = expectSuccess(
      await gql(request, UPDATE_POST, { id: '1', input: { body: 'Updated body' } }),
    );
    expect(data.updatePost.id).toBe('1');
    expect(data.updatePost.body).toBe('Updated body');
    expect(data.updatePost.title).toBeTruthy();
  });

  test('GQL-M03 deletePost returns true', async ({ request }) => {
    const data = expectSuccess(await gql(request, DELETE_POST, { id: '1' }));
    expect(data.deletePost).toBe(true);
  });

  test('GQL-M04 mutations are not persisted (sandbox behaviour)', async ({ request }) => {
    const original = expectSuccess(await gql(request, GET_POST_WITH_AUTHOR, { id: '1' }));
    expectSuccess(await gql(request, UPDATE_POST, { id: '1', input: { title: 'temporary' } }));
    const after = expectSuccess(await gql(request, GET_POST_WITH_AUTHOR, { id: '1' }));
    expect(after.post.title).toBe(original.post.title);
  });

  test('GQL-M05 createPost without the required body is rejected', async ({ request }) => {
    expectGraphQLError(await gql(request, CREATE_POST, { input: { title: 'no body' } }), {
      status: 200,
      code: 'BAD_USER_INPUT',
      message: /Field "body" of required type "String!" was not provided/,
    });
  });
});
