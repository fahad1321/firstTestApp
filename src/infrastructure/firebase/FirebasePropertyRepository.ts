/**
 * src/infrastructure/firebase/FirebasePropertyRepository.ts
 *
 * Production property repository backed by Firestore.
 * AsyncStorage is used ONLY as an offline read-cache.
 */

import {
  doc, getDoc, setDoc, updateDoc, deleteDoc,
  collection, getDocs, query, where, serverTimestamp,
} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { IPropertyRepository, CreatePropertyInput, PropertyFilters } from '@/src/domain/repositories/IPropertyRepository';
import type { Result } from '@/src/domain/result';
import { ok, fail, fromThrown } from '@/src/domain/result';
import type { GlobalProperty } from '@/constants/global/types';

const COL       = 'properties';
const CACHE_ALL = 'fs_properties_cache_all';

function uuid4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

async function readCache(): Promise<GlobalProperty[]> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_ALL);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

async function writeCache(props: GlobalProperty[]): Promise<void> {
  await AsyncStorage.setItem(CACHE_ALL, JSON.stringify(props));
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

export class FirebasePropertyRepository implements IPropertyRepository {
  constructor(private readonly db: import('firebase/firestore').Firestore) {}

  async create(input: CreatePropertyInput): Promise<Result<GlobalProperty>> {
    try {
      const id = uuid4();
      const property: GlobalProperty = {
        id, title: input.title, description: input.description,
        category: input.category, status: 'pending',
        isFeatured: false, isVerified: false, isUrgent: false,
        location: {
          countryCode: input.countryCode, countryName: input.countryName,
          flag: input.flag, city: input.city, state: '', area: input.address,
          address: input.address, postalCode: '', timezone: '',
        },
        price: { amount: input.priceUSD, currency: input.currency, displayPrice: input.price, priceUSD: input.priceUSD },
        beds: input.beds, baths: input.baths, sqft: input.sqft,
        images: input.images, image: input.image || input.images[0] || '',
        ownerId: input.ownerId, views: 0, saves: 0, trustScore: 0,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      };
      await setDoc(doc(this.db, COL, id), { ...property, _updatedAt: serverTimestamp() });
      return ok(property);
    } catch (e) { return fromThrown(e, 'Failed to create property'); }
  }

  async getById(id: string): Promise<Result<GlobalProperty>> {
    try {
      const snap = await getDoc(doc(this.db, COL, id));
      if (!snap.exists()) return fail('NOT_FOUND', `Property ${id} not found`);
      return ok(snap.data() as GlobalProperty);
    } catch (e) { return fromThrown(e); }
  }

  async getAll(): Promise<Result<GlobalProperty[]>> {
    try {
      const snap  = await getDocs(collection(this.db, COL));
      const props = snap.docs.map(d => d.data() as GlobalProperty);
      await writeCache(props);
      return ok(props);
    } catch {
      return ok(await readCache());
    }
  }

  async getApproved(filters?: PropertyFilters): Promise<Result<GlobalProperty[]>> {
    try {
      const q    = query(collection(this.db, COL), where('status', '==', 'active'));
      const snap = await getDocs(q);
      const props = snap.docs.map(d => d.data() as GlobalProperty);
      return ok(applyFilters(props, filters));
    } catch (e) { return fromThrown(e); }
  }

  async getByCountry(countryCode: string): Promise<Result<GlobalProperty[]>> {
    try {
      const q    = query(collection(this.db, COL), where('status', '==', 'active'), where('location.countryCode', '==', countryCode));
      const snap = await getDocs(q);
      return ok(snap.docs.map(d => d.data() as GlobalProperty));
    } catch (e) { return fromThrown(e); }
  }

  async getPending(): Promise<Result<GlobalProperty[]>> {
    try {
      const q    = query(collection(this.db, COL), where('status', '==', 'pending'));
      const snap = await getDocs(q);
      return ok(snap.docs.map(d => d.data() as GlobalProperty));
    } catch (e) { return fromThrown(e); }
  }

  async getWithCoords(): Promise<Result<(GlobalProperty & { latitude: number; longitude: number })[]>> {
    try {
      const q    = query(collection(this.db, COL), where('status', '==', 'active'));
      const snap = await getDocs(q);
      const props = snap.docs.map(d => d.data() as GlobalProperty)
        .filter(p => p.location.coordinates)
        .map(p => ({ ...p, latitude: p.location.coordinates!.lat, longitude: p.location.coordinates!.lng }));
      return ok(props);
    } catch (e) { return fromThrown(e); }
  }

  async approve(id: string): Promise<Result<void>> {
    return this._patch(id, { status: 'active' });
  }

  async reject(id: string): Promise<Result<void>> {
    return this._patch(id, { status: 'rejected' });
  }

  async toggleFeatured(id: string, featured: boolean): Promise<Result<void>> {
    return this._patch(id, { isFeatured: featured });
  }

  async remove(id: string): Promise<Result<void>> {
    try {
      await deleteDoc(doc(this.db, COL, id));
      return ok(undefined);
    } catch (e) { return fromThrown(e); }
  }

  async updateOwn(id: string, requesterId: string, patch: Partial<GlobalProperty>): Promise<Result<void>> {
    try {
      const snap = await getDoc(doc(this.db, COL, id));
      if (!snap.exists()) return fail('NOT_FOUND', 'Listing not found');
      const prop = snap.data() as GlobalProperty;
      if (prop.ownerId !== requesterId) return fail('FORBIDDEN', 'You do not own this listing');
      if (prop.status === 'active') return fail('FORBIDDEN', 'Approved listings cannot be edited');
      return this._patch(id, patch);
    } catch (e) { return fromThrown(e); }
  }

  async deleteOwn(id: string, requesterId: string): Promise<Result<void>> {
    try {
      const snap = await getDoc(doc(this.db, COL, id));
      if (!snap.exists()) return fail('NOT_FOUND', 'Listing not found');
      const prop = snap.data() as GlobalProperty;
      if (prop.ownerId !== requesterId) return fail('FORBIDDEN', 'You do not own this listing');
      if (prop.status === 'active') return fail('FORBIDDEN', 'Approved listings cannot be deleted');
      return this.remove(id);
    } catch (e) { return fromThrown(e); }
  }

  private async _patch(id: string, patch: Partial<GlobalProperty>): Promise<Result<void>> {
    try {
      await updateDoc(doc(this.db, COL, id), { ...patch, updatedAt: new Date().toISOString(), _updatedAt: serverTimestamp() });
      return ok(undefined);
    } catch (e) { return fromThrown(e); }
  }
}
