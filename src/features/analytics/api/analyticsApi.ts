import { buildGraphQLRequest, type GraphQLResponse } from '@/lib/api/graphql';
import { baseApi } from '@/store/api';
import type { AnalyticsSummaryDto } from '../types/analytics.types';

const GET_ANALYTICS_SUMMARY_QUERY = `
  query GetAnalyticsSummary {
    analyticsSummary {
      ordersCount
      productsCount
      totals {
        usd
        uah
      }
      ordersByMonth {
        month
        ordersCount
        productsCount
        usd
        uah
      }
      productsByType {
        type
        count
        usd
        uah
      }
      condition {
        newCount
        usedCount
      }
      warranty {
        activeCount
        expiredCount
      }
    }
  }
`;

export const analyticsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAnalyticsSummary: builder.query<AnalyticsSummaryDto, void>({
      query: () =>
        buildGraphQLRequest('GetAnalyticsSummary', GET_ANALYTICS_SUMMARY_QUERY),
      transformResponse: (
        response: GraphQLResponse<{ analyticsSummary: AnalyticsSummaryDto }>,
      ) => {
        if (!response.data?.analyticsSummary) {
          throw new Error('Missing analyticsSummary in GraphQL response');
        }
        return response.data.analyticsSummary;
      },
      providesTags: [{ type: 'Analytics', id: 'SUMMARY' }],
    }),
  }),
});

export const { useGetAnalyticsSummaryQuery } = analyticsApi;
