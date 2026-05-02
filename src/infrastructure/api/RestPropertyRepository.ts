/**
 * src/infrastructure/api/RestPropertyRepository.ts
 *
 * REST-backed property repository.  Used when USE_MOCK=false and a real
 * backend is deployed.  All admin mutations are server-authorised via the
 * Bearer token attached by HttpClient.
 */

import type { IPropertyRepository, CreatePropertyInput, PropertyFilters } from '@/src/domain/repositories/IPropertyRepository';
import type { Result } from '@/src/domain/result';
import { ok, fail, fromThrown } from '@/src/domain/result';
import type { GlobalProperty } from '@/constants/global/types';
import { HttpClient } from '@/src/infrastructure/api/HttpClient';

export class RestPropertyRepository implements IPropertyRepository {
  constructor(private readonly http: HttpClient) {}

  async create(input: CreatePropertyInput): Promise<Result<GlobalProperty>> {
    return this.http.post<GlobalProperty>('/properties', input);
  }

  async getById(id: string): Promise<Result<GlobalProperty>> {
    return this.http.get<GlobalProperty>(`/properties/${id}`);
  }

  async getAll(): Promise<Result<GlobalProperty[]>> {
    return this.http.get<GlobalProperty[]>('/admin/properties');
  }

  async getApproved(filters?: PropertyFilters): Promise<Result<GlobalProperty[]>> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== undefined) params.set(k, String(v));
      });
    }
    return this.http.get<GlobalProperty[]>(`/properties?${params}`);
  }

  async getByCountry(countryCode: string): Promise<Result<GlobalProperty[]>> {
    return this.http.get<GlobalProperty[]>(`/properties?countryCode=${countryCode}&status=active`);
  }

  async getPending(): Promise<Result<GlobalProperty[]>> {
    return this.http.get<GlobalProperty[]>('/admin/properties?status=pending');
  }

  async getWithCoords(): Promise<Result<(GlobalProperty & { latitude: number; longitude: number })[]>> {
    return this.http.get('/properties?hasCoords=true&status=active');
  }

  async approve(id: string): Promise<Result<void>> {
    return this.http.patch<void>(`/admin/properties/${id}/approve`, {});
  }

  async reject(id: string): Promise<Result<void>> {
    return this.http.patch<void>(`/admin/properties/${id}/reject`, {});
  }

  async toggleFeatured(id: string, featured: boolean): Promise<Result<void>> {
    return this.http.patch<void>(`/admin/properties/${id}/featured`, { featured });
  }

  async remove(id: string): Promise<Result<void>> {
    return this.http.delete<void>(`/admin/properties/${id}`);
  }

  async updateOwn(id: string, requesterId: string, patch: Partial<GlobalProperty>): Promise<Result<void>> {
    return this.http.patch<void>(`/properties/${id}`, { ...patch, requesterId });
  }

  async deleteOwn(id: string, requesterId: string): Promise<Result<void>> {
    return this.http.delete<void>(`/properties/${id}?requesterId=${requesterId}`);
  }
}
