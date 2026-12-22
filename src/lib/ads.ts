export const adsenseClient = import.meta.env["VITE_ADSENSE_CLIENT_ID"]?.trim() ?? "";
export const adsenseListSlot = import.meta.env["VITE_ADSENSE_LIST_SLOT_ID"]?.trim() ?? "";

export function adsenseConfigReady(client: string, slot: string): boolean {
  return /^ca-pub-\d{10,20}$/.test(client.trim()) && /^\d{5,20}$/.test(slot.trim());
}

export const adsenseConfigured = adsenseConfigReady(adsenseClient, adsenseListSlot);
