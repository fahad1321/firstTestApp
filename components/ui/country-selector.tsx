import { Colors, Radius, Spacing } from '@/constants/colors';
import { COUNTRIES, type Country } from '@/constants/global/countries';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

interface CountrySelectorProps {
  value:       string;           // selected country code
  onChange:    (country: Country) => void;
  showPhone?:  boolean;          // show phone code instead of country name
  placeholder?: string;
}

export function CountrySelector({
  value, onChange, showPhone = false, placeholder = 'Select country',
}: CountrySelectorProps) {
  const [open, setOpen]     = useState(false);
  const [query, setQuery]   = useState('');

  const selected = COUNTRIES.find(c => c.code === value);

  const filtered = useMemo(() => {
    if (!query.trim()) return COUNTRIES;
    const q = query.toLowerCase();
    return COUNTRIES.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      c.phoneCode.includes(q)
    );
  }, [query]);

  return (
    <>
      {/* ── Trigger button ── */}
      <TouchableOpacity
        style={styles.trigger}
        onPress={() => setOpen(true)}
        activeOpacity={0.8}>
        {selected ? (
          <View style={styles.triggerInner}>
            <Text style={styles.flag}>{selected.flag}</Text>
            <Text style={styles.triggerText} numberOfLines={1}>
              {showPhone ? selected.phoneCode : selected.name}
            </Text>
            <Text style={styles.chevron}>▾</Text>
          </View>
        ) : (
          <Text style={styles.placeholder}>{placeholder}</Text>
        )}
      </TouchableOpacity>

      {/* ── Modal picker ── */}
      <Modal visible={open} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            {/* Handle */}
            <View style={styles.handle} />

            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Select Country</Text>
              <TouchableOpacity onPress={() => { setOpen(false); setQuery(''); }}>
                <Text style={styles.closeBtn}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Search */}
            <View style={styles.searchWrap}>
              <Text style={styles.searchIcon}>🔍</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Search country or code..."
                placeholderTextColor={Colors.textLight}
                value={query}
                onChangeText={setQuery}
                autoCapitalize="none"
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery('')}>
                  <Text style={styles.clearBtn}>✕</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* List */}
            <FlatList
              data={filtered}
              keyExtractor={item => item.code}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const isSelected = item.code === value;
                return (
                  <TouchableOpacity
                    style={[styles.item, isSelected && styles.itemSelected]}
                    onPress={() => { onChange(item); setOpen(false); setQuery(''); }}
                    activeOpacity={0.75}>
                    <Text style={styles.itemFlag}>{item.flag}</Text>
                    <View style={styles.itemInfo}>
                      <Text style={[styles.itemName, isSelected && styles.itemNameSelected]}
                        numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.itemCode}>{item.code} · {item.phoneCode}</Text>
                    </View>
                    <Text style={styles.itemCurrency}>{item.currency}</Text>
                    {isSelected && <Text style={styles.checkmark}>✓</Text>}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <Text style={styles.emptyText}>No countries found</Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

// ── Phone input with country code ─────────────────────────────────────────────
interface PhoneInputProps {
  countryCode:    string;
  onCountryChange: (country: Country) => void;
  phone:          string;
  onPhoneChange:  (phone: string) => void;
  error?:         string;
}

export function PhoneInput({
  countryCode, onCountryChange, phone, onPhoneChange, error,
}: PhoneInputProps) {
  const country = COUNTRIES.find(c => c.code === countryCode);

  return (
    <View>
      <View style={[phoneStyles.wrap, !!error && phoneStyles.wrapError]}>
        {/* Country code picker */}
        <CountrySelector
          value={countryCode}
          onChange={onCountryChange}
          showPhone
        />
        <View style={phoneStyles.divider} />
        {/* Phone number input */}
        <TextInput
          style={phoneStyles.input}
          placeholder="Phone number"
          placeholderTextColor={Colors.textLight}
          value={phone}
          onChangeText={onPhoneChange}
          keyboardType="phone-pad"
        />
      </View>
      {error ? <Text style={phoneStyles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: Radius.md, paddingHorizontal: 14, paddingVertical: 12,
    backgroundColor: '#F8FAFC',
  },
  triggerInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flag:         { fontSize: 20 },
  triggerText:  { flex: 1, fontSize: 15, color: Colors.text, fontWeight: '500' },
  chevron:      { fontSize: 12, color: Colors.textLight },
  placeholder:  { fontSize: 15, color: Colors.textLight },

  overlay: {
    flex: 1, backgroundColor: 'rgba(15,23,42,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    maxHeight: '85%' as any,
    paddingBottom: 32,
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center', marginTop: 12, marginBottom: 8,
  },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: Colors.text },
  closeBtn:    { fontSize: 18, color: Colors.textSub, padding: 4 },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginHorizontal: Spacing.md, marginVertical: 12,
    backgroundColor: Colors.borderLight, borderRadius: Radius.lg,
    paddingHorizontal: 14, paddingVertical: 10,
  },
  searchIcon:  { fontSize: 16 },
  searchInput: { flex: 1, fontSize: 15, color: Colors.text },
  clearBtn:    { fontSize: 14, color: Colors.textLight, padding: 2 },

  item: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: Spacing.md, paddingVertical: 13,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
  },
  itemSelected:     { backgroundColor: Colors.primaryGhost },
  itemFlag:         { fontSize: 24 },
  itemInfo:         { flex: 1, minWidth: 0 },
  itemName:         { fontSize: 15, fontWeight: '600', color: Colors.text },
  itemNameSelected: { color: Colors.primary, fontWeight: '800' },
  itemCode:         { fontSize: 12, color: Colors.textSub, marginTop: 1 },
  itemCurrency:     { fontSize: 12, color: Colors.textLight, fontWeight: '600' },
  checkmark:        { fontSize: 16, color: Colors.primary, fontWeight: '800' },

  empty:     { alignItems: 'center', paddingVertical: 32 },
  emptyText: { fontSize: 14, color: Colors.textSub },
});

const phoneStyles = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: Radius.md, backgroundColor: '#F8FAFC',
    overflow: 'hidden',
  },
  wrapError: { borderColor: Colors.danger },
  divider:   { width: 1, height: 40, backgroundColor: Colors.border },
  input:     { flex: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: Colors.text },
  error:     { fontSize: 12, color: Colors.danger, marginTop: 4, marginLeft: 4 },
});
