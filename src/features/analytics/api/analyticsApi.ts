import { baseApi } from '@/store/api';
import type { AnalyticsSummaryDto } from '../types/analytics.types';

export const analyticsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAnalyticsSummary: builder.query<AnalyticsSummaryDto, void>({
      query: () => '/analytics/summary',
      providesTags: [{ type: 'Analytics', id: 'SUMMARY' }],
    }),
  }),
});

export const { useGetAnalyticsSummaryQuery } = analyticsApi;
