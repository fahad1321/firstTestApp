/**
 * store/index.ts
 *
 * Barrel for all stores.
 * AsyncStorage-backed stores live in constants/ (their canonical location).
 * Re-exported here so new code can import from '@/store' instead of '@/constants/...'.
 * Existing imports from constants/ continue to work unchanged.
 */

export { UserStore }          from '@/constants/user-store';
export { PropertyStore }      from '@/constants/property-store';
export { ChatStore }          from '@/constants/chat-store';
export { DealStore }          from '@/constants/deal-store';
export { NotificationStore }  from '@/constants/notification-store';
export { ReviewStore }        from '@/constants/review-store';
export { VerificationStore }  from '@/constants/verification-store';
export { SecurityLogStore }   from '@/constants/security-log-store';
export { GlobalStore }        from '@/constants/global/global-store';

// Zustand global UI store
export { useAppStore }        from './use-app-store';
