import AsyncStorage from '@react-native-async-storage/async-storage';
import { NotificationStore } from './notification-store';

export type VerificationStepId     = 'phone' | 'email' | 'cnic' | 'premium';
export type VerificationStepStatus = 'completed' | 'pending' | 'locked' | 'reviewing' | 'rejected';

export interface VerificationStep {
  id:          VerificationStepId;
  label:       string;
  sublabel:    string;
  status:      VerificationStepStatus;
  doneDate?:   string;
  documentUri?: string;   // local URI of uploaded doc
  rejectedReason?: string;
}

export interface VerificationState {
  steps:          VerificationStep[];
  completedCount: number;
  totalCount:     number;
  progressPct:    number;
  trustLevel:     'basic' | 'advanced' | 'premium' | 'trusted';
}

const KEY = (userId?: string) => userId ? `user_verification_state_${userId}` : 'user_verification_state';

const DEFAULT_STEPS: VerificationStep[] = [
  { id: 'phone',   label: 'Phone Verified',      sublabel: 'Pending',  status: 'pending'  },
  { id: 'email',   label: 'Email Verified',       sublabel: 'Pending',  status: 'pending'  },
  { id: 'cnic',    label: 'CNIC Verification',    sublabel: 'Locked',   status: 'locked'   },
  { id: 'premium', label: 'Premium Verification', sublabel: 'Locked',   status: 'locked'   },
];

function computeState(steps: VerificationStep[]): VerificationState {
  const completed = steps.filter(s => s.status === 'completed').length;
  const total     = steps.length;
  const pct       = Math.round((completed / total) * 100);
  const doneIds   = steps.filter(s => s.status === 'completed').map(s => s.id);
  let trustLevel: VerificationState['trustLevel'] = 'basic';
  if (doneIds.includes('premium'))    trustLevel = 'trusted';
  else if (doneIds.includes('cnic'))  trustLevel = 'advanced';
  else if (doneIds.includes('email')) trustLevel = 'basic';
  return { steps, completedCount: completed, totalCount: total, progressPct: pct, trustLevel };
}

// Steps that are 'reviewing' or 'rejected' should NOT unlock the next step
function unlockNextSafe(steps: VerificationStep[]): VerificationStep[] {
  const result = [...steps];
  for (let i = 0; i < result.length - 1; i++) {
    if (result[i].status === 'completed' && result[i + 1].status === 'locked') {
      result[i + 1] = { ...result[i + 1], status: 'pending', sublabel: 'Ready to verify' };
    }
  }
  return result;
}

export const VerificationStore = {

  async get(userId?: string): Promise<VerificationState> {
    try {
      const raw   = await AsyncStorage.getItem(KEY(userId));
      const steps = raw ? JSON.parse(raw) as VerificationStep[] : DEFAULT_STEPS;
      return computeState(steps);
    } catch {
      return computeState(DEFAULT_STEPS);
    }
  },

  // User submits a document — moves to 'reviewing'
  async submitWithDocument(stepId: VerificationStepId, documentUri: string, userId?: string): Promise<VerificationState> {
    const state = await VerificationStore.get(userId);
    const steps = state.steps.map(s =>
      s.id === stepId && s.status !== 'completed'
        ? { ...s, status: 'reviewing' as const, sublabel: 'Under Review', documentUri, rejectedReason: undefined }
        : s
    );
    await AsyncStorage.setItem(KEY(userId), JSON.stringify(steps));
    const stepLabel = state.steps.find(s => s.id === stepId)?.label ?? stepId;
    await NotificationStore.onVerificationUpdate({ stepId, stepLabel, status: 'pending' });
    return computeState(steps);
  },

  // Legacy — kept for backward compat (no document URI)
  async submitStep(stepId: VerificationStepId, userId?: string): Promise<VerificationState> {
    return VerificationStore.submitWithDocument(stepId, '', userId);
  },

  // Admin approves a step → completed, unlocks next
  async approveStep(stepId: VerificationStepId, userId?: string): Promise<VerificationState> {
    const state = await VerificationStore.get(userId);
    const steps = state.steps.map(s =>
      s.id === stepId
        ? { ...s, status: 'completed' as const, sublabel: 'Verified', doneDate: new Date().toISOString(), rejectedReason: undefined }
        : s
    );
    const updated = unlockNextSafe(steps);
    await AsyncStorage.setItem(KEY(userId), JSON.stringify(updated));
    const stepLabel = state.steps.find(s => s.id === stepId)?.label ?? stepId;
    await NotificationStore.onVerificationUpdate({ stepId, stepLabel, status: 'completed' });
    return computeState(updated);
  },

  // Admin rejects a step → back to 'rejected' so user can re-upload
  async rejectStep(stepId: VerificationStepId, reason: string, userId?: string): Promise<VerificationState> {
    const state = await VerificationStore.get(userId);
    const steps = state.steps.map(s =>
      s.id === stepId
        ? { ...s, status: 'rejected' as const, sublabel: 'Rejected', rejectedReason: reason }
        : s
    );
    await AsyncStorage.setItem(KEY(userId), JSON.stringify(steps));
    return computeState(steps);
  },

  // Mark completed directly (phone/email auto-verify)
  async completeStep(stepId: VerificationStepId, userId?: string): Promise<VerificationState> {
    const state = await VerificationStore.get(userId);
    const steps = state.steps.map(s =>
      s.id === stepId
        ? { ...s, status: 'completed' as const, sublabel: 'Verified', doneDate: new Date().toISOString() }
        : s
    );
    const updated = unlockNextSafe(steps);
    await AsyncStorage.setItem(KEY(userId), JSON.stringify(updated));
    const stepLabel = state.steps.find(s => s.id === stepId)?.label ?? stepId;
    await NotificationStore.onVerificationUpdate({ stepId, stepLabel, status: 'completed' });
    return computeState(updated);
  },

  async reset(userId?: string): Promise<void> {
    await AsyncStorage.removeItem(KEY(userId));
  },
};
