export const LIVE_REFRESH_MS = 3000;

export const liveQueryOptions = {
  staleTime: 0,
  gcTime: 5 * 60_000,
  refetchInterval: LIVE_REFRESH_MS,
  refetchIntervalInBackground: true,
  refetchOnWindowFocus: true,
  refetchOnReconnect: true,
  refetchOnMount: 'always' as const,
};
