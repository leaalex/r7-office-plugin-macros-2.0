export function useApi<T>(path: string) {
  const config = useRuntimeConfig()
  return useFetch<T>(path, {
    key: path,
    baseURL: import.meta.server ? config.apiInternal : "",
  })
}
