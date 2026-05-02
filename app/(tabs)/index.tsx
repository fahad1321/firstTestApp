import { PropertyCard, PropertyCardFeatured } from '@/components/property-card';
import { PropertyCardSkeleton } from '@/components/ui/skeleton';
import { NotificationBell } from '@/components/ui/notification-bell';
import { CategoryCard } from '@/components/home/CategoryCard';
import { Shadow } from '@/constants/colors';
import { HOME_CATEGORIES, SECTION_LABELS } from '@/constants/home-categories';
import { useHomeData, LISTING_COUNTRIES } from '@/hooks/use-home-data';
import { useUnreadCount } from '@/hooks/use-unread-count';
import { homeStyles as styles } from '@/styles/home.styles';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  Animated, Dimensions, Modal, ScrollView,
  StatusBar, Text, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Category } from '@/constants/properties';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const {
    activeCategory, setActiveCategory,
    loading,
    showLocationPicker, setShowLocationPicker,
    selectedCountry, selectCountry,
    selectedCity, setSelectedCity,
    countryProperties, citiesWithData,
    userName, userInitials, userStatus, isPremium,
    quickStats, agentInitials,
    greeting, headerOpacity, scrollY,
    filteredByCategory, featuredProperties, listingProperties,
    getCategoryCount,
  } = useHomeData();

  const { count: unreadCount } = useUnreadCount();
  const currentLabel = SECTION_LABELS[activeCategory];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Floating sticky header */}
      <Animated.View style={[styles.stickyHeader, { opacity: headerOpacity }]}>
        <SafeAreaView>
          <View style={styles.stickyHeaderInner}>
            <Text style={styles.stickyBrand}>PropDeal</Text>
            <NotificationBell count={unreadCount} />
          </View>
        </SafeAreaView>
      </Animated.View>

      <Animated.ScrollView
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}>

        {/* ── Hero Banner ── */}
        <LinearGradient colors={['#0F172A', '#1E3A5F', '#0A84FF']} style={styles.hero}>
          <SafeAreaView>
            <View style={styles.heroHeader}>
              <View>
                <Text style={styles.heroGreeting}>{greeting}</Text>
                <Text style={styles.heroName}>{userName}</Text>
              </View>
              <View style={styles.heroHeaderRight}>
                <NotificationBell count={unreadCount} />
                <TouchableOpacity style={styles.heroAvatar} onPress={() => router.push('/(tabs)/profile')}>
                  <Text style={styles.heroAvatarText}>{userInitials}</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.heroTitle}>Find Your Dream Property</Text>
            <Text style={styles.heroSub}>Explore verified listings across multiple countries worldwide</Text>

            {userStatus === 'pending' && (
              <View style={styles.pendingBanner}>
                <Text style={styles.pendingBannerIcon}>🕒</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pendingBannerTitle}>Account Pending Approval</Text>
                  <Text style={styles.pendingBannerText}>An admin will review and activate your account shortly.</Text>
                </View>
              </View>
            )}

            {isPremium && (
              <View style={styles.premiumBanner}>
                <Text style={styles.premiumBannerIcon}>⭐</Text>
                <Text style={styles.premiumBannerText}>Premium Member — Exclusive access enabled</Text>
              </View>
            )}

            <TouchableOpacity style={[styles.searchBar, Shadow.lg]} onPress={() => router.push('/(tabs)/search')} activeOpacity={0.95}>
              <View style={styles.searchLeft}>
                <Text style={styles.searchIcon}>🔍</Text>
                <Text style={styles.searchPlaceholder}>Search city, area, property...</Text>
              </View>
              <View style={styles.searchFilter}>
                <Text style={styles.searchFilterIcon}>⚙️</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.locationRow} onPress={() => setShowLocationPicker(true)}>
              <Text style={styles.locationIcon}>{selectedCountry.flag}</Text>
              <Text style={styles.locationText} numberOfLines={1}>{selectedCountry.name}</Text>
              <Text style={styles.locationChevron}>▾</Text>
              <View style={styles.locationDivider} />
              <Text style={styles.locationRange}>{selectedCountry.currency}</Text>
            </TouchableOpacity>
          </SafeAreaView>
        </LinearGradient>

        {/* ── Quick Stats ── */}
        <View style={styles.statsRow}>
          {quickStats.map((s) => (
            <View key={s.label} style={[styles.statCard, Shadow.sm]}>
              <Text style={styles.statIcon}>{s.icon}</Text>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* ── Categories ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Browse by Type</Text>
            <Text style={styles.sectionSub2}>{filteredByCategory.length} properties in {selectedCountry.name}</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
            {HOME_CATEGORIES.map((cat) => (
              <CategoryCard
                key={cat.id}
                cat={cat}
                isActive={activeCategory === cat.id}
                count={getCategoryCount(cat.id)}
                onPress={() => setActiveCategory(cat.id as Category | 'all')}
              />
            ))}
          </ScrollView>

          {citiesWithData.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cityScroll}>
              <TouchableOpacity style={[styles.cityChip, !selectedCity && styles.cityChipActive]} onPress={() => setSelectedCity(null)} activeOpacity={0.8}>
                <Text style={[styles.cityChipText, !selectedCity && styles.cityChipTextActive]}>All Cities</Text>
              </TouchableOpacity>
              {citiesWithData.map(city => (
                <TouchableOpacity key={city} style={[styles.cityChip, selectedCity === city && styles.cityChipActive]} onPress={() => setSelectedCity(prev => prev === city ? null : city)} activeOpacity={0.8}>
                  <Text style={[styles.cityChipText, selectedCity === city && styles.cityChipTextActive]}>{city}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* ── Featured ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Featured Properties</Text>
              <Text style={styles.sectionSub}>
                {activeCategory === 'all' ? 'Hand-picked premium listings' : `Top ${HOME_CATEGORIES.find(c => c.id === activeCategory)?.label} picks`}
              </Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/(tabs)/search')}>
              <Text style={styles.seeAll}>See all →</Text>
            </TouchableOpacity>
          </View>
          {featuredProperties.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🏚️</Text>
              <Text style={styles.emptyText}>No featured listings in this category yet</Text>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.featuredScroll}>
              {featuredProperties.map((item) => (
                <View key={item.id} style={{ width: width - 64 }}>
                  <PropertyCardFeatured item={item} />
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        {/* ── Map Banner ── */}
        <TouchableOpacity style={[styles.mapBanner, Shadow.md]} onPress={() => router.push('/map')} activeOpacity={0.9}>
          <LinearGradient colors={['#0A84FF', '#0060CC']} style={styles.mapBannerGradient}>
            <View style={styles.mapBannerLeft}>
              <Text style={styles.mapBannerTitle}>🗺️ Explore on Map</Text>
              <Text style={styles.mapBannerSub}>
                {countryProperties.length > 0
                  ? `View ${countryProperties.length} propert${countryProperties.length === 1 ? 'y' : 'ies'} in ${selectedCountry.name}`
                  : 'Explore properties on the map'}
              </Text>
              <View style={styles.mapBannerBtn}><Text style={styles.mapBannerBtnText}>Open Map →</Text></View>
            </View>
            <Text style={styles.mapBannerEmoji}>🏙️</Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* ── Listings ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>{currentLabel.title}</Text>
              <Text style={styles.sectionSub}>{currentLabel.sub}</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/(tabs)/search')}>
              <Text style={styles.seeAll}>See all →</Text>
            </TouchableOpacity>
          </View>
          {loading ? (
            [1, 2].map((i) => <PropertyCardSkeleton key={i} />)
          ) : listingProperties.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🏠</Text>
              <Text style={styles.emptyText}>No listings found in this category</Text>
              <TouchableOpacity onPress={() => setActiveCategory('all')} style={styles.emptyBtn}>
                <Text style={styles.emptyBtnText}>View All Properties</Text>
              </TouchableOpacity>
            </View>
          ) : (
            listingProperties.map((item) => <PropertyCard key={item.id} item={item} />)
          )}
        </View>

        {/* ── Top Agents Banner ── */}
        <TouchableOpacity style={[styles.agentBanner, Shadow.sm]} onPress={() => router.push('/(tabs)/search')} activeOpacity={0.9}>
          {agentInitials.length > 0 && (
            <View style={styles.agentBannerAvatars}>
              {agentInitials.map((inits, i) => (
                <View key={i} style={[styles.agentBannerAvatar, { marginLeft: i > 0 ? -12 : 0, zIndex: 3 - i }]}>
                  <Text style={styles.agentBannerAvatarText}>{inits}</Text>
                </View>
              ))}
            </View>
          )}
          <View style={styles.agentBannerText}>
            <Text style={styles.agentBannerTitle}>Connect with Top Agents</Text>
            <Text style={styles.agentBannerSub}>
              {quickStats[2].value !== '—' && quickStats[2].value !== '0'
                ? `${quickStats[2].value} agent${Number(quickStats[2].value) === 1 ? '' : 's'} ready to help`
                : 'Verified agents ready to help'}
            </Text>
          </View>
          <Text style={styles.agentBannerArrow}>→</Text>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </Animated.ScrollView>

      {/* ── Country Picker Modal ── */}
      <Modal visible={showLocationPicker} transparent animationType="slide">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowLocationPicker(false)} />
        <View style={styles.locationModal}>
          <View style={styles.locationModalHandle} />
          <Text style={styles.locationModalTitle}>🌍 Select Country</Text>
          <Text style={styles.locationModalSub}>Only countries with active listings are shown</Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            {LISTING_COUNTRIES.map((country) => (
              <TouchableOpacity
                key={country.code}
                style={[styles.cityItem, selectedCountry.code === country.code && styles.cityItemActive]}
                onPress={() => { selectCountry(country); setShowLocationPicker(false); }}
                activeOpacity={0.8}>
                <View style={styles.cityItemLeft}>
                  <Text style={styles.cityItemIcon}>{country.flag}</Text>
                  <View>
                    <Text style={[styles.cityItemName, selectedCountry.code === country.code && styles.cityItemNameActive]}>{country.name}</Text>
                    <Text style={styles.cityItemRange}>{country.currency} · {country.code}</Text>
                  </View>
                </View>
                {selectedCountry.code === country.code && <Text style={styles.cityItemCheck}>✓</Text>}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
