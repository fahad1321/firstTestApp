import { useCallback, useMemo, useRef, useState } from 'react';
import { Animated } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { propertyService, userService } from '@/services';
import { getListingCountries } from '@/constants/properties';
import { COUNTRIES } from '@/constants/global/countries';
import { GlobalStore } from '@/constants/global/global-store';
import type { GlobalProperty } from '@/constants/global/types';
import type { Category } from '@/constants/properties';

// ── Derived listing countries (module-level — computed once) ──────────────────
const LISTING_COUNTRY_CODES = getListingCountries();
export const LISTING_COUNTRIES = COUNTRIES
  .filter(c => LISTING_COUNTRY_CODES.includes(c.code))
  .map(c => ({ code: c.code, name: c.name, flag: c.flag, currency: c.currency }));

export const DEFAULT_COUNTRY =
  LISTING_COUNTRIES[0] ?? { code: 'US', name: 'United States', flag: '🇺🇸', currency: 'USD' };

export type ListingCountry = typeof LISTING_COUNTRIES[number];

export interface QuickStat { icon: string; value: string; label: string; }

// ── Hook ──────────────────────────────────────────────────────────────────────
export function useHomeData() {
  const [activeCategory,   setActiveCategory]   = useState<Category | 'all'>('all');
  const [loading,          setLoading]           = useState(true);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [selectedCountry,  setSelectedCountry]  = useState<ListingCountry>(DEFAULT_COUNTRY);
  const [selectedCity,     setSelectedCity]      = useState<string | null>(null);
  const [countryProperties,setCountryProperties] = useState<GlobalProperty[]>([]);
  const [citiesWithData,   setCitiesWithData]    = useState<string[]>([]);
  const [userName,         setUserName]          = useState('User');
  const [userInitials,     setUserInitials]      = useState('U');
  const [userStatus,       setUserStatus]        = useState<'active' | 'pending' | 'blocked'>('active');
  const [isPremium,        setIsPremium]         = useState(false);
  const [quickStats,       setQuickStats]        = useState<QuickStat[]>([
    { icon: '🏠', value: '—', label: 'Properties' },
    { icon: '✓',  value: '—', label: 'Verified'   },
    { icon: '🤝', value: '—', label: 'Agents'     },
    { icon: '🌍', value: '—', label: 'Countries'  },
  ]);
  const [agentInitials, setAgentInitials] = useState<string[]>([]);

  const scrollY        = useRef(new Animated.Value(0)).current;
  const userLoadedRef  = useRef(false);
  const countryCodeRef = useRef(selectedCountry.code);
  countryCodeRef.current = selectedCountry.code;

  useFocusEffect(useCallback(() => {
    let cancelled = false;

    const loadUser = !userLoadedRef.current
      ? userService.getCurrentUser()
      : Promise.resolve({ data: null });

    setLoading(true);

    Promise.all([
      loadUser,
      propertyService.getByCountry(countryCodeRef.current),
      propertyService.getCitiesWithListings(countryCodeRef.current),
      ...(!userLoadedRef.current
        ? [propertyService.getAll(), userService.getAllUsers()] as const
        : [Promise.resolve({ data: null }), Promise.resolve({ data: null })] as const),
    ]).then(([userRes, propsRes, citiesRes, allPropsRes, allUsersRes]) => {
      if (cancelled) return;

      if (!userLoadedRef.current && userRes.data) {
        const u = userRes.data;
        setUserName(u.name);
        setUserStatus(u.status);
        setIsPremium(u.isPremium);
        const userCountry = LISTING_COUNTRIES.find(c => c.code === u.countryCode);
        if (userCountry) setSelectedCountry(userCountry);
        const parts = u.name.trim().split(' ');
        setUserInitials(
          parts.length === 1
            ? parts[0][0].toUpperCase()
            : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
        );
        userLoadedRef.current = true;
      }

      setCountryProperties(propsRes.data ?? []);
      setCitiesWithData(citiesRes.data ?? []);
      setSelectedCity(null);
      setLoading(false);

      if (allPropsRes?.data && allUsersRes?.data) {
        const allProps  = allPropsRes.data;
        const allUsers  = allUsersRes.data;
        const totalActive    = allProps.filter(p => p.status === 'active').length;
        const totalVerified  = allUsers.filter(u => u.verificationLevel !== 'basic' && u.status === 'active').length;
        const totalAgents    = allUsers.filter(u => u.role === 'Agent').length;
        const totalCountries = new Set(allProps.filter(p => p.status === 'active').map(p => p.location.countryCode)).size;
        setQuickStats([
          { icon: '🏠', value: String(totalActive),    label: 'Properties' },
          { icon: '✓',  value: String(totalVerified),  label: 'Verified'   },
          { icon: '🤝', value: String(totalAgents),    label: 'Agents'     },
          { icon: '🌍', value: String(totalCountries), label: 'Countries'  },
        ]);
        const agents = allUsers.filter(u => u.role === 'Agent').slice(0, 3);
        setAgentInitials(agents.map(u => {
          const parts = u.name.trim().split(' ');
          return parts.length === 1
            ? parts[0][0].toUpperCase()
            : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }));
      }
    });

    return () => { cancelled = true; };
  }, [selectedCountry.code]));

  // Greeting — memoized, never changes within a session
  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning 🌅';
    if (h < 17) return 'Good afternoon ☀️';
    if (h < 21) return 'Good evening 🌆';
    return 'Good night 🌙';
  }, []);

  const headerOpacity = scrollY.interpolate({ inputRange: [0, 120], outputRange: [0, 1], extrapolate: 'clamp' });

  const filteredByCategory = useMemo(() =>
    countryProperties.filter(p =>
      (activeCategory === 'all' || p.category === activeCategory) &&
      (!selectedCity || p.location.city === selectedCity)
    ),
    [countryProperties, activeCategory, selectedCity]
  );

  const featuredProperties = useMemo(() => filteredByCategory.filter(p => p.isFeatured),  [filteredByCategory]);
  const listingProperties  = useMemo(() => filteredByCategory.filter(p => !p.isFeatured), [filteredByCategory]);

  const getCategoryCount = (catId: string) =>
    catId === 'all'
      ? countryProperties.length
      : countryProperties.filter(p => p.category === catId).length;

  const selectCountry = (country: ListingCountry) => {
    setSelectedCountry(country);
    GlobalStore.setCountry(country.code);
  };

  return {
    // State
    activeCategory, setActiveCategory,
    loading,
    showLocationPicker, setShowLocationPicker,
    selectedCountry, selectCountry,
    selectedCity, setSelectedCity,
    countryProperties,
    citiesWithData,
    userName, userInitials, userStatus, isPremium,
    quickStats, agentInitials,
    // Derived
    greeting, headerOpacity, scrollY,
    filteredByCategory, featuredProperties, listingProperties,
    getCategoryCount,
  };
}
