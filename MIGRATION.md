# PropDeal — AsyncStorage → Production Backend Migration Plan

## Phase 1: Backend Setup (Week 1)

### 1.1 Deploy the Node.js backend
```bash
cd backend
npm install express firebase-admin stripe dotenv cors helmet
npm install -D typescript @types/express @types/node ts-node-dev
npx tsc --init
```

Create `backend/.env`:
```
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_MONTHLY=price_...
STRIPE_PRICE_ANNUAL=price_...
APP_SCHEME=propreitydeal
PORT=3000
ALLOWED_ORIGINS=https://propdeal.app
```

### 1.2 Set Firebase custom claims for existing admins
```bash
# One-time: grant superadmin role to your admin UID
curl -X POST https://your-backend.com/api/admin/set-claim \
  -H "Authorization: Bearer <superadmin-firebase-token>" \
  -H "Content-Type: application/json" \
  -d '{"targetUid": "ADMIN_UID", "role": "superadmin"}'
```

### 1.3 Register Stripe webhook
In Stripe Dashboard → Webhooks → Add endpoint:
- URL: `https://your-backend.com/webhooks/stripe`
- Events: `checkout.session.completed`, `invoice.payment_succeeded`,
  `invoice.payment_failed`, `customer.subscription.deleted`,
  `customer.subscription.updated`

---

## Phase 2: Data Migration (Week 2)

### 2.1 Migrate users from AsyncStorage → Firestore
Run this one-time migration script on first app launch after update:

```typescript
// services/migration/migrateUsers.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '@/services/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';

export async function migrateUserToFirestore(): Promise<void> {
  const raw = await AsyncStorage.getItem('app_user');
  if (!raw) return;

  const user = JSON.parse(raw);
  if (!user.id) return;

  // Check if already migrated
  const snap = await getDoc(doc(db!, 'users', user.id));
  if (snap.exists()) return;

  // Write to Firestore — isPremium is NOT migrated from AsyncStorage
  // It will be set by the Stripe webhook on next payment
  await setDoc(doc(db!, 'users', user.id), {
    ...user,
    isPremium:  false,   // reset — must be re-verified via Stripe
    updatedAt:  new Date().toISOString(),
  });

  // Clear old AsyncStorage key
  await AsyncStorage.removeItem('app_user');
}
```

### 2.2 Migrate properties from AsyncStorage → Firestore
```typescript
// services/migration/migrateProperties.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '@/services/firebase';
import { collection, writeBatch, doc } from 'firebase/firestore';

export async function migratePropertiesToFirestore(): Promise<void> {
  const raw = await AsyncStorage.getItem('user_submitted_properties_v2');
  if (!raw) return;

  const properties = JSON.parse(raw);
  if (!properties.length) return;

  const batch = writeBatch(db!);
  const now   = new Date().toISOString();
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + 30);

  properties.forEach((p: any) => {
    batch.set(doc(collection(db!, 'properties'), p.id), {
      ...p,
      expiresAt: expiry.toISOString(),
      autoRenew: false,
      updatedAt: now,
    });
  });

  await batch.commit();
  await AsyncStorage.removeItem('user_submitted_properties_v2');
}
```

### 2.3 Migrate verifications → Firestore
```typescript
// services/migration/migrateVerifications.ts
// Reset all verification states — users must re-verify through the backend
// This is intentional: AsyncStorage verification was not trustworthy
export async function resetVerifications(): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  const verifyKeys = keys.filter(k => k.startsWith('user_verification_state'));
  await AsyncStorage.multiRemove(verifyKeys);
}
```

---

## Phase 3: Mobile App Updates (Week 3)

### 3.1 Update app.config.js
```javascript
extra: {
  ...existing,
  backend: 'firebase',   // switches DI container to Firebase repositories
  apiBaseUrl: 'https://your-backend.com/api',
}
```

### 3.2 Replace VerificationStore calls
Before:
```typescript
await VerificationStore.completeStep('cnic', userId);
```
After:
```typescript
// POST to backend — backend writes to Firestore and notifies admin
await fetch(`${Config.api.baseUrl}/verifications/submit`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify({ stepId: 'cnic', documentUrl: cloudinaryUrl }),
});
```

### 3.3 Replace chat polling with useConversation hook
Before:
```typescript
ChatService.startPolling(convId, myId, otherId, role, onUpdate);
```
After:
```typescript
const { messages, sendMessage } = useConversation(myId, otherId, myRole, myName);
```

### 3.4 Replace exchange rate static fallback
The `ExchangeRateService` already reads from the CDN. After migration, update
it to read from Firestore `exchangeRates/latest` first (set by Cloud Function),
falling back to the CDN only if Firestore is unavailable.

---

## Phase 4: Remove Mock Flags (Week 4)

### 4.1 Remove from api-client.ts
Delete `USE_MOCK`, `USE_FIRESTORE`, `USE_REST` flags entirely.
The DI container (`src/infrastructure/container.ts`) is the only place
that selects the backend.

### 4.2 Remove from .env.example
```diff
- USE_MOCK=true
- USE_FIRESTORE=false
+ EXPO_PUBLIC_BACKEND=firebase
```

### 4.3 Delete mock stores
After confirming all data is in Firestore:
- `constants/property-store.ts`   → delete
- `constants/user-store.ts`       → delete (keep only for session cache)
- `constants/verification-store.ts` → delete
- `constants/deal-store.ts`       → delete
- `services/property-service.ts`  → replace with Container.properties()
- `services/user-service.ts`      → replace with Container.users()

---

## Security Checklist

- [ ] `isPremium` is never written by the mobile client
- [ ] Stripe webhook signature is verified on every event
- [ ] Admin custom claims are set only via the backend `/admin/set-claim` route
- [ ] Firestore rules block client writes to `subscriptions`, `payments`, `invoices`
- [ ] All admin routes require `requireAdmin` or `requireSuperAdmin` middleware
- [ ] `verifyIdToken(token, true)` is used (checks token revocation)
- [ ] CNIC document URLs are Cloudinary HTTPS URLs, never local device URIs
- [ ] Exchange rates are fetched server-side by Cloud Function, not by the client
- [ ] Audit log is append-only and not readable by clients
