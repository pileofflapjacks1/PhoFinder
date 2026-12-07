import { apiFetch } from "./queryClient";

// Loads Apple's MapKit JS once and signs it in with a token from our server
// (see server/mapkit.ts). Resolves to the global `mapkit`, or rejects if maps
// aren't configured or MapKit can't load.
const MAPKIT_SRC = "https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js";
let loading: Promise<typeof mapkit> | null = null;

async function fetchToken(): Promise<string> {
  const res = await apiFetch("/api/mapkit-token");
  if (!res.ok) throw new Error(res.status === 503 ? "not-configured" : `token ${res.status}`);
  return res.text();
}

export function loadMapKit(): Promise<typeof mapkit> {
  if (loading) return loading;

  loading = (async () => {
    // Fetch a token first, so we don't load MapKit when maps aren't set up.
    const firstToken = await fetchToken();

    if (!window.mapkit) {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = MAPKIT_SRC;
        script.crossOrigin = "anonymous";
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("MapKit failed to load"));
        document.head.appendChild(script);
      });
    }

    let usedFirst = false;
    window.mapkit.init({
      authorizationCallback: (done) => {
        if (!usedFirst) {
          usedFirst = true;
          done(firstToken);
          return;
        }
        // MapKit asks again when a token is about to expire.
        fetchToken().then(done, (error) => console.error("MapKit token refresh failed:", error));
      },
    });
    return window.mapkit;
  })();

  // Let a later map try again after a failure (e.g. a network error).
  loading.catch(() => {
    loading = null;
  });
  return loading;
}

declare global {
  interface Window {
    mapkit: typeof mapkit;
  }
}

export type GeocodeResult = { lat: number; lng: number; formattedAddress: string };

// Looks up an address with Apple Maps. Resolves to null when nothing matches;
// rejects with "not-configured" when maps aren't set up.
export async function geocodeAddress(address: string): Promise<GeocodeResult | null> {
  const mk = await loadMapKit();
  return new Promise((resolve, reject) => {
    new mk.Geocoder().lookup(address, (error, data) => {
      if (error) {
        reject(error);
        return;
      }
      const place = data.results[0];
      resolve(
        place
          ? {
              lat: place.coordinate.latitude,
              lng: place.coordinate.longitude,
              formattedAddress: place.formattedAddress,
            }
          : null,
      );
    });
  });
}
