import type { GlobalProperty } from './global/types';

export type Category = 'buy' | 'rent' | 'commercial' | 'plots' | 'new';

// ─────────────────────────────────────────────────────────────────────────────
// ALL_PROPERTIES — single source of truth for seed data
// Every property has coordinates so the map screen can use them directly.
// Status 'active' = admin-approved = visible to users.
// ─────────────────────────────────────────────────────────────────────────────
export const ALL_PROPERTIES: GlobalProperty[] = [

  // ── PAKISTAN ──────────────────────────────────────────────────────────────
  {
    id: '1', category: 'buy', status: 'active',
    badge: 'verified', isFeatured: true, isVerified: true, isUrgent: false,
    title: 'Modern Family Villa',
    description: 'A stunning modern villa in the heart of DHA Phase 5. Features an open-plan living area, gourmet kitchen with imported fittings, and a private heated pool. The master suite includes a walk-in closet and spa-like bathroom with Italian marble.',
    location: {
      countryCode: 'PK', countryName: 'Pakistan', flag: '🇵🇰',
      city: 'Lahore', state: 'Punjab', area: 'DHA Phase 5',
      address: 'DHA Phase 5, Lahore, Punjab, Pakistan',
      postalCode: '54000', timezone: 'Asia/Karachi',
      coordinates: { lat: 31.4697, lng: 74.4097 },
    },
    price: { amount: 35000000, currency: 'PKR', displayPrice: 'PKR 3.5 Cr', priceUSD: 125899, priceNote: 'Negotiable' },
    beds: 5, baths: 4, sqft: 4200,
    images: [
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=900',
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=900',
      'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=900',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900',
    ],
    image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800',
    ownerId: 'owner_1', views: 1240, saves: 87, trustScore: 95,
    createdAt: '2026-01-15T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },
  {
    id: '2', category: 'buy', status: 'active',
    badge: 'hot', isFeatured: true, isVerified: true, isUrgent: false,
    title: 'Luxury Penthouse',
    description: 'Breathtaking penthouse in the heart of Gulberg III with panoramic city views. Features floor-to-ceiling windows, a private rooftop terrace, and premium Italian marble finishes throughout.',
    location: {
      countryCode: 'PK', countryName: 'Pakistan', flag: '🇵🇰',
      city: 'Lahore', state: 'Punjab', area: 'Gulberg III',
      address: 'Gulberg III, Lahore, Punjab, Pakistan',
      postalCode: '54660', timezone: 'Asia/Karachi',
      coordinates: { lat: 31.5120, lng: 74.3420 },
    },
    price: { amount: 22000000, currency: 'PKR', displayPrice: 'PKR 2.2 Cr', priceUSD: 79136 },
    beds: 3, baths: 3, sqft: 2800,
    images: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800'],
    image:  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800',
    ownerId: 'owner_2', views: 980, saves: 64, trustScore: 88,
    createdAt: '2026-02-10T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },

  // ── UAE ───────────────────────────────────────────────────────────────────
  {
    id: '3', category: 'buy', status: 'active',
    badge: 'verified', isFeatured: true, isVerified: true, isUrgent: false,
    title: 'Downtown Dubai Apartment',
    description: 'Iconic apartment in the Burj Khalifa District with direct views of the Dubai Fountain. Premium finishes, smart home system, and access to world-class amenities.',
    location: {
      countryCode: 'AE', countryName: 'United Arab Emirates', flag: '🇦🇪',
      city: 'Dubai', state: 'Dubai', area: 'Downtown Dubai',
      address: 'Burj Khalifa District, Downtown Dubai, UAE',
      postalCode: '00000', timezone: 'Asia/Dubai',
      coordinates: { lat: 25.1972, lng: 55.2744 },
    },
    price: { amount: 2200000, currency: 'AED', displayPrice: 'AED 2.2M', priceUSD: 599000 },
    beds: 2, baths: 2, sqft: 1450,
    images: ['https://images.unsplash.com/photo-1582407947304-fd86f028f716?w=800'],
    image:  'https://images.unsplash.com/photo-1582407947304-fd86f028f716?w=800',
    ownerId: 'owner_3', views: 3200, saves: 210, trustScore: 97,
    createdAt: '2026-01-20T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },
  {
    id: '4', category: 'rent', status: 'active',
    badge: 'new', isFeatured: true, isVerified: true, isUrgent: false,
    title: 'Palm Jumeirah Villa',
    description: 'Stunning beachfront villa on the iconic Palm Jumeirah. Private beach access, infinity pool, and unobstructed views of the Dubai skyline. Fully furnished and move-in ready.',
    location: {
      countryCode: 'AE', countryName: 'United Arab Emirates', flag: '🇦🇪',
      city: 'Dubai', state: 'Dubai', area: 'Palm Jumeirah',
      address: 'Palm Jumeirah, Dubai, UAE',
      postalCode: '00000', timezone: 'Asia/Dubai',
      coordinates: { lat: 25.1124, lng: 55.1390 },
    },
    price: { amount: 45000, currency: 'AED', displayPrice: 'AED 45K/mo', priceUSD: 12250, isMonthly: true },
    beds: 4, baths: 5, sqft: 5200,
    images: ['https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800'],
    image:  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800',
    ownerId: 'owner_4', views: 2100, saves: 145, trustScore: 92,
    createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },

  // ── UK ────────────────────────────────────────────────────────────────────
  {
    id: '5', category: 'buy', status: 'active',
    badge: 'verified', isFeatured: true, isVerified: true, isUrgent: false,
    title: 'Chelsea Townhouse',
    description: 'Elegant Victorian townhouse on the prestigious Kings Road in Chelsea. Recently renovated with a stunning kitchen extension, private garden, and original period features throughout.',
    location: {
      countryCode: 'GB', countryName: 'United Kingdom', flag: '🇬🇧',
      city: 'London', state: 'England', area: 'Chelsea',
      address: 'Kings Road, Chelsea, London SW3, UK',
      postalCode: 'SW3 4NX', timezone: 'Europe/London',
      coordinates: { lat: 51.4875, lng: -0.1687 },
    },
    price: { amount: 2850000, currency: 'GBP', displayPrice: '£2.85M', priceUSD: 3607000 },
    beds: 4, baths: 3, sqft: 2800,
    images: ['https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=800'],
    image:  'https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=800',
    ownerId: 'owner_5', views: 1850, saves: 132, trustScore: 96,
    createdAt: '2026-02-15T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },

  // ── USA ───────────────────────────────────────────────────────────────────
  {
    id: '6', category: 'buy', status: 'active',
    badge: 'hot', isFeatured: true, isVerified: true, isUrgent: false,
    title: 'Beverly Hills Mansion',
    description: 'Iconic Beverly Hills estate with sweeping canyon views. Features a home theatre, wine cellar, resort-style pool, and a 6-car garage. The ultimate in California luxury living.',
    location: {
      countryCode: 'US', countryName: 'United States', flag: '🇺🇸',
      city: 'Los Angeles', state: 'California', area: 'Beverly Hills',
      address: '90210 Sunset Blvd, Beverly Hills, CA 90210, USA',
      postalCode: '90210', timezone: 'America/Los_Angeles',
      coordinates: { lat: 34.0736, lng: -118.4004 },
    },
    price: { amount: 8500000, currency: 'USD', displayPrice: '$8.5M', priceUSD: 8500000 },
    beds: 6, baths: 7, sqft: 8500,
    images: ['https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800'],
    image:  'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800',
    ownerId: 'owner_6', views: 5400, saves: 380, trustScore: 99,
    createdAt: '2026-01-05T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },
  {
    id: '7', category: 'rent', status: 'active',
    badge: 'new', isFeatured: false, isVerified: true, isUrgent: false,
    title: 'Manhattan Studio Apartment',
    description: 'Bright and modern studio in the heart of Midtown Manhattan. Floor-to-ceiling windows, high-end appliances, and a 24-hour doorman. Walking distance to Times Square and Central Park.',
    location: {
      countryCode: 'US', countryName: 'United States', flag: '🇺🇸',
      city: 'New York', state: 'New York', area: 'Manhattan',
      address: '350 W 42nd St, Manhattan, NY 10036, USA',
      postalCode: '10036', timezone: 'America/New_York',
      coordinates: { lat: 40.7580, lng: -73.9855 },
    },
    price: { amount: 4200, currency: 'USD', displayPrice: '$4,200/mo', priceUSD: 4200, isMonthly: true },
    beds: 1, baths: 1, sqft: 650,
    images: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600'],
    image:  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=600',
    ownerId: 'owner_7', views: 920, saves: 55, trustScore: 85,
    createdAt: '2026-03-10T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },

  // ── SINGAPORE ─────────────────────────────────────────────────────────────
  {
    id: '8', category: 'buy', status: 'active',
    badge: 'verified', isFeatured: true, isVerified: true, isUrgent: false,
    title: 'Orchard Road Condo',
    description: 'Prestigious condominium on Singapore\'s most famous shopping street. Infinity pool on the 38th floor, concierge service, and direct access to Orchard MRT station.',
    location: {
      countryCode: 'SG', countryName: 'Singapore', flag: '🇸🇬',
      city: 'Singapore', state: 'Central Region', area: 'Orchard',
      address: '238 Orchard Road, Singapore 238905',
      postalCode: '238905', timezone: 'Asia/Singapore',
      coordinates: { lat: 1.3048, lng: 103.8318 },
    },
    price: { amount: 3200000, currency: 'SGD', displayPrice: 'S$3.2M', priceUSD: 2388000 },
    beds: 3, baths: 2, sqft: 1800,
    images: ['https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800'],
    image:  'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800',
    ownerId: 'owner_8', views: 2800, saves: 190, trustScore: 94,
    createdAt: '2026-02-01T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },

  // ── TURKEY ────────────────────────────────────────────────────────────────
  {
    id: '9', category: 'buy', status: 'active',
    badge: 'hot', isFeatured: false, isVerified: true, isUrgent: true,
    title: 'Bosphorus View Apartment',
    description: 'Rare Bosphorus-view apartment in the sought-after Besiktas district. Stunning strait views from every room, modern open-plan layout, and walking distance to the waterfront.',
    location: {
      countryCode: 'TR', countryName: 'Turkey', flag: '🇹🇷',
      city: 'Istanbul', state: 'Istanbul', area: 'Besiktas',
      address: 'Besiktas, Istanbul, Turkey',
      postalCode: '34353', timezone: 'Europe/Istanbul',
      coordinates: { lat: 41.0430, lng: 29.0070 },
    },
    price: { amount: 12500000, currency: 'TRY', displayPrice: '₺12.5M', priceUSD: 390000 },
    beds: 3, baths: 2, sqft: 1600,
    images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600'],
    image:  'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600',
    ownerId: 'owner_9', views: 1560, saves: 98, trustScore: 82,
    createdAt: '2026-03-20T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },

  // ── AUSTRALIA ─────────────────────────────────────────────────────────────
  {
    id: '10', category: 'buy', status: 'active',
    badge: 'verified', isFeatured: true, isVerified: true, isUrgent: false,
    title: 'Bondi Beach House',
    description: 'Iconic Bondi Beach house just steps from the sand. Fully renovated with a rooftop deck, open-plan living, and stunning ocean views. The ultimate Sydney lifestyle property.',
    location: {
      countryCode: 'AU', countryName: 'Australia', flag: '🇦🇺',
      city: 'Sydney', state: 'New South Wales', area: 'Bondi Beach',
      address: '12 Campbell Parade, Bondi Beach NSW 2026, Australia',
      postalCode: '2026', timezone: 'Australia/Sydney',
      coordinates: { lat: -33.8908, lng: 151.2743 },
    },
    price: { amount: 4200000, currency: 'AUD', displayPrice: 'A$4.2M', priceUSD: 2745000 },
    beds: 4, baths: 3, sqft: 2400,
    images: ['https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=600'],
    image:  'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=600',
    ownerId: 'owner_10', views: 3100, saves: 220, trustScore: 93,
    createdAt: '2026-01-25T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },

  // ── MALAYSIA ──────────────────────────────────────────────────────────────
  {
    id: '11', category: 'rent', status: 'active',
    badge: 'new', isFeatured: false, isVerified: true, isUrgent: false,
    title: 'KLCC Twin Towers View',
    description: 'Stunning high-rise apartment with direct views of the Petronas Twin Towers. Fully furnished, modern kitchen, and access to a rooftop pool and gym.',
    location: {
      countryCode: 'MY', countryName: 'Malaysia', flag: '🇲🇾',
      city: 'Kuala Lumpur', state: 'Kuala Lumpur', area: 'KLCC',
      address: 'Jalan Ampang, KLCC, Kuala Lumpur 50450, Malaysia',
      postalCode: '50450', timezone: 'Asia/Kuala_Lumpur',
      coordinates: { lat: 3.1579, lng: 101.7123 },
    },
    price: { amount: 8500, currency: 'MYR', displayPrice: 'RM 8,500/mo', priceUSD: 1800, isMonthly: true },
    beds: 2, baths: 2, sqft: 1200,
    images: ['https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=600'],
    image:  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=600',
    ownerId: 'owner_11', views: 740, saves: 42, trustScore: 80,
    createdAt: '2026-04-01T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },

  // ── SAUDI ARABIA ──────────────────────────────────────────────────────────
  {
    id: '12', category: 'commercial', status: 'active',
    badge: 'verified', isFeatured: true, isVerified: true, isUrgent: false,
    title: 'Riyadh Business Tower Office',
    description: 'Premium Grade-A office space in the prestigious King Fahd District. Floor-to-ceiling glazing, raised floors, and a dedicated parking allocation. Ideal for corporate headquarters.',
    location: {
      countryCode: 'SA', countryName: 'Saudi Arabia', flag: '🇸🇦',
      city: 'Riyadh', state: 'Riyadh', area: 'King Fahd District',
      address: 'King Fahd Road, Riyadh 12211, Saudi Arabia',
      postalCode: '12211', timezone: 'Asia/Riyadh',
      coordinates: { lat: 24.6877, lng: 46.7219 },
    },
    price: { amount: 3750000, currency: 'SAR', displayPrice: 'SAR 3.75M', priceUSD: 1000000 },
    beds: 0, baths: 4, sqft: 5000,
    images: ['https://images.unsplash.com/photo-1497366216548-37526070297c?w=600'],
    image:  'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600',
    ownerId: 'owner_12', views: 1890, saves: 110, trustScore: 91,
    createdAt: '2026-02-20T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },

  // ── INDIA ─────────────────────────────────────────────────────────────────
  {
    id: '13', category: 'buy', status: 'active',
    badge: 'new', isFeatured: false, isVerified: false, isUrgent: false,
    title: 'Mumbai Sea View Apartment',
    description: 'Spacious sea-facing apartment in the heart of Bandra West. Stunning Arabian Sea views, modern interiors, and proximity to the best restaurants and nightlife in Mumbai.',
    location: {
      countryCode: 'IN', countryName: 'India', flag: '🇮🇳',
      city: 'Mumbai', state: 'Maharashtra', area: 'Bandra West',
      address: 'Bandra West, Mumbai, Maharashtra 400050, India',
      postalCode: '400050', timezone: 'Asia/Kolkata',
      coordinates: { lat: 19.0596, lng: 72.8295 },
    },
    price: { amount: 45000000, currency: 'INR', displayPrice: '₹4.5 Cr', priceUSD: 542000 },
    beds: 3, baths: 3, sqft: 1800,
    images: ['https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=600'],
    image:  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=600',
    ownerId: 'owner_13', views: 2200, saves: 155, trustScore: 78,
    createdAt: '2026-03-15T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },

  // ── SPAIN ─────────────────────────────────────────────────────────────────
  {
    id: '14', category: 'buy', status: 'active',
    badge: 'hot', isFeatured: true, isVerified: true, isUrgent: false,
    title: 'Barcelona Beachfront Villa',
    description: 'Exceptional beachfront villa on the Barceloneta seafront. Private pool, landscaped garden, and direct beach access. A rare opportunity in one of Europe\'s most desirable cities.',
    location: {
      countryCode: 'ES', countryName: 'Spain', flag: '🇪🇸',
      city: 'Barcelona', state: 'Catalonia', area: 'Barceloneta',
      address: 'Passeig Marítim, Barceloneta, Barcelona 08003, Spain',
      postalCode: '08003', timezone: 'Europe/Madrid',
      coordinates: { lat: 41.3784, lng: 2.1925 },
    },
    price: { amount: 1850000, currency: 'EUR', displayPrice: '€1.85M', priceUSD: 2010000 },
    beds: 4, baths: 3, sqft: 2600,
    images: ['https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800'],
    image:  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800',
    ownerId: 'owner_14', views: 4100, saves: 290, trustScore: 90,
    createdAt: '2026-01-30T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },

  // ── CANADA ────────────────────────────────────────────────────────────────
  {
    id: '15', category: 'buy', status: 'active',
    badge: 'verified', isFeatured: false, isVerified: true, isUrgent: false,
    title: 'Vancouver Waterfront Condo',
    description: 'Stunning Coal Harbour condo with panoramic views of the North Shore mountains and Burrard Inlet. Concierge, indoor pool, and steps from Stanley Park.',
    location: {
      countryCode: 'CA', countryName: 'Canada', flag: '🇨🇦',
      city: 'Vancouver', state: 'British Columbia', area: 'Coal Harbour',
      address: '1000 Harbour Green, Coal Harbour, Vancouver BC V6C 2W6, Canada',
      postalCode: 'V6C 2W6', timezone: 'America/Vancouver',
      coordinates: { lat: 49.2890, lng: -123.1215 },
    },
    price: { amount: 2100000, currency: 'CAD', displayPrice: 'C$2.1M', priceUSD: 1544000 },
    beds: 2, baths: 2, sqft: 1400,
    images: ['https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=600'],
    image:  'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=600',
    ownerId: 'owner_15', views: 1680, saves: 115, trustScore: 89,
    createdAt: '2026-02-25T00:00:00Z', updatedAt: '2026-05-01T00:00:00Z',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// SEED_IDS — immutable set of all seed property IDs.
// PropertyStore uses this to enforce a hard boundary: user-submitted
// properties can never have a seed ID, and seed data is never mutated.
// ─────────────────────────────────────────────────────────────────────────────
export const SEED_IDS: ReadonlySet<string> = new Set(
  ALL_PROPERTIES.map(p => p.id)
);

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC API — only active properties visible to users
// ─────────────────────────────────────────────────────────────────────────────
export const APPROVED_PROPERTIES: GlobalProperty[] =
  ALL_PROPERTIES.filter(p => p.status === 'active');

export function getApprovedByCountry(countryCode: string): GlobalProperty[] {
  return APPROVED_PROPERTIES.filter(p => p.location.countryCode === countryCode);
}

export function getCitiesWithListings(countryCode: string): string[] {
  return [...new Set(
    APPROVED_PROPERTIES
      .filter(p => p.location.countryCode === countryCode)
      .map(p => p.location.city)
  )];
}

export function getFeaturedByCountry(countryCode: string): GlobalProperty[] {
  return APPROVED_PROPERTIES.filter(
    p => p.isFeatured && p.location.countryCode === countryCode
  );
}

export function getListingsByCountry(countryCode: string, category?: Category): GlobalProperty[] {
  return APPROVED_PROPERTIES.filter(p =>
    p.location.countryCode === countryCode &&
    (!category || p.category === category)
  );
}

export function getListingCountries(): string[] {
  return [...new Set(APPROVED_PROPERTIES.map(p => p.location.countryCode))];
}

export function searchProperties(filters: {
  query?:       string;
  countryCode?: string;
  city?:        string;
  category?:    Category;
  minPriceUSD?: number;
  maxPriceUSD?: number;
  minBeds?:     number;
  isVerified?:  boolean;
}): GlobalProperty[] {
  return APPROVED_PROPERTIES.filter(p => {
    if (filters.query) {
      const q = filters.query.toLowerCase();
      const hit =
        p.title.toLowerCase().includes(q) ||
        p.location.city.toLowerCase().includes(q) ||
        p.location.countryName.toLowerCase().includes(q) ||
        p.location.area.toLowerCase().includes(q);
      if (!hit) return false;
    }
    if (filters.countryCode && p.location.countryCode !== filters.countryCode) return false;
    if (filters.city && !p.location.city.toLowerCase().includes(filters.city.toLowerCase())) return false;
    if (filters.category && p.category !== filters.category) return false;
    if (filters.minPriceUSD && p.price.priceUSD < filters.minPriceUSD) return false;
    if (filters.maxPriceUSD && p.price.priceUSD > filters.maxPriceUSD) return false;
    if (filters.minBeds && p.beds < filters.minBeds) return false;
    if (filters.isVerified && !p.isVerified) return false;
    return true;
  });
}
