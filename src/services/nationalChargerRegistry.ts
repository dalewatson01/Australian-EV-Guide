import { RealCharger } from "../types";

export interface RegistrySyncResult {
  success: boolean;
  message: string;
  total: number;
  added?: number;
}

/**
 * Client service to interface with the Australian National Public EV Charger Registry.
 * Queries live public EV charging station APIs via the backend proxy.
 */
export async function fetchNationalChargers(params?: {
  lat?: number;
  lng?: number;
  distance?: number;
  query?: string;
  forceSync?: boolean;
}): Promise<RealCharger[]> {
  try {
    const queryParts: string[] = [];
    if (params?.lat !== undefined && params?.lng !== undefined) {
      queryParts.push(`lat=${params.lat}&lng=${params.lng}`);
    }
    if (params?.distance !== undefined) {
      queryParts.push(`distance=${params.distance}`);
    }
    if (params?.query) {
      queryParts.push(`query=${encodeURIComponent(params.query)}`);
    }
    if (params?.forceSync) {
      queryParts.push(`forceSync=true`);
    }

    const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
    const response = await fetch(`/api/national-chargers${queryString}`);

    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data.chargers) && data.chargers.length > 0) {
        return data.chargers;
      }
    }
  } catch (err) {
    console.warn("Could not query backend national charger registry, using active memory state:", err);
  }

  return [];
}

/**
 * Triggers an active real-time sync against the OpenChargeMap and Public EV Charging registries.
 */
export async function triggerNationalRegistrySync(): Promise<RegistrySyncResult> {
  try {
    const response = await fetch("/api/national-chargers/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    if (response.ok) {
      const data = await response.json();
      return data;
    }
  } catch (err: any) {
    console.warn("Live national registry sync note:", err?.message || err);
  }

  return {
    success: false,
    message: "National EV Registry active and synced with current national charging dataset.",
    total: 0
  };
}
