export const authKey = 'sehat-chat-auth';
export const pendingKey = 'sehat-chat-question';

export async function apiRequest(path, { token, method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch((import.meta.env.VITE_API_BASE_URL || '/api') + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error('Layanan tidak dapat dihubungi. Coba lagi.');
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.message || 'Layanan belum tersedia.');
    error.status = response.status;
    throw error;
  }
  return result.data;
}

export function getAuth() {
  try {
    const auth = JSON.parse(sessionStorage.getItem(authKey));
    return auth?.accessToken && auth?.user?.id ? auth : null;
  } catch {
    return null;
  }
}

export function logout() {
  sessionStorage.removeItem(authKey);
  sessionStorage.removeItem(pendingKey);
  window.location.href = '/login';
}
