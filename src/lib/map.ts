import type { LngLat } from "@/data/types";

export const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

export function staticMap(c: LngLat, color = "#2f5be0", w = 700, h = 320, zoom = 14.5) {
  if (!MAPBOX_TOKEN) return "";
  const pin = `pin-l+${color.replace("#", "")}(${c.lng},${c.lat})`;
  return `https://api.mapbox.com/styles/v1/mapbox/light-v11/static/${pin}/${c.lng},${c.lat},${zoom},0/${w}x${h}@2x?access_token=${MAPBOX_TOKEN}`;
}
