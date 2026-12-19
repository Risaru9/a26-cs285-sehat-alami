export const authKey = 'sehat-chat-auth';
export const pendingKey = 'sehat-chat-question';

export async function apiRequest(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch((import.meta.env.VITE_API_BASE_URL || '/api') + path, {
      method,
      credentials:'include',
      headers: {
        'Content-Type': 'application/json',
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
    if(response.status===401&&!['/auth/login','/auth/register','/auth/me','/auth/logout'].includes(path)){
      clearAuth();window.location.href='/login?expired=1';
    }
    throw error;
  }
  return result.data;
}

export function getAuth() {
  try {
    const auth = JSON.parse(sessionStorage.getItem(authKey));
    if(auth?.accessToken){clearAuth();return null;}
    return auth?.user?.id && Date.parse(auth.expiresAt)>Date.now() ? auth : null;
  } catch {
    return null;
  }
}

export function storeAuth(auth){
  sessionStorage.setItem(authKey,JSON.stringify({user:auth.user,expiresAt:auth.expiresAt}));
}

export function clearAuth() {
  try{
    const auth=JSON.parse(sessionStorage.getItem(authKey));
    if(auth?.user?.id)sessionStorage.removeItem('sehat-preferences-'+auth.user.id);
  }catch{/* Empty or invalid local cache. */}
  sessionStorage.removeItem(authKey);
  sessionStorage.removeItem(pendingKey);
}

export async function logout() {
  try{await apiRequest('/auth/logout',{method:'POST'});}
  catch(error){if(error.status!==401){window.alert('Sesi belum dapat diakhiri. Coba kembali saat layanan tersedia.');return;}}
  clearAuth();window.location.href='/login';
}
