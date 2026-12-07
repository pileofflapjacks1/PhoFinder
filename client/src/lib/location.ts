import { Geolocation } from "@capacitor/geolocation";
import { isNativeApp } from "./auth-token";

export type LatLng = { lat: number; lng: number };

// Asks for the user's location (showing the permission prompt if needed).
// In the iPhone app this uses the native location service, which shows the
// NSLocationWhenInUseUsageDescription text from Info.plist.
export async function getCurrentLocation(): Promise<LatLng> {
  if (isNativeApp) {
    let status = await Geolocation.checkPermissions();
    if (status.location === "prompt" || status.location === "prompt-with-rationale") {
      status = await Geolocation.requestPermissions({ permissions: ["location"] });
    }
    if (status.location !== "granted") {
      throw new Error("Location access is off. You can turn it on in Settings > PhoFinder > Location.");
    }
    const position = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 10000 });
    return { lat: position.coords.latitude, lng: position.coords.longitude };
  }

  if (!navigator.geolocation) {
    throw new Error("Your browser doesn't support location.");
  }
  const position = await new Promise<GeolocationPosition>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 }),
  ).catch((error: GeolocationPositionError) => {
    throw new Error(
      error.code === error.PERMISSION_DENIED
        ? "Location access is blocked. Allow it in your browser's site settings."
        : "Couldn't get your location. Please try again.",
    );
  });
  return { lat: position.coords.latitude, lng: position.coords.longitude };
}

// Returns the user's location only if they've already allowed it, without
// prompting. For pages where location is a nice extra rather than the point.
export async function getLocationIfAllowed(): Promise<LatLng | undefined> {
  try {
    if (isNativeApp) {
      const status = await Geolocation.checkPermissions();
      if (status.location !== "granted") return undefined;
    } else {
      if (!navigator.permissions) return undefined;
      const status = await navigator.permissions.query({ name: "geolocation" });
      if (status.state !== "granted") return undefined;
    }
    return await getCurrentLocation();
  } catch {
    return undefined;
  }
}

// Link that opens Apple Maps with directions to a place: the Maps app in the
// iPhone app, maps.apple.com in a browser (which opens Maps on Apple devices).
export function directionsUrl(place: { name: string; latitude: number; longitude: number }) {
  const params = new URLSearchParams({
    daddr: `${place.latitude},${place.longitude}`,
    q: place.name,
  });
  return `${isNativeApp ? "maps://" : "https://maps.apple.com/"}?${params}`;
}
