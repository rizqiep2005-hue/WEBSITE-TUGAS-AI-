import { apiRequest, clearToken, setToken } from './apiClient';
import type { User } from '../types';

interface AuthResponse {
  token: string;
  user: User;
}

export async function loginApi(email: string, password: string): Promise<User> {
  const data = await apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setToken(data.token);
  return data.user;
}

export async function registerApi(
  nama: string,
  email: string,
  password: string
): Promise<User> {
  const data = await apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ nama, email, password }),
  });
  setToken(data.token);
  return data.user;
}

export async function logoutApi(): Promise<void> {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } finally {
    clearToken();
  }
}

export async function fetchMeApi(): Promise<User> {
  const data = await apiRequest<{ user: User }>('/auth/me');
  return data.user;
}

export async function updateProfileApi(nama: string): Promise<User> {
  const data = await apiRequest<{ user: User }>('/auth/profile', {
    method: 'PUT',
    body: JSON.stringify({ nama }),
  });
  return data.user;
}

export async function changePasswordApi(
  oldPassword: string,
  newPassword: string
): Promise<void> {
  await apiRequest('/auth/password', {
    method: 'PUT',
    body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
  });
}
