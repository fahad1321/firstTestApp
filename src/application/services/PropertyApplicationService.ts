/**
 * src/application/services/PropertyApplicationService.ts
 *
 * All property business logic.
 * Depends ONLY on IPropertyRepository — zero knowledge of storage details.
 */

import type { IPropertyRepository, CreatePropertyInput, PropertyFilters } from '@/src/domain/repositories/IPropertyRepository';
import type { Result } from '@/src/domain/result';
import { fail } from '@/src/domain/result';
import type { GlobalProperty } from '@/constants/global/types';

export interface ModerationItem {
  id:          string;
  title:       string;
  ownerId:     string;
  location:    string;
  price:       string;
  category:    GlobalProperty['category'];
  submittedAt: string;
  images:      string[];
  description: string;
}

export class PropertyApplicationService {
  constructor(private readonly properties: IPropertyRepository) {}

  async submitListing(input: CreatePropertyInput): Promise<Result<GlobalProperty>> {
    if (!input.title.trim())   return fail('VALIDATION', 'Title is required');
    if (!input.ownerId.trim()) return fail('VALIDATION', 'Owner ID is required');
    if (input.priceUSD <= 0)   return fail('VALIDATION', 'Price must be greater than zero');
    return this.properties.create(input);
  }

  async getApproved(filters?: PropertyFilters): Promise<Result<GlobalProperty[]>> {
    return this.properties.getApproved(filters);
  }

  async getByCountry(countryCode: string): Promise<Result<GlobalProperty[]>> {
    if (!countryCode) return fail('VALIDATION', 'Country code is required');
    return this.properties.getByCountry(countryCode);
  }

  async getById(id: string): Promise<Result<GlobalProperty>> {
    if (!id) return fail('VALIDATION', 'Property ID is required');
    return this.properties.getById(id);
  }

  async getAll(): Promise<Result<GlobalProperty[]>> {
    return this.properties.getAll();
  }

  async getModerationQueue(): Promise<Result<ModerationItem[]>> {
    const result = await this.properties.getPending();
    if (!result.ok) return result;
    const items: ModerationItem[] = result.value
      .map(p => ({
        id:          p.id,
        title:       p.title,
        ownerId:     p.ownerId,
        location:    `${p.location.city}, ${p.location.countryName}`,
        price:       p.price.displayPrice,
        category:    p.category,
        submittedAt: p.createdAt,
        images:      p.images,
        description: p.description ?? '',
      }))
      .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
    return { ok: true, value: items };
  }

  async getMapProperties(): Promise<Result<(GlobalProperty & { latitude: number; longitude: number })[]>> {
    return this.properties.getWithCoords();
  }

  async updateOwnListing(id: string, requesterId: string, patch: Partial<GlobalProperty>): Promise<Result<void>> {
    if (!id || !requesterId) return fail('VALIDATION', 'ID and requester ID are required');
    return this.properties.updateOwn(id, requesterId, patch);
  }

  async deleteOwnListing(id: string, requesterId: string): Promise<Result<void>> {
    if (!id || !requesterId) return fail('VALIDATION', 'ID and requester ID are required');
    return this.properties.deleteOwn(id, requesterId);
  }
}
