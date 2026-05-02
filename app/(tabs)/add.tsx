import { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StatusBar, Image, Alert, ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Shadow, Spacing } from '@/constants/colors';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { propertyService } from '@/services';
import { uploadImages } from '@/services/image-upload-service';
import { UserStore } from '@/constants/user-store';
import { COUNTRIES } from '@/constants/global/countries';
import { addStyles as styles } from '@/styles/add.styles';

const STEPS    = ['Basic Info', 'Details', 'Photos'];
const TYPES    = ['buy', 'rent', 'commercial', 'plots', 'new'] as const;
const TYPE_LABELS: Record<string, string> = {
  buy: 'For Sale', rent: 'For Rent', commercial: 'Commercial', plots: 'Plot/Land', new: 'New Build',
};

function StepIndicator({ current }: { current: number }) {
  return (
    <View style={styles.stepRow}>
      {STEPS.map((label, i) => (
        <View key={i} style={styles.stepItem}>
          <View style={[
            styles.stepCircle,
            i <= current && styles.stepCircleActive,
            i < current  && styles.stepCircleDone,
          ]}>
            {i < current
              ? <Text style={styles.stepCheck}>✓</Text>
              : <Text style={[styles.stepNum, i === current && styles.stepNumActive]}>{i + 1}</Text>
            }
          </View>
          <Text style={[styles.stepLabel, i === current && styles.stepLabelActive]}>{label}</Text>
          {i < STEPS.length - 1 && (
            <View style={[styles.stepLine, i < current && styles.stepLineActive]} />
          )}
        </View>
      ))}
    </View>
  );
}

