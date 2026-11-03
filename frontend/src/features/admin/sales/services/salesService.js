import { apiRequest } from "../../../../shared/api/apiClient.js";

const API_URL = "/api/sales";

export async function getSales(filters = {}) {
  const query = new URLSearchParams();
  const c = filters.client || filters.cliente;
  if (c && c !== "all") query.append("client", c);
  const st = filters.status || filters.estado;
  if (st && st !== "all") query.append("status", st);
  if (filters.period && filters.period !== "all") query.append("period", filters.period);
  if (filters.year && filters.year !== "all") query.append("year", filters.year);
  if (filters.month && filters.month !== "all") query.append("month", filters.month);
  if (filters.date) query.append("date", filters.date);
  if (filters.startDate) query.append("startDate", filters.startDate);
  if (filters.endDate) query.append("endDate", filters.endDate);
  const qs = query.toString() ? `?${query.toString()}` : "";
  return await apiRequest(`${API_URL}${qs}`);
}

export async function getSaleById(id) {
  return await apiRequest(`${API_URL}/${id}`);
}

export async function createSale(data) {
  return await apiRequest(API_URL, {
    method: "POST",
    body: JSON.stringify(data)
  });
}

export async function cancelSale(id) {
  return await apiRequest(`${API_URL}/${id}/cancel`, {
    method: "PATCH"
  });
}

export async function deleteSale(id) {
  return await apiRequest(`${API_URL}/${id}`, {
    method: "DELETE"
  });
}
