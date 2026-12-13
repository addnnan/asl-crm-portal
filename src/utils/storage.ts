const STORAGE_PREFIX = "clearsight_travel_crm_v1_";

export const STORAGE_KEYS = {
  AUTH_USER: `${STORAGE_PREFIX}auth_user`,
  REMEMBER_EMAIL: `${STORAGE_PREFIX}remember_email`,
  LEADS: `${STORAGE_PREFIX}leads`,
  CUSTOMERS: `${STORAGE_PREFIX}customers`,
  ITINERARIES: `${STORAGE_PREFIX}itineraries`,
  SUPPLIERS: `${STORAGE_PREFIX}suppliers`,
  HOTELS: `${STORAGE_PREFIX}hotels`,
  PACKAGES: `${STORAGE_PREFIX}packages`,
  QUOTATIONS: `${STORAGE_PREFIX}quotations`,
  BOOKINGS: `${STORAGE_PREFIX}bookings`,
  VOUCHERS: `${STORAGE_PREFIX}vouchers`,
  INVOICES: `${STORAGE_PREFIX}invoices`,
  TASKS: `${STORAGE_PREFIX}tasks`,
  CAMPAIGNS: `${STORAGE_PREFIX}campaigns`,
  CONVERSATIONS: `${STORAGE_PREFIX}conversations`,
  WHATSAPP_TEMPLATES: `${STORAGE_PREFIX}whatsapp_templates`,
  WHATSAPP_REMINDERS: `${STORAGE_PREFIX}whatsapp_reminders`,
  AUDIT_LOGS: `${STORAGE_PREFIX}audit_logs`,
  TEAM: `${STORAGE_PREFIX}team`,
  SETTINGS: `${STORAGE_PREFIX}settings`,
} as const;

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in prototype mode
  }
}

export function removeFromStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore errors
  }
}

export function clearCrmDataStorage(): void {
  Object.values(STORAGE_KEYS).forEach((key) => {
    if (key !== STORAGE_KEYS.AUTH_USER && key !== STORAGE_KEYS.REMEMBER_EMAIL) {
      removeFromStorage(key);
    }
  });
}
