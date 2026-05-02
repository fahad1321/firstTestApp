import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GlobalProperty } from './global/types';
import { ALL_PROPERTIES, SEED_IDS } from './properties';
import { NotificationStore } from './notification-store';

// ─── Storage key — user-submitted properties only ─────────────────────────────
// Seed data (ALL_PROPERTIES) is never written here. This key holds only
// properties created by real users on this device session.
// AsyncStorage slot identifier — not a credential. nosec CWE-798
const STORAGE_KEY = 'user_submitted_properties_v2';

// ─── UUID v4 ──────────────────────────────────────────────────────────────────
// Replaces Date.now() to eliminate ID collisions across devices and sessions.
function uuid4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// ─── Internal read/write — user-submitted only ────────────────────────────────

async function readSubmitted(): Promise<GlobalProperty[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GlobalProperty[]) : [];
  } catch { return []; }
}

async function writeSubmitted(list: GlobalProperty[]): Promise<void> {
  // Safety: never persist a property whose ID belongs to seed data
  const safe = list.filter(p => !SEED_IDS.has(p.id));
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
}

// ─── PropertyStore ────────────────────────────────────────────────────────────

export const PropertyStore = {

  // 1. addProperty — UUID id, pending status, collision-safe
  async addProperty(data: {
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
  }): Promise<GlobalProperty> {
    // Generate a UUID and guarantee it doesn't collide with seed IDs
    let id = uuid4();
    while (SEED_IDS.has(id)) id = uuid4(); // astronomically unlikely, but safe

    const property: GlobalProperty = {
      id,
      title:       data.title,
      description: data.description,
      category:    data.category,
      status:      'pending',
      isFeatured:  false,
      isVerified:  false,
      isUrgent:    false,
      location: {
        countryCode: data.countryCode,
        countryName: data.countryName,
        flag:        data.flag,
        city:        data.city,
        state:       '',
        area:        data.address,
        address:     data.address,
        postalCode:  '',
        timezone:    '',
      },
      price: {
        amount:       data.priceUSD,
        currency:     data.currency,
        displayPrice: data.price,
        priceUSD:     data.priceUSD,
      },
      beds:       data.beds,
      baths:      data.baths,
      sqft:       data.sqft,
      images:     data.images,
      image:      data.image || data.images[0] || '',
      ownerId:    data.ownerId,
      views:      0,
      saves:      0,
      trustScore: 0,
      createdAt:  new Date().toISOString(),
      updatedAt:  new Date().toISOString(),
    };

    const list = await readSubmitted();
    list.push(property);
    await writeSubmitted(list);

    await NotificationStore.onPropertySubmitted({
      propertyId:    property.id,
      propertyTitle: property.title,
    });
    return property;
  },

  // 2. approveProperty — only user-submitted properties can be approved here
  async approveProperty(id: string): Promise<void> {
    if (SEED_IDS.has(id)) return; // seed data is immutable
    const list = await readSubmitted();
    const idx  = list.findIndex(p => p.id === id);
    if (idx < 0) return;
    const title = list[idx].title;
    list[idx] = { ...list[idx], status: 'active', updatedAt: new Date().toISOString() };
    await writeSubmitted(list);
    await NotificationStore.onPropertyApproved({ propertyId: id, propertyTitle: title });
  },

  // 3. rejectProperty — only user-submitted properties can be rejected
  async rejectProperty(id: string): Promise<void> {
    if (SEED_IDS.has(id)) return; // seed data is immutable
    const list = await readSubmitted();
    const idx  = list.findIndex(p => p.id === id);
    if (idx < 0) return;
    const title = list[idx].title;
    list[idx] = { ...list[idx], status: 'rejected', updatedAt: new Date().toISOString() };
    await writeSubmitted(list);
    await NotificationStore.onPropertyRejected({ propertyId: id, propertyTitle: title });
  },

  // 4. getAll — seed data and user-submitted data are kept strictly separate.
  //    Seed properties are read-only constants; user submissions are from storage.
  //    A user-submitted property can NEVER overwrite a seed property.
  async getAll(): Promise<GlobalProperty[]> {
    const submitted = await readSubmitted();
    // Seed data is always the authoritative source for its own IDs
    return [...ALL_PROPERTIES, ...submitted];
  },

  // 5. getByCountry — active only
  async getByCountry(countryCode: string): Promise<GlobalProperty[]> {
    const all = await PropertyStore.getAll();
    return all.filter(p => p.status === 'active' && p.location.countryCode === countryCode);
  },

  // getApproved — all active across all countries
  async getApproved(): Promise<GlobalProperty[]> {
    const all = await PropertyStore.getAll();
    return all.filter(p => p.status === 'active');
  },

  // getPending — user-submitted pending only (seed data is always active)
  async getPending(): Promise<GlobalProperty[]> {
    const submitted = await readSubmitted();
    return submitted.filter(p => p.status === 'pending');
  },

  async getActiveCountries(): Promise<string[]> {
    const approved = await PropertyStore.getApproved();
    return [...new Set(approved.map(p => p.location.countryCode))];
  },

  async getCitiesWithListings(countryCode: string): Promise<string[]> {
    const props = await PropertyStore.getByCountry(countryCode);
    return [...new Set(props.map(p => p.location.city))];
  },

  // toggleFeatured — only user-submitted properties (seed data is immutable)
  async toggleFeatured(id: string, featured: boolean): Promise<void> {
    if (SEED_IDS.has(id)) return;
    const list = await readSubmitted();
    const idx  = list.findIndex(p => p.id === id);
    if (idx < 0) return;
    list[idx] = { ...list[idx], isFeatured: featured, updatedAt: new Date().toISOString() };
    await writeSubmitted(list);
  },

  // updateOwnProperty — owner can edit their own pending/rejected listing
  // Returns an error string on failure, null on success.
  async updateOwnProperty(
    id:          string,
    requesterId: string,
    patch: Partial<Pick<GlobalProperty, 'title' | 'description' | 'price' | 'beds' | 'baths' | 'sqft' | 'images' | 'image' | 'category'>>,
  ): Promise<string | null> {
    if (SEED_IDS.has(id)) return 'Seed listings cannot be edited.';
    const list = await readSubmitted();
    const idx  = list.findIndex(p => p.id === id);
    if (idx < 0) return 'Listing not found.';
    if (list[idx].ownerId !== requesterId) return 'You do not own this listing.';
    if (list[idx].status === 'active') return 'Approved listings cannot be edited. Contact support.';
    list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
    await writeSubmitted(list);
    return null;
  },

  // deleteOwnProperty — owner can delete their own non-active listing
  async deleteOwnProperty(id: string, requesterId: string): Promise<string | null> {
    if (SEED_IDS.has(id)) return 'Seed listings cannot be deleted.';
    const list = await readSubmitted();
    const prop = list.find(p => p.id === id);
    if (!prop) return 'Listing not found.';
    if (prop.ownerId !== requesterId) return 'You do not own this listing.';
    if (prop.status === 'active') return 'Approved listings cannot be deleted. Contact support to delist.';
    await writeSubmitted(list.filter(p => p.id !== id));
    return null;
  },

  // remove — only user-submitted properties can be deleted
  async remove(id: string): Promise<void> {
    if (SEED_IDS.has(id)) return; // seed data cannot be deleted
    const list = await readSubmitted();
    await writeSubmitted(list.filter(p => p.id !== id));
  },

  // 6. getById — checks seed first (O(1) via Set), then user-submitted
  async getById(id: string): Promise<GlobalProperty | null> {
    if (SEED_IDS.has(id)) {
      return ALL_PROPERTIES.find(p => p.id === id) ?? null;
    }
    const submitted = await readSubmitted();
    return submitted.find(p => p.id === id) ?? null;
  },

  // 7. getWithCoords — map screen
  async getWithCoords(): Promise<(GlobalProperty & { latitude: number; longitude: number })[]> {
    const approved = await PropertyStore.getApproved();
    return approved
      .filter(p => p.location.coordinates)
      .map(p => ({
        ...p,
        latitude:  p.location.coordinates!.lat,
        longitude: p.location.coordinates!.lng,
      }));
  },
};
