import { test, expect } from '@playwright/test';
import { expectSuccess, gql } from '../helpers/graphql';
import {
  GET_POST_WITH_AUTHOR, GET_USER, LIST_POSTS, LIST_TODOS, LIST_USERS, USER_ALBUMS_WITH_PHOTOS,
} from '../helpers/operations';

test.describe('GraphQL queries @api', () => {
  test('GQL-01 user by id returns the full profile', async ({ request }) => {
    const data = expectSuccess(await gql(request, GET_USER, { id: '1' }));
    expect(data.user).toEqual({
      id: '1',
      name: 'Leanne Graham',
      username: 'Bret',
      email: 'Sincere@april.biz',
      address: { city: 'Gwenborough' },
      company: { name: 'Romaguera-Crona' },
    });
  });

  test('GQL-02 post by id resolves its nested author', async ({ request }) => {
    const data = expectSuccess(await gql(request, GET_POST_WITH_AUTHOR, { id: '1' }));
    expect(data.post).toMatchObject({ id: '1', user: { id: '1', name: 'Leanne Graham' } });
    expect(data.post.title).toEqual(expect.any(String));
    expect(data.post.body.length).toBeGreaterThan(0);
  });

  test('GQL-03 posts pagination returns the requested page size and links', async ({ request }) => {
    const data = expectSuccess(
      await gql(request, LIST_POSTS, { options: { paginate: { page: 2, limit: 5 } } }),
    );
    expect(data.posts.data.map((p: { id: string }) => p.id)).toEqual(['6', '7', '8', '9', '10']);
    expect(data.posts.meta.totalCount).toBe(100);
    expect(data.posts.links.next).toEqual({ page: 3, limit: 5 });
    expect(data.posts.links.last).toEqual({ page: 20, limit: 5 });
  });

  test('GQL-04 posts search filters by text', async ({ request }) => {
    const data = expectSuccess(
      await gql(request, LIST_POSTS, { options: { search: { q: 'qui est esse' } } }),
    );
    expect(data.posts.data).toEqual([{ id: '2', title: 'qui est esse' }]);
    expect(data.posts.meta.totalCount).toBe(1);
  });

  test('GQL-05 users can be sorted descending by name', async ({ request }) => {
    const data = expectSuccess(
      await gql(request, LIST_USERS, { options: { sort: { field: 'name', order: 'DESC' } } }),
    );
    const names = data.users.data.map((u: { name: string }) => u.name);
    expect(names).toHaveLength(10);
    expect(names).toEqual([...names].sort((a: string, b: string) => b.localeCompare(a)));
  });

  test('GQL-06 todos operator filter (GTE on id) returns only matching rows', async ({ request }) => {
    const data = expectSuccess(
      await gql(request, LIST_TODOS, {
        options: { operators: [{ kind: 'GTE', field: 'id', value: '195' }] },
      }),
    );
    const ids = data.todos.data.map((t: { id: string }) => Number(t.id));
    expect(ids).toEqual([195, 196, 197, 198, 199, 200]);
    expect(data.todos.meta.totalCount).toBe(6);
  });

  test('GQL-07 nested albums -> photos honour per-level pagination', async ({ request }) => {
    const data = expectSuccess(
      await gql(request, USER_ALBUMS_WITH_PHOTOS, {
        id: '1',
        albums: { paginate: { limit: 2 } },
        photos: { paginate: { limit: 3 } },
      }),
    );
    expect(data.user.albums.data).toHaveLength(2);
    expect(data.user.albums.meta.totalCount).toBe(10);
    for (const album of data.user.albums.data) {
      expect(album.photos.data).toHaveLength(3);
      for (const photo of album.photos.data) expect(photo.url).toMatch(/^https?:\/\//);
    }
  });

  test('GQL-08 special characters in variables are treated as plain data', async ({ request }) => {
    const hostile = '"} ) { __typename } #';
    const result = await gql(request, LIST_POSTS, { options: { search: { q: hostile } } });
    const data = expectSuccess(result);
    expect(data.posts.data).toEqual([]);
    expect(data.posts.meta.totalCount).toBe(0);
  });
});
