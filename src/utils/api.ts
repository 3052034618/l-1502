import type { ApiResponse } from '../../shared/types';

const API_BASE = '/api';

interface RequestOptions extends RequestInit {
  params?: Record<string, any>;
}

export async function request<T = any>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { params, ...rest } = options;
  let url = `${API_BASE}${path}`;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }

  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');
  let user: any = null;
  if (userStr) {
    try {
      user = JSON.parse(userStr);
    } catch (e) {
      // ignore
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(rest.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (user?.id) {
    headers['x-user-id'] = user.id;
    headers['x-user-name'] = encodeURIComponent(user.name || '');
    headers['x-user-role'] = user.role || 'employee';
    headers['x-user-no'] = user.employeeNo || '';
  }

  const response = await fetch(url, {
    ...rest,
    headers,
    credentials: 'include',
  });

  const data = await response.json().catch(() => ({ success: false, message: '响应解析失败' }));

  if (!response.ok || !data.success) {
    throw new Error(data.message || `请求失败 (${response.status})`);
  }

  return data as T;
}

export const api = {
  get: <T = any>(path: string, params?: Record<string, any>) =>
    request<ApiResponse<T>>(path, { method: 'GET', params }),
  post: <T = any>(path: string, body?: any) =>
    request<ApiResponse<T>>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  put: <T = any>(path: string, body?: any) =>
    request<ApiResponse<T>>(path, { method: 'PUT', body: body ? JSON.stringify(body) : undefined }),
  delete: <T = any>(path: string) =>
    request<ApiResponse<T>>(path, { method: 'DELETE' }),
  upload: <T = any>(path: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<ApiResponse<T>>(path, {
      method: 'POST',
      body: formData as any,
      headers: {},
    });
  },
};

export default api;
