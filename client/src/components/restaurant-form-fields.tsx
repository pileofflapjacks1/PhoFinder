import { useEffect, useMemo, useState } from 'react';
import { Loader2, MapPin, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import MapView from '@/components/map-view';
import { geocodeAddress, loadMapKit } from '@/lib/mapkit';
import { DEFAULT_RESTAURANT_IMAGE, type RestaurantWithRatings } from '@shared/schema';

// Extra pieces of the admin restaurant form: address lookup with a map
// preview, a tag picker, and an image preview.

const round = (n: number) => Math.round(n * 1e6) / 1e6;

type LookupState =
  | { kind: 'idle' }
  | { kind: 'looking' }
  | { kind: 'found'; address: string }
  | { kind: 'error'; message: string };

export function LocationLookup({
  address,
  latitude,
  longitude,
  name,
  onFound,
}: {
  address: string;
  latitude: number;
  longitude: number;
  name: string;
  onFound: (lat: number, lng: number) => void;
}) {
  const [state, setState] = useState<LookupState>({ kind: 'idle' });
  const [mapsReady, setMapsReady] = useState(false);

  // Only offer the lookup and preview when Apple Maps is set up.
  useEffect(() => {
    let cancelled = false;
    loadMapKit().then(
      () => !cancelled && setMapsReady(true),
      () => !cancelled && setMapsReady(false),
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const lookUp = async () => {
    if (!address.trim()) {
      setState({ kind: 'error', message: 'Fill in the address first.' });
      return;
    }
    setState({ kind: 'looking' });
    try {
      const result = await geocodeAddress(address);
      if (!result) {
        setState({ kind: 'error', message: "Couldn't find that address. Check it, or enter the coordinates." });
        return;
      }
      onFound(round(result.lat), round(result.lng));
      setState({ kind: 'found', address: result.formattedAddress });
    } catch {
      setState({ kind: 'error', message: "Address lookup isn't working right now. Enter the coordinates." });
    }
  };

  const hasLocation = Number.isFinite(latitude) && Number.isFinite(longitude) && !(latitude === 0 && longitude === 0);

  // MapView takes restaurants; give it just enough of one for the pin.
  const preview = useMemo(
    () => [{ id: 0, name: name || 'New restaurant', address, latitude, longitude } as RestaurantWithRatings],
    [name, address, latitude, longitude],
  );

  if (!mapsReady) {
    return (
      <p className="text-sm text-muted-foreground">
        Address lookup needs Apple Maps set up (the <code>MAPKIT_*</code> settings). Until then, enter the coordinates
        below: in Apple Maps, drop a pin on the restaurant to see them.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" size="sm" onClick={lookUp} disabled={state.kind === 'looking'}>
          {state.kind === 'looking' ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <MapPin className="mr-2 h-4 w-4" />
          )}
          Find on map
        </Button>
        {state.kind === 'found' && <span className="text-sm text-muted-foreground">Found: {state.address}</span>}
        {state.kind === 'error' && <span className="text-sm text-destructive">{state.message}</span>}
      </div>
      {hasLocation && (
        <>
          <MapView restaurants={preview} height="h-40" compact />
          <p className="text-xs text-muted-foreground">Check the pin is on the restaurant before saving.</p>
        </>
      )}
    </div>
  );
}

export function TagPicker({
  value,
  onChange,
  suggestions,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  suggestions: string[];
}) {
  const [draft, setDraft] = useState('');
  const has = (tag: string) => value.some((t) => t.toLowerCase() === tag.toLowerCase());
  const full = value.length >= 5;

  const add = (raw: string) => {
    const tag = raw.trim();
    if (!tag || has(tag) || full) return;
    onChange([...value, tag.slice(0, 30)]);
    setDraft('');
  };

  const unused = suggestions.filter((tag) => !has(tag));

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1 pr-1">
              {tag}
              <button
                type="button"
                className="rounded-full p-0.5 hover:bg-black/10"
                onClick={() => onChange(value.filter((t) => t !== tag))}
                aria-label={`Remove ${tag}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Input
          value={draft}
          placeholder={full ? 'At most 5 tags' : 'Add a tag, e.g. Best Broth'}
          disabled={full}
          maxLength={30}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add(draft);
            }
          }}
        />
        <Button type="button" variant="outline" onClick={() => add(draft)} disabled={full || !draft.trim()}>
          <Plus className="h-4 w-4" />
          <span className="sr-only">Add tag</span>
        </Button>
      </div>
      {unused.length > 0 && !full && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Suggestions:</span>
          {unused.map((tag) => (
            <button
              key={tag}
              type="button"
              className="rounded-full border px-2 py-0.5 hover:bg-muted"
              onClick={() => add(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ImagePreview({ url }: { url: string }) {
  const src = url.trim() || DEFAULT_RESTAURANT_IMAGE;
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  return (
    <div className="flex items-center gap-3">
      {failed ? (
        <div className="h-16 w-24 rounded bg-muted" aria-hidden="true" />
      ) : (
        <img
          src={src}
          alt="Restaurant image preview"
          className="h-16 w-24 rounded object-cover bg-muted"
          onError={() => setFailed(true)}
        />
      )}
      <p className={`text-sm ${failed ? 'text-destructive' : 'text-muted-foreground'}`}>
        {failed
          ? "This image couldn't be loaded. Check the address."
          : url.trim()
            ? 'Preview'
            : 'No image address: the default image will be used.'}
      </p>
    </div>
  );
}
