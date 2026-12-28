import { apiRequest } from './apiClient';
import type { Category, CategoryType } from '../types';

export async function getCategoriesApi(tipe?: CategoryType): Promise<Category[]> {
  const query = tipe ? `?tipe=${tipe}` : '';
  const data = await apiRequest<{ categories: Category[] }>(`/categories${query}`);
  return data.categories;
}

export async function createCategoryApi(payload: {
  nama_kategori: string;
  tipe: CategoryType;
  warna: string;
  ikon: string;
}): Promise<Category> {
  const data = await apiRequest<{ category: Category }>('/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.category;
}

export async function updateCategoryApi(
  categoryId: string,
  payload: {
    nama_kategori: string;
    tipe: CategoryType;
    warna: string;
    ikon: string;
  }
): Promise<Category> {
  const data = await apiRequest<{ category: Category }>(`/categories/${categoryId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data.category;
}

export async function deleteCategoryApi(categoryId: string): Promise<void> {
  await apiRequest(`/categories/${categoryId}`, { method: 'DELETE' });
}
