/** GraphQLZero operations. Every input is a variable ($id, $options, $input). */

export const GET_USER = /* GraphQL */ `
  query GetUser($id: ID!) {
    user(id: $id) { id name username email address { city } company { name } }
  }
`;

export const GET_POST_WITH_AUTHOR = /* GraphQL */ `
  query GetPostWithAuthor($id: ID!) {
    post(id: $id) { id title body user { id name } }
  }
`;

export const LIST_POSTS = /* GraphQL */ `
  query ListPosts($options: PageQueryOptions) {
    posts(options: $options) {
      data { id title }
      meta { totalCount }
      links { first { page limit } next { page limit } last { page limit } }
    }
  }
`;

export const LIST_USERS = /* GraphQL */ `
  query ListUsers($options: PageQueryOptions) {
    users(options: $options) { data { id name } meta { totalCount } }
  }
`;

export const LIST_TODOS = /* GraphQL */ `
  query ListTodos($options: PageQueryOptions) {
    todos(options: $options) { data { id title completed } meta { totalCount } }
  }
`;

export const USER_ALBUMS_WITH_PHOTOS = /* GraphQL */ `
  query UserAlbums($id: ID!, $albums: PageQueryOptions, $photos: PageQueryOptions) {
    user(id: $id) {
      id
      albums(options: $albums) {
        data { id title photos(options: $photos) { data { id title url } } }
        meta { totalCount }
      }
    }
  }
`;

export const CREATE_POST = /* GraphQL */ `
  mutation CreatePost($input: CreatePostInput!) {
    createPost(input: $input) { id title body }
  }
`;

export const UPDATE_POST = /* GraphQL */ `
  mutation UpdatePost($id: ID!, $input: UpdatePostInput!) {
    updatePost(id: $id, input: $input) { id title body }
  }
`;

export const DELETE_POST = /* GraphQL */ `
  mutation DeletePost($id: ID!) {
    deletePost(id: $id)
  }
`;
