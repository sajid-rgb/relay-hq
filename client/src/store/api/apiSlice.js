import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { setCredentials, logout } from '../slices/authSlice';

const rawBaseUrl = import.meta.env.VITE_API_URL || 'https://relay-hq-gxks.onrender.com';
const BASE_URL = rawBaseUrl.replace(/\/+$/, '');

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: BASE_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = getState()?.auth?.token || localStorage.getItem('relay_token');
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    }
  }),
  tagTypes: ['User', 'Outlet', 'MenuItem', 'Inventory', 'Order', 'Report'],
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (credentials) => ({
        url: '/api/auth/login',
        method: 'POST',
        body: credentials
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.data?.token && data?.data?.user) {
            dispatch(setCredentials({
              token: data.data.token,
              user: data.data.user
            }));
          }
        } catch {
          // handled by caller
        }
      }
    }),

    registerUser: builder.mutation({
      query: (userData) => ({
        url: '/api/auth/register',
        method: 'POST',
        body: userData
      }),
      invalidatesTags: ['User']
    }),

    getMe: builder.query({
      query: () => '/api/auth/me',
      providesTags: ['User'],
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.data) {
            dispatch(setCredentials({ user: data.data }));
          }
        } catch (err) {
          if (err?.error?.status === 401) {
            dispatch(logout());
          }
        }
      }
    }),

    getUsers: builder.query({
      query: (params = {}) => {
        const cleanParams = Object.fromEntries(
          Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '')
        );
        const search = new URLSearchParams(cleanParams).toString();
        return `/api/users${search ? `?${search}` : ''}`;
      },
      providesTags: (result) =>
        result?.data
          ? [
              ...(Array.isArray(result.data) ? result.data.map(({ id }) => ({ type: 'User', id })) : []),
              { type: 'User', id: 'LIST' }
            ]
          : [{ type: 'User', id: 'LIST' }]
    }),

    getUserById: builder.query({
      query: (id) => `/api/users/${id}`,
      providesTags: (result, error, id) => [{ type: 'User', id }]
    }),

    getOutlets: builder.query({
      query: (params = {}) => {
        const cleanParams = Object.fromEntries(
          Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '')
        );
        const search = new URLSearchParams(cleanParams).toString();
        return `/api/outlets${search ? `?${search}` : ''}`;
      },
      providesTags: (result) =>
        result?.data
          ? [
              ...(Array.isArray(result.data) ? result.data.map(({ id }) => ({ type: 'Outlet', id })) : []),
              { type: 'Outlet', id: 'LIST' }
            ]
          : [{ type: 'Outlet', id: 'LIST' }]
    }),

    getOutletById: builder.query({
      query: (id) => `/api/outlets/${id}`,
      providesTags: (result, error, id) => [{ type: 'Outlet', id }]
    }),

    createOutlet: builder.mutation({
      query: (outletData) => ({
        url: '/api/outlets',
        method: 'POST',
        body: outletData
      }),
      invalidatesTags: [{ type: 'Outlet', id: 'LIST' }]
    }),

    updateOutlet: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: `/api/outlets/${id}`,
        method: 'PATCH',
        body: patch
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Outlet', id },
        { type: 'Outlet', id: 'LIST' }
      ]
    }),

    getMasterMenu: builder.query({
      query: (params = {}) => {
        const cleanParams = Object.fromEntries(
          Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '')
        );
        const search = new URLSearchParams(cleanParams).toString();
        return `/api/menu/master${search ? `?${search}` : ''}`;
      },
      providesTags: (result) =>
        result?.data
          ? [
              ...(Array.isArray(result.data) ? result.data.map(({ id }) => ({ type: 'MenuItem', id })) : []),
              { type: 'MenuItem', id: 'LIST' }
            ]
          : [{ type: 'MenuItem', id: 'LIST' }]
    }),

    createMasterMenuItem: builder.mutation({
      query: (itemData) => ({
        url: '/api/menu/master',
        method: 'POST',
        body: itemData
      }),
      invalidatesTags: [{ type: 'MenuItem', id: 'LIST' }]
    }),

    getOutletMenu: builder.query({
      query: (arg) => {
        if (typeof arg === 'object' && arg !== null) {
          const { outletId, ...params } = arg;
          const queryParams = new URLSearchParams();
          if (params.search && params.search.trim()) {
            queryParams.append('search', params.search.trim());
          }
          if (params.category && params.category !== 'ALL') {
            queryParams.append('category', params.category);
          }
          if (params.page !== undefined) {
            queryParams.append('page', params.page);
          }
          if (params.limit !== undefined) {
            queryParams.append('limit', params.limit);
          }
          if (params.availableOnly !== undefined) {
            queryParams.append('availableOnly', params.availableOnly);
          }
          const qs = queryParams.toString();
          return `/api/menu/outlets/${outletId}${qs ? `?${qs}` : ''}`;
        }
        return `/api/menu/outlets/${arg}`;
      },
      providesTags: (result, error, arg) => {
        const outletId = typeof arg === 'object' && arg !== null ? arg.outletId : arg;
        return [
          { type: 'MenuItem', id: `OUTLET_${outletId}` }
        ];
      }
    }),

    assignMenuItemToOutlet: builder.mutation({
      query: ({ outletId, ...data }) => ({
        url: `/api/menu/outlets/${outletId}/assign`,
        method: 'POST',
        body: data
      }),
      invalidatesTags: (result, error, { outletId }) => [
        { type: 'MenuItem', id: `OUTLET_${outletId}` },
        { type: 'MenuItem', id: 'LIST' }
      ]
    }),

    removeMenuItemFromOutlet: builder.mutation({
      query: ({ outletId, menuItemId }) => ({
        url: `/api/menu/outlets/${outletId}/assign/${menuItemId}`,
        method: 'DELETE'
      }),
      invalidatesTags: (result, error, { outletId }) => [
        { type: 'MenuItem', id: `OUTLET_${outletId}` },
        { type: 'MenuItem', id: 'LIST' }
      ]
    }),

    getOutletInventory: builder.query({
      query: (arg) => {
        if (typeof arg === 'object' && arg !== null) {
          const { outletId, ...params } = arg;
          const cleanParams = Object.fromEntries(
            Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '')
          );
          const search = new URLSearchParams(cleanParams).toString();
          return `/api/inventory/outlets/${outletId}${search ? `?${search}` : ''}`;
        }
        return `/api/inventory/outlets/${arg}`;
      },
      providesTags: (result, error, arg) => {
        const outletId = typeof arg === 'object' && arg !== null ? arg.outletId : arg;
        return [{ type: 'Inventory', id: outletId }];
      }
    }),

    updateStock: builder.mutation({
      query: ({ outletId, ...data }) => ({
        url: `/api/inventory/outlets/${outletId}`,
        method: 'POST',
        body: data
      }),
      invalidatesTags: (result, error, { outletId }) => [
        { type: 'Inventory', id: outletId }
      ]
    }),

    createOrder: builder.mutation({
      query: (orderData) => ({
        url: '/api/orders',
        method: 'POST',
        body: orderData
      }),
      invalidatesTags: ['Inventory', 'Order', 'Report']
    }),

    getOrderById: builder.query({
      query: (id) => `/api/orders/${id}`,
      providesTags: (result, error, id) => [{ type: 'Order', id }]
    }),

    getOrdersByOutlet: builder.query({
      query: ({ outletId, ...params }) => {
        const cleanParams = Object.fromEntries(
          Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== '')
        );
        const search = new URLSearchParams(cleanParams).toString();
        return `/api/orders/outlet/${outletId}${search ? `?${search}` : ''}`;
      },
      providesTags: ['Order']
    }),

    getHqSummaryReport: builder.query({
      query: (params = {}) => {
        const search = new URLSearchParams(params).toString();
        return `/api/reports/summary${search ? `?${search}` : ''}`;
      },
      providesTags: ['Report']
    }),

    getRevenueByOutlet: builder.query({
      query: (params = {}) => {
        const search = new URLSearchParams(params).toString();
        return `/api/reports/revenue${search ? `?${search}` : ''}`;
      },
      providesTags: ['Report']
    }),

    getTopItemsByOutlet: builder.query({
      query: ({ outletId, ...params }) => {
        const search = new URLSearchParams(params).toString();
        return `/api/reports/top-items/${outletId}${search ? `?${search}` : ''}`;
      },
      providesTags: ['Report']
    })
  })
});

export const {
  useLoginMutation,
  useRegisterUserMutation,
  useGetMeQuery,
  useGetUsersQuery,
  useGetUserByIdQuery,
  useGetOutletsQuery,
  useGetOutletByIdQuery,
  useCreateOutletMutation,
  useUpdateOutletMutation,
  useGetMasterMenuQuery,
  useCreateMasterMenuItemMutation,
  useGetOutletMenuQuery,
  useAssignMenuItemToOutletMutation,
  useRemoveMenuItemFromOutletMutation,
  useGetOutletInventoryQuery,
  useUpdateStockMutation,
  useCreateOrderMutation,
  useGetOrderByIdQuery,
  useLazyGetOrderByIdQuery,
  useGetOrdersByOutletQuery,
  useGetHqSummaryReportQuery,
  useGetRevenueByOutletQuery,
  useGetTopItemsByOutletQuery
} = apiSlice;
