// ─────────────────────────────────────────────────────────────────────────────
// PROPERTY SERVICE
// USE_MOCK = true                        → AsyncStorage (PropertyStore)
// USE_MOCK = true + USE_FIRESTORE = true → Firestore (cloud) + local cache
// USE_MOCK = false                       → REST API
// ─────────────────────────────────────────────────────────────────────────────

import { API_CONFIG, api, ok, err, type ApiResponse } from './api-client';
import { PropertyStore } from '@/constants/property-store';
import { DbProperties }  from '@/services/firestore/db-properties';
import { FIREBASE_READY } from '@/services/firebase';
import type { GlobalProperty } from '@/constants/global/types';

export interface AddPropertyInput {
  title:       string;
  price:       string;
  priceUSD:    number;
  currency:    string;
  address:     string;
  city:        string;
  countryCode: string;
  countryName: string;
  flag:        string;
  category:    GlobalProperty['category'];
  beds:        number;
  baths:       number;
  sqft:        number;
  description: string;
  ownerId:     string;
  ownerName:   string;
  images:      string[];
  image:       string;
}

export interface PropertyFilters {
  countryCode?: string;
  city?:        string;
  category?:    GlobalProperty['category'];
  minPriceUSD?: number;
  maxPriceUSD?: number;
  minBeds?:     number;
  isVerified?:  boolean;
  query?:       string;
  page?:        number;
  limit?:       number;
}

export interface PaginatedProperties {
  items:   GlobalProperty[];
  total:   number;
  page:    number;
  hasMore: boolean;
}

const _fs = () => API_CONFIG.USE_FIRESTORE && FIREBASE_READY;