export default function AddPropertyScreen() {
  const [step,       setStep]       = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted,  setSubmitted]  = useState(false);
  const [error,      setError]      = useState('');
  const [images,     setImages]     = useState<string[]>([]);
  const [uploading,  setUploading]  = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [form, setForm] = useState({
    title:       '',
    price:       '',
    location:    '',
    city:        '',
    countryCode: 'US',
    category:    'buy' as typeof TYPES[number],
    description: '',
    beds:        '',
    baths:       '',
    sqft:        '',
  });

  const set = (key: string) => (val: string) =>
    setForm(f => ({ ...f, [key]: val }));

  const selectedCountry = COUNTRIES.find(c => c.code === form.countryCode) ?? COUNTRIES[0];

  async function requestPermission(): Promise<boolean> {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please allow access to your photo library in Settings to upload property photos.', [{ text: 'OK' }]);
      return false;
    }
    return true;
  }

  async function pickCoverPhoto() {
    if (!(await requestPermission())) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [16, 9], quality: 0.85 });
    if (result.canceled || !result.assets[0]) return;
    setImages(prev => { const next = [...prev]; next[0] = result.assets[0].uri; return next; });
  }

  async function pickMorePhotos() {
    if (images.length >= 10) { Alert.alert('Limit reached', 'You can upload a maximum of 10 photos.'); return; }
    if (!(await requestPermission())) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 10 - images.length, quality: 0.85 });
    if (result.canceled || !result.assets.length) return;
    setImages(prev => [...prev, ...result.assets.map(a => a.uri)].slice(0, 10));
  }

  function removePhoto(index: number) {
    setImages(prev => prev.filter((_, i) => i !== index));
  }

  const handleNext = async () => {
    if (step < 2) { setStep(step + 1); return; }
    if (!form.title.trim() || !form.price.trim() || !form.location.trim()) {
      setError('Please fill in title, price and location.'); return;
    }
    setSubmitting(true); setError('');
    try {
      setUploading(true);
      const uploadedUrls = await uploadImages(images, (done, total) => setUploadProgress(done / total));
      setUploading(false);
      const user = await UserStore.get();
      const res = await propertyService.addProperty({
        title: form.title.trim(), price: form.price.trim(),
        priceUSD: parseFloat(form.price.replace(/[^0-9.]/g, '')) || 0,
        currency: selectedCountry.currency, address: form.location.trim(),
        city: form.city.trim() || form.location.trim(), countryCode: form.countryCode,
        countryName: selectedCountry.name, flag: selectedCountry.flag,
        category: form.category, beds: parseInt(form.beds) || 0,
        baths: parseInt(form.baths) || 0, sqft: parseInt(form.sqft) || 0,
        description: form.description.trim(), ownerId: user.id || 'guest',
        ownerName: user.name || 'User', images: uploadedUrls, image: uploadedUrls[0] ?? '',
      });
      if (res.error) { setError(res.error); setSubmitting(false); return; }
      setSubmitted(true);
    } catch {
      setUploading(false); setError('Failed to submit. Please try again.');
    }
    setSubmitting(false);
  };

  if (submitted) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.successContainer}>
          <View style={styles.successIcon}><Text style={{ fontSize: 52 }}>🕒</Text></View>
          <Text style={styles.successTitle}>Submitted for Review</Text>
          <Text style={styles.successSub}>
            Your property has been saved with status{' '}
            <Text style={styles.pendingBadge}>Pending</Text>.{'\n\n'}
            Our admin team will review and approve it shortly. You will be notified once it goes live.
          </Text>
          <View style={styles.stepsCard}>
            {[
              { icon: '✅', text: 'Property saved as Pending' },
              { icon: '👁️', text: 'Admin reviews your listing' },
              { icon: '🚀', text: 'Approved → visible to all users' },
            ].map((s, i) => (
              <View key={i} style={styles.stepCardRow}>
                <Text style={styles.stepCardIcon}>{s.icon}</Text>
                <Text style={styles.stepCardText}>{s.text}</Text>
              </View>
            ))}
          </View>
          <Button label="Back to Home" onPress={() => router.replace('/(tabs)')} style={{ marginTop: Spacing.xl, width: '100%' }} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.bg} />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>List a Property</Text>
        <Text style={styles.headerSub}>Step {step + 1} of {STEPS.length}</Text>
      </View>
      <StepIndicator current={step} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {step === 0 && (
          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>Basic Information</Text>
            <Input label="Property Title" placeholder="e.g. Modern 3-Bedroom Villa" value={form.title} onChangeText={set('title')} leftIcon={<Text>🏠</Text>} />
            <Input label="Asking Price" placeholder="e.g. 450000" keyboardType="numeric" value={form.price} onChangeText={set('price')} leftIcon={<Text>💰</Text>} />
            <Input label="Full Address / Area" placeholder="Street, Area, District" value={form.location} onChangeText={set('location')} leftIcon={<Text>📍</Text>} />
            <Input label="City" placeholder="e.g. Dubai, London, Lahore" value={form.city} onChangeText={set('city')} leftIcon={<Text>🏙️</Text>} />
            <Text style={styles.fieldLabel}>Country</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipGrid}>
              {COUNTRIES.slice(0, 12).map(c => (
                <TouchableOpacity key={c.code} style={[styles.chip, form.countryCode === c.code && styles.chipActive]} onPress={() => setForm(f => ({ ...f, countryCode: c.code }))}>
                  <Text style={styles.chipText}>{c.flag} {c.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={styles.fieldLabel}>Listing Type</Text>
            <View style={styles.chipGrid}>
              {TYPES.map(t => (
                <TouchableOpacity key={t} style={[styles.chip, form.category === t && styles.chipActive]} onPress={() => setForm(f => ({ ...f, category: t }))}>
                  <Text style={[styles.chipText, form.category === t && styles.chipTextActive]}>{TYPE_LABELS[t]}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {step === 1 && (
          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>Property Details</Text>
            <View style={styles.row}>
              <View style={{ flex: 1 }}><Input label="Bedrooms" placeholder="e.g. 3" keyboardType="numeric" value={form.beds} onChangeText={set('beds')} leftIcon={<Text>🛏</Text>} /></View>
              <View style={{ flex: 1 }}><Input label="Bathrooms" placeholder="e.g. 2" keyboardType="numeric" value={form.baths} onChangeText={set('baths')} leftIcon={<Text>🚿</Text>} /></View>
            </View>
            <Input label="Area (sqft)" placeholder="e.g. 1800" keyboardType="numeric" value={form.sqft} onChangeText={set('sqft')} leftIcon={<Text>📐</Text>} />
            <Input label="Description" placeholder="Describe the property, amenities, nearby facilities..." value={form.description} onChangeText={set('description')} multiline numberOfLines={5} style={{ height: 120, textAlignVertical: 'top', paddingTop: 12 }} />
          </View>
        )}

        {step === 2 && (
          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>Upload Photos</Text>
            <Text style={styles.uploadHint}>
              {images.length === 0 ? 'Add up to 10 photos. First photo will be the cover.' : `${images.length} / 10 photo${images.length !== 1 ? 's' : ''} selected`}
            </Text>
            {images[0] ? (
              <View style={styles.coverWrap}>
                <Image source={{ uri: images[0] }} style={styles.coverImage} resizeMode="cover" />
                <View style={styles.coverBadge}><Text style={styles.coverBadgeText}>Cover</Text></View>
                <TouchableOpacity style={styles.removeBtn} onPress={() => removePhoto(0)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={styles.removeBtnText}>✕</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.changeCoverBtn} onPress={pickCoverPhoto}>
                  <Text style={styles.changeCoverText}>Change cover</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.uploadMain} onPress={pickCoverPhoto} activeOpacity={0.75}>
                <Text style={styles.uploadIcon}>📷</Text>
                <Text style={styles.uploadLabel}>Add Cover Photo</Text>
                <Text style={styles.uploadSub}>Tap to choose from library</Text>
              </TouchableOpacity>
            )}
            {images.length > 0 && (
              <View style={styles.thumbGrid}>
                {images.slice(1).map((uri, i) => (
                  <View key={uri + i} style={styles.thumbWrap}>
                    <Image source={{ uri }} style={styles.thumbImage} resizeMode="cover" />
                    <TouchableOpacity style={styles.thumbRemove} onPress={() => removePhoto(i + 1)} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                      <Text style={styles.thumbRemoveText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}
                {images.length < 10 && (
                  <TouchableOpacity style={styles.thumbAdd} onPress={pickMorePhotos} activeOpacity={0.75}>
                    <Text style={styles.thumbAddIcon}>+</Text>
                    <Text style={styles.thumbAddLabel}>Add more</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
            {images.length === 1 && (
              <TouchableOpacity style={styles.addMoreBtn} onPress={pickMorePhotos} activeOpacity={0.8}>
                <Text style={styles.addMoreIcon}>🖼️</Text>
                <Text style={styles.addMoreText}>Add more photos (optional)</Text>
              </TouchableOpacity>
            )}
            {uploading && (
              <View style={styles.progressWrap}>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${Math.round(uploadProgress * 100)}%` }]} />
                </View>
                <View style={styles.progressRow}>
                  <ActivityIndicator size="small" color={Colors.primary} />
                  <Text style={styles.progressText}>Uploading photos... {Math.round(uploadProgress * 100)}%</Text>
                </View>
              </View>
            )}
            <View style={[styles.pendingNotice, Shadow.sm]}>
              <Text style={styles.pendingNoticeIcon}>🕒</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.pendingNoticeTitle}>Listing goes to Admin Review</Text>
                <Text style={styles.pendingNoticeText}>
                  After submission your property will be marked as{' '}
                  <Text style={{ fontWeight: '800', color: '#D97706' }}>Pending</Text>.
                  {' '}Admin must approve it before it appears publicly.
                </Text>
              </View>
            </View>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
          </View>
        )}

      </ScrollView>
      <View style={styles.footer}>
        {step > 0 && <Button label="Back" variant="outline" fullWidth={false} style={{ flex: 1 }} onPress={() => setStep(step - 1)} />}
        <Button
          label={uploading ? `Uploading ${Math.round(uploadProgress * 100)}%...` : submitting ? 'Submitting...' : step === 2 ? '🚀  Submit for Review' : 'Continue →'}
          fullWidth={false}
          style={{ flex: step > 0 ? 2 : 1 }}
          onPress={handleNext}
          disabled={submitting || uploading}
        />
      </View>
    </SafeAreaView>
  );
}
