import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Types ────────────────────────────────────────────────────────────────────

export type SecurityEventType =
  | 'login_failure'        // wrong password / email on user login
  | 'otp_failure'          // wrong OTP code entered
  | 'blocked_access'       // blocked user attempted login
  | 'admin_login_failure'  // wrong admin credentials
  | 'admin_login_success'  // successful admin login (for audit trail)
  | 'login_success';       // successful user login (for audit trail)

export interface SecurityEvent {
  id:        string;
  type:      SecurityEventType;
  actor:     string;   // phone, email, or 'unknown'
  detail:    string;   // human-readable description
  createdAt: string;   // ISO timestamp
}

// ─── Storage ──────────────────────────────────────────────────────────────────

const KEY      = 'security_log';
const MAX_LOGS = 200;   // cap to prevent unbounded growth

function makeId(): string {
  return 'sec_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

async function readAll(): Promise<SecurityEvent[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SecurityEvent[]) : [];
  } catch { return []; }
}

async function writeAll(events: SecurityEvent[]): Promise<void> {
  // Keep only the most recent MAX_LOGS entries
  const trimmed = events.slice(0, MAX_LOGS);
  await AsyncStorage.setItem(KEY, JSON.stringify(trimmed));
}

// ─── SecurityLogStore ─────────────────────────────────────────────────────────

export const SecurityLogStore = {

  async log(type: SecurityEventType, actor: string, detail: string): Promise<void> {
    const event: SecurityEvent = {
      id:        makeId(),
      type,
      actor,
      detail,
      createdAt: new Date().toISOString(),
    };
    const all = await readAll();
    all.unshift(event);
    await writeAll(all);
  },

  async getAll(): Promise<SecurityEvent[]> {
    return readAll();
  },

  // Count events of a given type within the last N hours
  async countRecent(type: SecurityEventType, withinHours = 24): Promise<number> {
    const all    = await readAll();
    const cutoff = Date.now() - withinHours * 60 * 60 * 1000;
    return all.filter(e => e.type === type && new Date(e.createdAt).getTime() >= cutoff).length;
  },

  // Count unique actors that triggered a given event type within the last N hours
  async countUniqueActors(type: SecurityEventType, withinHours = 24): Promise<number> {
    const all    = await readAll();
    const cutoff = Date.now() - withinHours * 60 * 60 * 1000;
    const actors = new Set(
      all
        .filter(e => e.type === type && new Date(e.createdAt).getTime() >= cutoff)
        .map(e => e.actor)
    );
    return actors.size;
  },

  async clear(): Promise<void> {
    await AsyncStorage.removeItem(KEY);
  },
};
