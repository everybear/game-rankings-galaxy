const defaultAdsenseClient = "ca-pub-4231958661792144";
const defaultAdsenseListSlot = "3531815076";

export const adsenseClient = import.meta.env["VITE_ADSENSE_CLIENT_ID"]?.trim() || defaultAdsenseClient;
export const adsenseListSlot = import.meta.env["VITE_ADSENSE_LIST_SLOT_ID"]?.trim() || defaultAdsenseListSlot;

export function adsenseConfigReady(client: string, slot: string): boolean {
  return /^ca-pub-\d{10,20}$/.test(client.trim()) && /^\d{5,20}$/.test(slot.trim());
}

export const adsenseConfigured = adsenseConfigReady(adsenseClient, adsenseListSlot);
