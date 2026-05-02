/**
 * src/domain/repositories/IPropertyRepository.ts
 */

import type { Result } from '@/src/domain/result';
import type { GlobalProperty } from '@/constants/global/types';

export interface CreatePropertyInput {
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
  sortBy?:      'newest' | 'price_asc' | 'price_desc' | 'popular' | 'trust';
}

export interface IPropertyRepository {
  create(input: CreatePropertyInput):                                    Promise<Result<GlobalProperty>>;
  getById(id: string):                                                   Promise<Result<GlobalProperty>>;
  getAll():                                                              Promise<Result<GlobalProperty[]>>;
  getApproved(filters?: PropertyFilters):                                Promise<Result<GlobalProperty[]>>;
  getByCountry(countryCode: string):                                     Promise<Result<GlobalProperty[]>>;
  getPending():                                                          Promise<Result<GlobalProperty[]>>;
  getWithCoords():                                                       Promise<Result<(GlobalProperty & { latitude: number; longitude: number })[]>>;
  approve(id: string):                                                   Promise<Result<void>>;
  reject(id: string):                                                    Promise<Result<void>>;
  toggleFeatured(id: string, featured: boolean):                         Promise<Result<void>>;
  remove(id: string):                                                    Promise<Result<void>>;
  updateOwn(id: string, requesterId: string, patch: Partial<GlobalProperty>): Promise<Result<void>>;
  deleteOwn(id: string, requesterId: string):                            Promise<Result<void>>;
}