export const propertyService = {

  // ── addProperty ────────────────────────────────────────────────────────────
  async addProperty(input: AddPropertyInput): Promise<ApiResponse<GlobalProperty>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        const prop = await PropertyStore.addProperty(input);
        if (_fs()) await DbProperties.save(prop);
        return ok(prop);
      }
      return await api.post<GlobalProperty>('/properties', input);
    } catch (e: any) {
      return err(e.message ?? 'Failed to submit property');
    }
  },

  // ── getAll (admin) ─────────────────────────────────────────────────────────
  async getAll(): Promise<ApiResponse<GlobalProperty[]>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        if (_fs()) {
          const props = await DbProperties.getAll();
          if (props.length > 0) return ok(props);
        }
        return ok(await PropertyStore.getAll());
      }
      return await api.get<GlobalProperty[]>('/admin/properties');
    } catch (e: any) {
      return err(e.message ?? 'Failed to load properties');
    }
  },

  // ── getApproved (public search) ────────────────────────────────────────────
  async getApproved(filters?: PropertyFilters): Promise<ApiResponse<GlobalProperty[]>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        let props = _fs()
          ? await DbProperties.getApproved()
          : await PropertyStore.getApproved();

        if (filters?.countryCode) props = props.filter(p => p.location.countryCode === filters.countryCode);
        if (filters?.city)        props = props.filter(p => p.location.city.toLowerCase().includes(filters.city!.toLowerCase()));
        if (filters?.category)    props = props.filter(p => p.category === filters.category);
        if (filters?.minBeds)     props = props.filter(p => p.beds >= filters.minBeds!);
        if (filters?.minPriceUSD) props = props.filter(p => p.price.priceUSD >= filters.minPriceUSD!);
        if (filters?.maxPriceUSD) props = props.filter(p => p.price.priceUSD <= filters.maxPriceUSD!);
        if (filters?.query) {
          const q = filters.query.toLowerCase();
          props = props.filter(p =>
            p.title.toLowerCase().includes(q) ||
            p.location.city.toLowerCase().includes(q) ||
            p.location.countryName.toLowerCase().includes(q)
          );
        }
        return ok(props);
      }
      const params = new URLSearchParams();
      if (filters) Object.entries(filters).forEach(([k, v]) => v !== undefined && params.set(k, String(v)));
      return await api.get<GlobalProperty[]>(`/properties?${params}`);
    } catch (e: any) {
      return err(e.message ?? 'Failed to load properties');
    }
  },

  // ── getByCountry (home screen) ─────────────────────────────────────────────
  async getByCountry(countryCode: string): Promise<ApiResponse<GlobalProperty[]>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        const props = _fs()
          ? await DbProperties.getByCountry(countryCode)
          : await PropertyStore.getByCountry(countryCode);
        return ok(props);
      }
      return await api.get<GlobalProperty[]>(`/properties?countryCode=${countryCode}&status=active`);
    } catch (e: any) {
      return err(e.message ?? 'Failed to load properties');
    }
  },

  // ── getById ────────────────────────────────────────────────────────────────
  async getById(id: string): Promise<ApiResponse<GlobalProperty>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        const prop = _fs()
          ? await DbProperties.getById(id)
          : await PropertyStore.getById(id);
        return prop ? ok(prop) : err('Property not found', 404);
      }
      return await api.get<GlobalProperty>(`/properties/${id}`);
    } catch (e: any) {
      return err(e.message ?? 'Failed to load property');
    }
  },

  // ── getPending (admin) ─────────────────────────────────────────────────────
  async getPending(): Promise<ApiResponse<GlobalProperty[]>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        const props = _fs()
          ? await DbProperties.getPending()
          : await PropertyStore.getPending();
        return ok(props);
      }
      return await api.get<GlobalProperty[]>('/admin/properties?status=pending');
    } catch (e: any) {
      return err(e.message ?? 'Failed to load pending properties');
    }
  },

  // ── approveProperty (admin) ────────────────────────────────────────────────
  async approveProperty(id: string): Promise<ApiResponse<void>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        await PropertyStore.approveProperty(id);
        if (_fs()) await DbProperties.approve(id);
        return ok(undefined);
      }
      return await api.patch<void>(`/admin/properties/${id}/approve`, {});
    } catch (e: any) {
      return err(e.message ?? 'Failed to approve property');
    }
  },

  // ── rejectProperty (admin) ─────────────────────────────────────────────────
  async rejectProperty(id: string): Promise<ApiResponse<void>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        await PropertyStore.rejectProperty(id);
        if (_fs()) await DbProperties.reject(id);
        return ok(undefined);
      }
      return await api.patch<void>(`/admin/properties/${id}/reject`, {});
    } catch (e: any) {
      return err(e.message ?? 'Failed to reject property');
    }
  },

  // ── toggleFeatured (admin) ─────────────────────────────────────────────────
  async toggleFeatured(id: string, featured: boolean): Promise<ApiResponse<void>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        await PropertyStore.toggleFeatured(id, featured);
        if (_fs()) await DbProperties.toggleFeatured(id, featured);
        return ok(undefined);
      }
      return await api.patch<void>(`/admin/properties/${id}/featured`, { featured });
    } catch (e: any) {
      return err(e.message ?? 'Failed to update featured status');
    }
  },

  // ── remove (admin) ─────────────────────────────────────────────────────────
  async remove(id: string): Promise<ApiResponse<void>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        await PropertyStore.remove(id);
        if (_fs()) await DbProperties.remove(id);
        return ok(undefined);
      }
      return await api.delete<void>(`/admin/properties/${id}`);
    } catch (e: any) {
      return err(e.message ?? 'Failed to delete property');
    }
  },

  // ── getActiveCountries ─────────────────────────────────────────────────────
  async getActiveCountries(): Promise<ApiResponse<string[]>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        const countries = await PropertyStore.getActiveCountries();
        return ok(countries);
      }
      return await api.get<string[]>('/properties/countries');
    } catch (e: any) {
      return err(e.message ?? 'Failed to load countries');
    }
  },

  // ── getCitiesWithListings ──────────────────────────────────────────────────
  async getCitiesWithListings(countryCode: string): Promise<ApiResponse<string[]>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        const cities = await PropertyStore.getCitiesWithListings(countryCode);
        return ok(cities);
      }
      return await api.get<string[]>(`/properties/cities?countryCode=${countryCode}`);
    } catch (e: any) {
      return err(e.message ?? 'Failed to load cities');
    }
  },

  // ── getWithCoords (map) ────────────────────────────────────────────────────
  async getWithCoords(): Promise<ApiResponse<(GlobalProperty & { latitude: number; longitude: number })[]>> {
    try {
      if (API_CONFIG.USE_MOCK) {
        const props = await PropertyStore.getWithCoords();
        return ok(props);
      }
      return await api.get('/properties?hasCoords=true&status=active');
    } catch (e: any) {
      return err(e.message ?? 'Failed to load map properties');
    }
  },
};
