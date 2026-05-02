/**
 * src/infrastructure/mock/MockPropertyRepository.ts
 *
 * AsyncStorage-backed property repository for local development.
 * Seed data (ALL_PROPERTIES) is read-only; only user-submitted properties
 * are written to AsyncStorage.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { IPropertyRepository, CreatePropertyInput, PropertyFilters } from '@/src/domain/repositories/IPropertyRepository';
import type { Result } from '@/src/domain/result';
import { ok, fail, fromThrown } from '@/src/domain/result';
import type { GlobalProperty } from '@/constants/global/types';
import { ALL_PROPERTIES, SEED_IDS } from '@/constants/properties';

const STORAGE_KEY = 'user_submitted_properties_v3';

function uuid4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

async function readSubmitted(): Promise<GlobalProperty[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GlobalProperty[]) : [];
  } catch { return []; }
}

async function writeSubmitted(list: GlobalProperty[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list.filter(p => !SEED_IDS.has(p.id))));
}

function applyFilters(props: GlobalProperty[], filters?: PropertyFilters): GlobalProperty[] {
  let result = props;
  if (!filters) return result;
  if (filters.countryCode) result = result.filter(p => p.location.countryCode === filters.countryCode);
  if (filters.city)        result = result.filter(p => p.location.city.toLowerCase().includes(filters.city!.toLowerCase()));
  if (filters.category)    result = result.filter(p => p.category === filters.category);
  if (filters.minBeds)     result = result.filter(p => p.beds >= filters.minBeds!);
  if (filters.minPriceUSD) result = result.filter(p => p.price.priceUSD >= filters.minPriceUSD!);
  if (filters.maxPriceUSD) result = result.filter(p => p.price.priceUSD <= filters.maxPriceUSD!);
  if (filters.query) {
    const q = filters.query.toLowerCase();
    result = result.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.location.city.toLowerCase().includes(q) ||
      p.location.countryName.toLowerCase().includes(q),
    );
  }
  switch (filters.sortBy) {
    case 'price_asc':  result = [...result].sort((a, b) => a.price.priceUSD - b.price.priceUSD); break;
    case 'price_desc': result = [...result].sort((a, b) => b.price.priceUSD - a.price.priceUSD); break;
    case 'popular':    result = [...result].sort((a, b) => b.views - a.views); break;
    case 'trust':      result = [...result].sort((a, b) => b.trustScore - a.trustScore); break;
    default:           result = [...result].sort((a, b) => b.createdAt.localeCompare(a.createdAt)); break;
  }
  return result;
}

export class MockPropertyRepository implements IPropertyRepository {

  async create(input: CreatePropertyInput): Promise<Result<GlobalProperty>> {
    try {
      let id = uuid4();
      while (SEED_IDS.has(id)) id = uuid4();
      const property: GlobalProperty = {
        id, title: input.title, description: input.description,
        category: input.category, status: 'pending',
        isFeatured: false, isVerified: false, isUrgent: false,
        location: {
          countryCode: input.countryCode, countryName: input.countryName,
          flag: input.flag, city: input.city, state: '', area: input.address,
          address: input.address, postalCode: '', timezone: '',
        },
        price: {
          amount: input.priceUSD, currency: input.currency,
          displayPrice: input.price, priceUSD: input.priceUSD,
        },
        beds: input.beds, baths: input.baths, sqft: input.sqft,
        images: input.images, image: input.image || input.images[0] || '',
        ownerId: input.ownerId, views: 0, saves: 0, trustScore: 0,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      };
      const list = await readSubmitted();
      list.push(property);
      await writeSubmitted(list);
      return ok(property);
    } catch (e) { return fromThrown(e, 'Failed to create property'); }
  }

  async getById(id: string): Promise<Result<GlobalProperty>> {
    try {
      if (SEED_IDS.has(id)) {
        const p = ALL_PROPERTIES.find(p => p.id === id);
        return p ? ok(p) : fail('NOT_FOUND', `Property ${id} not found`);
      }
      const submitted = await readSubmitted();
      const p = submitted.find(p => p.id === id);
      return p ? ok(p) : fail('NOT_FOUND', `Property ${id} not found`);
    } catch (e) { return fromThrown(e); }
  }

  async getAll(): Promise<Result<GlobalProperty[]>> {
    try {
      const submitted = await readSubmitted();
      return ok([...ALL_PROPERTIES, ...submitted]);
    } catch (e) { return fromThrown(e); }
  }

  async getApproved(filters?: PropertyFilters): Promise<Result<GlobalProperty[]>> {
    try {
      const submitted = await readSubmitted();
      const all = [...ALL_PROPERTIES, ...submitted].filter(p => p.status === 'active');
      return ok(applyFilters(all, filters));
    } catch (e) { return fromThrown(e); }
  }

  async getByCountry(countryCode: string): Promise<Result<GlobalProperty[]>> {
    try {
      const submitted = await readSubmitted();
      const all = [...ALL_PROPERTIES, ...submitted];
      return ok(all.filter(p => p.status === 'active' && p.location.countryCode === countryCode));
    } catch (e) { return fromThrown(e); }
  }

  async getPending(): Promise<Result<GlobalProperty[]>> {
    try {
      const submitted = await readSubmitted();
      return ok(submitted.filter(p => p.status === 'pending'));
    } catch (e) { return fromThrown(e); }
  }

  async getWithCoords(): Promise<Result<(GlobalProperty & { latitude: number; longitude: number })[]>> {
    try {
      const submitted = await readSubmitted();
      const all = [...ALL_PROPERTIES, ...submitted].filter(p => p.status === 'active' && p.location.coordinates);
      return ok(all.map(p => ({ ...p, latitude: p.location.coordinates!.lat, longitude: p.location.coordinates!.lng })));
    } catch (e) { return fromThrown(e); }
  }

  async approve(id: string): Promise<Result<void>> {
    try {
      if (SEED_IDS.has(id)) return fail('FORBIDDEN', 'Seed listings are immutable');
      const list = await readSubmitted();
      const idx = list.findIndex(p => p.id === id);
      if (idx < 0) return fail('NOT_FOUND', `Property ${id} not found`);
      list[idx] = { ...list[idx], status: 'active', updatedAt: new Date().toISOString() };
      await writeSubmitted(list);
      return ok(undefined);
    } catch (e) { return fromThrown(e); }
  }

  async reject(id: string): Promise<Result<void>> {
    try {
      if (SEED_IDS.has(id)) return fail('FORBIDDEN', 'Seed listings are immutable');
      const list = await readSubmitted();
      const idx = list.findIndex(p => p.id === id);
      if (idx < 0) return fail('NOT_FOUND', `Property ${id} not found`);
      list[idx] = { ...list[idx], status: 'rejected', updatedAt: new Date().toISOString() };
      await writeSubmitted(list);
      return ok(undefined);
    } catch (e) { return fromThrown(e); }
  }

  async toggleFeatured(id: string, featured: boolean): Promise<Result<void>> {
    try {
      if (SEED_IDS.has(id)) return fail('FORBIDDEN', 'Seed listings are immutable');
      const list = await readSubmitted();
      const idx = list.findIndex(p => p.id === id);
      if (idx < 0) return fail('NOT_FOUND', `Property ${id} not found`);
      list[idx] = { ...list[idx], isFeatured: featured, updatedAt: new Date().toISOString() };
      await writeSubmitted(list);
      return ok(undefined);
    } catch (e) { return fromThrown(e); }
  }

  async remove(id: string): Promise<Result<void>> {
    try {
      if (SEED_IDS.has(id)) return fail('FORBIDDEN', 'Seed listings are immutable');
      const list = await readSubmitted();
      await writeSubmitted(list.filter(p => p.id !== id));
      return ok(undefined);
    } catch (e) { return fromThrown(e); }
  }

  async updateOwn(id: string, requesterId: string, patch: Partial<GlobalProperty>): Promise<Result<void>> {
    try {
      if (SEED_IDS.has(id)) return fail('FORBIDDEN', 'Seed listings cannot be edited');
      const list = await readSubmitted();
      const idx = list.findIndex(p => p.id === id);
      if (idx < 0) return fail('NOT_FOUND', 'Listing not found');
      if (list[idx].ownerId !== requesterId) return fail('FORBIDDEN', 'You do not own this listing');
      if (list[idx].status === 'active') return fail('FORBIDDEN', 'Approved listings cannot be edited');
      list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
      await writeSubmitted(list);
      return ok(undefined);
    } catch (e) { return fromThrown(e); }
  }

  async deleteOwn(id: string, requesterId: string): Promise<Result<void>> {
    try {
      if (SEED_IDS.has(id)) return fail('FORBIDDEN', 'Seed listings cannot be deleted');
      const list = await readSubmitted();
      const prop = list.find(p => p.id === id);
      if (!prop) return fail('NOT_FOUND', 'Listing not found');
      if (prop.ownerId !== requesterId) return fail('FORBIDDEN', 'You do not own this listing');
      if (prop.status === 'active') return fail('FORBIDDEN', 'Approved listings cannot be deleted');
      await writeSubmitted(list.filter(p => p.id !== id));
      return ok(undefined);
    } catch (e) { return fromThrown(e); }
  }
}
