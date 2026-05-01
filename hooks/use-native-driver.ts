import { Platform } from 'react-native';

/**
 * Returns true on Android/iOS (native driver supported)
 * Returns false on web (native driver not available)
 *
 * Usage:
 *   Animated.timing(anim, { toValue: 1, useNativeDriver: nativeDriver() })
 */
export const nativeDriver = (): boolean => Platform.OS !== 'web';
