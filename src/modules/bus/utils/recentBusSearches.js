const storageKey = "recentBusSearches";
const maxRoutes = 5;

export function getRecentBusSearchesSnapshot() {
  try {
    return window.localStorage.getItem(storageKey) || "[]";
  } catch {
    return "[]";
  }
}

export function parseRecentBusSearches(snapshot) {
  try {
    const routes = JSON.parse(snapshot);
    return Array.isArray(routes)
      ? routes.filter((route) => typeof route?.from === "string" && route.from.trim() &&
          typeof route.to === "string" && route.to.trim()).slice(0, maxRoutes)
      : [];
  } catch {
    return [];
  }
}

export function subscribeToRecentBusSearches(onChange) {
  const update = (event) => {
    if (event.key === storageKey || event.key === null) onChange();
  };
  window.addEventListener("storage", update);
  window.addEventListener(storageKey, onChange);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(storageKey, onChange);
  };
}

export function saveRecentBusSearch({ from, to }) {
  const route = { from: from.trim(), to: to.trim() };
  const origin = route.from.toLowerCase();
  const destination = route.to.toLowerCase();
  if (!origin || !destination || origin === destination) return;

  const previous = parseRecentBusSearches(getRecentBusSearchesSnapshot());
  const recent = [
    route,
    ...previous.filter((item) => item.from.trim().toLowerCase() !== origin || item.to.trim().toLowerCase() !== destination),
  ].slice(0, maxRoutes);
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(recent));
    window.dispatchEvent(new Event(storageKey));
  } catch {
    // Searching still works when browser storage is unavailable.
  }
}
