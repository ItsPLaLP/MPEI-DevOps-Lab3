const API_URL = "/api/v1/events";

export async function getEvents(page, searchText) {
  const url = new URL(API_URL, window.location.origin);
  url.searchParams.set("page", page);
  url.searchParams.set("page_size", "25");
  url.searchParams.set("sort", "starts_at");
  url.searchParams.set("status", "published");
  url.searchParams.set("include", "venue");

  if (searchText.trim()) {
    url.searchParams.set("q", searchText.trim());
  }

  const response = await fetch(url);
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const code = result?.error?.code || `HTTP ${response.status}`;
    throw new Error(`Не удалось загрузить мероприятия (${code}).`);
  }

  return result;
}
