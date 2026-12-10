import { describe, expect, it } from 'vitest';
import {
  buildGraphQLRequest,
  extractGraphQLErrors,
  isGraphQLRequest,
  isGraphQLUnauthenticated,
} from './graphql';

describe('graphql helpers', () => {
  it('builds a POST /graphql FetchArgs payload', () => {
    const req = buildGraphQLRequest(
      'GetWarehouses',
      'query GetWarehouses { warehouses { id } }',
      { limit: 10 },
    );

    expect(req).toEqual({
      url: '/graphql',
      method: 'POST',
      body: {
        operationName: 'GetWarehouses',
        query: 'query GetWarehouses { warehouses { id } }',
        variables: { limit: 10 },
      },
    });
    expect(isGraphQLRequest(req)).toBe(true);
    expect(isGraphQLRequest('/orders')).toBe(false);
  });

  it('detects GraphQL errors and UNAUTHENTICATED / 401 codes', () => {
    const errors = extractGraphQLErrors({
      data: null,
      errors: [
        {
          message: 'Authentication required',
          extensions: {
            code: 'UNAUTHENTICATED',
            originalError: { statusCode: 401 },
          },
        },
      ],
    });

    expect(errors).toHaveLength(1);
    expect(isGraphQLUnauthenticated(errors!)).toBe(true);
    expect(
      isGraphQLUnauthenticated([{ message: 'Validation error' }]),
    ).toBe(false);
    expect(extractGraphQLErrors({ data: { warehouses: [] } })).toBeNull();
  });
});
