import { api } from "@/services/axios";

export async function fetchBusPopularRoutes(onward, signal) {
  const { data: payload } = await api.get("/bus/popular-routes", {
    params: { onward, offset: 0, limit: 8 },
    signal,
  });

  const routes = payload?.data?.routes ?? payload?.data ?? payload?.routes ?? payload;
  if (payload?.success === false || !Array.isArray(routes)) {
    throw new Error("Invalid response from bus popular routes API.");
  }

  return [...routes].sort((first, second) => first.sortOrder - second.sortOrder);
}
 