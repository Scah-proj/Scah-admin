import { baseApi } from "./baseurl";

const unwrap = (response) => response?.data ?? response;

export const adminTryoutsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminTryouts: builder.query({
      query: ({ page = 1, limit = 20, active, sport } = {}) => ({
        url: "/api/tryout/admin",
        method: "GET",
        params: {
          page,
          limit,
          ...(active === "true" || active === "false" ? { active } : {}),
          ...(sport?.trim() ? { sport: sport.trim() } : {}),
        },
      }),
      transformResponse: unwrap,
      providesTags: ["AdminTryouts"],
    }),
    getAdminTryoutApplicants: builder.query({
      query: ({ id, page = 1, limit = 20, status } = {}) => ({
        url: `/api/tryout/admin/${encodeURIComponent(id)}/applicants`,
        method: "GET",
        params: { page, limit, ...(status ? { status } : {}) },
      }),
      transformResponse: unwrap,
      providesTags: (_result, _error, { id }) => [
        { type: "AdminTryouts", id },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetAdminTryoutsQuery,
  useGetAdminTryoutApplicantsQuery,
  useLazyGetAdminTryoutApplicantsQuery,
} = adminTryoutsApi;
