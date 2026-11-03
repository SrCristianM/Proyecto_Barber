import { apiRequest } from "../../../../shared/api/apiClient";

const API_URL = "/api/specialties";

export async function getSpecialties(params = {}) {
  const query = new URLSearchParams();
  if (params.search) query.append("search", params.search);
  if (params.status && params.status !== "all") query.append("status", params.status);

  const qs = query.toString();
  return await apiRequest(`${API_URL}${qs ? `?${qs}` : ""}`);
}

export async function getSpecialtyById(id) {
  return await apiRequest(`${API_URL}/${id}`);
}

export async function createSpecialty(data) {
  return await apiRequest(API_URL, {
    method: "POST",
    body: JSON.stringify(data)
  });
}

export async function updateSpecialty(id, data) {
  return await apiRequest(`${API_URL}/${id}`, {
    method: "PUT",
    body: JSON.stringify(data)
  });
}

export async function toggleSpecialtyStatus(id) {
  return await apiRequest(`${API_URL}/${id}/toggle`, {
    method: "PATCH"
  });
}

export async function deleteSpecialty(id) {
  return await apiRequest(`${API_URL}/${id}`, {
    method: "DELETE"
  });
}
