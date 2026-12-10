import type { FetchArgs } from '@reduxjs/toolkit/query/react';

export interface GraphQLErrorItem {
  message: string;
  extensions?: {
    code?: string;
    originalError?: {
      statusCode?: number;
    };
  };
}

export interface GraphQLResponse<TData> {
  data?: TData | null;
  errors?: GraphQLErrorItem[];
}

export function buildGraphQLRequest(
  operationName: string,
  query: string,
  variables?: Record<string, unknown>,
): FetchArgs {
  return {
    url: '/graphql',
    method: 'POST',
    body: {
      operationName,
      query,
      ...(variables ? { variables } : {}),
    },
  };
}

export function isGraphQLRequest(args: string | FetchArgs): boolean {
  const url = typeof args === 'string' ? args : args.url;
  return url === '/graphql' || url.startsWith('/graphql?');
}

export function extractGraphQLErrors(data: unknown): GraphQLErrorItem[] | null {
  if (!data || typeof data !== 'object' || !('errors' in data)) {
    return null;
  }

  const errors = (data as { errors?: unknown }).errors;
  if (!Array.isArray(errors) || errors.length === 0) {
    return null;
  }

  return errors as GraphQLErrorItem[];
}

export function isGraphQLUnauthenticated(errors: GraphQLErrorItem[]): boolean {
  return errors.some(
    (err) =>
      err.extensions?.code === 'UNAUTHENTICATED' ||
      err.extensions?.originalError?.statusCode === 401,
  );
}
