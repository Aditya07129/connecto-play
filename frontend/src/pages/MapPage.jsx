import { useEffect, useState, useCallback, useRef } from 'react';
import { GoogleMap, useJsApiLoader, MarkerF, InfoWindowF, MarkerClustererF } from '@react-google-maps/api';
import { profileAPI, venueAPI, matchAPI } from '../lib/api';
import { MapPin, Users, Swords, Filter, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const MAP_STYLES = [
  { elementType: 'geometry', stylers: [{ color: '#1a1a2e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a1a2e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8a8ab0' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1a3d' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2a2a4a' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1a1a2e' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#1e1e3a' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1a2a1a' }] },
];

const DEFAULT_CENTER = { lat: 19.076, lng: 72.8777 }; // Mumbai

const MARKER_COLORS = {
  player: '#6366f1',  // indigo
  venue: '#10b981',   // emerald
  match: '#f59e0b',   // amber
};

export default function MapPage() {
  const [players, setPlayers] = useState([]);
  const [venues, setVenues] = useState([]);
  const [matches, setMatches] = useState([]);
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [selected, setSelected] = useState(null);
  const [filters, setFilters] = useState({ players: true, venues: true, matches: true, radius: 50 });
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const mapRef = useRef(null);

  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
    libraries: ['places'],
  });

  // Get user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => console.log('Location denied, using default')
      );
    }
  }, []);

  // Fetch data
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const params = { lat: center.lat, lng: center.lng, radius: filters.radius };
      try {
        const [pRes, vRes, mRes] = await Promise.allSettled([
          filters.players ? profileAPI.getNearby(params) : Promise.resolve({ data: [] }),
          filters.venues ? venueAPI.getNearby(params) : Promise.resolve({ data: [] }),
          filters.matches ? matchAPI.getNearby(params) : Promise.resolve({ data: [] }),
        ]);
        setPlayers(pRes.status === 'fulfilled' ? pRes.value.data : []);
        setVenues(vRes.status === 'fulfilled' ? vRes.value.data : []);
        setMatches(mRes.status === 'fulfilled' ? mRes.value.data : []);
      } catch (err) {
        toast.error('Failed to load map data');
      }
      setLoading(false);
    };
    load();
  }, [center.lat, center.lng, filters.radius, filters.players, filters.venues, filters.matches]);

  const onMapLoad = useCallback((map) => { mapRef.current = map; }, []);

  const createMarkerIcon = (color, label) => {
    if (!window.google) return undefined;
    return {
      path: window.google.maps.SymbolPath.CIRCLE,
      fillColor: color,
      fillOpacity: 1,
      strokeColor: '#ffffff',
      strokeWeight: 2,
      scale: 10,
    };
  };

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-primary-400 animate-spin mx-auto mb-3" />
          <p className="text-white/40 text-sm">Loading Google Maps...</p>
          {!import.meta.env.VITE_GOOGLE_MAPS_API_KEY && (
            <p className="text-amber-400/60 text-xs mt-2">⚠️ No API key configured. Set VITE_GOOGLE_MAPS_API_KEY in your .env</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Discover Map</h1>
          <p className="text-xs text-white/40">
            {players.length} players · {venues.length} venues · {matches.length} matches nearby
          </p>
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="btn-secondary"
        >
          <Filter className="w-4 h-4" /> Filters
        </button>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="glass-card p-4 flex flex-wrap gap-4 items-center">
          {[
            { key: 'players', label: 'Players', icon: Users, color: 'bg-indigo-500' },
            { key: 'venues', label: 'Venues', icon: MapPin, color: 'bg-emerald-500' },
            { key: 'matches', label: 'Matches', icon: Swords, color: 'bg-amber-500' },
          ].map(({ key, label, icon: Icon, color }) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters[key]}
                onChange={() => setFilters({ ...filters, [key]: !filters[key] })}
                className="rounded border-white/20 bg-white/5 text-primary-500"
              />
              <div className={`w-3 h-3 rounded-full ${color}`} />
              <span className="text-sm text-white/70">{label}</span>
            </label>
          ))}
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-xs text-white/40">Radius:</span>
            <select
              value={filters.radius}
              onChange={(e) => setFilters({ ...filters, radius: Number(e.target.value) })}
              className="input-field py-1 px-2 w-24 text-xs"
            >
              {[5, 10, 25, 50, 100, 200].map((r) => (
                <option key={r} value={r}>{r} km</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Map */}
      <div className="glass-card overflow-hidden" style={{ height: 'calc(100vh - 220px)', minHeight: '400px' }}>
        <GoogleMap
          mapContainerStyle={{ width: '100%', height: '100%' }}
          center={center}
          zoom={12}
          options={{ styles: MAP_STYLES, disableDefaultUI: false, zoomControl: true, mapTypeControl: false, streetViewControl: false }}
          onLoad={onMapLoad}
        >
          {/* Player markers */}
          {players.map((p) => (
            <MarkerF
              key={`p-${p.id}`}
              position={{ lat: p.latitude, lng: p.longitude }}
              icon={createMarkerIcon(MARKER_COLORS.player)}
              onClick={() => setSelected({ type: 'player', data: p })}
            />
          ))}

          {/* Venue markers */}
          {venues.map((v) => (
            <MarkerF
              key={`v-${v.id}`}
              position={{ lat: v.latitude, lng: v.longitude }}
              icon={createMarkerIcon(MARKER_COLORS.venue)}
              onClick={() => setSelected({ type: 'venue', data: v })}
            />
          ))}

          {/* Match markers */}
          {matches.map((m) => (
            <MarkerF
              key={`m-${m.id}`}
              position={{ lat: m.latitude, lng: m.longitude }}
              icon={createMarkerIcon(MARKER_COLORS.match)}
              onClick={() => setSelected({ type: 'match', data: m })}
            />
          ))}

          {/* Info window */}
          {selected && (
            <InfoWindowF
              position={{
                lat: selected.data.latitude,
                lng: selected.data.longitude,
              }}
              onCloseClick={() => setSelected(null)}
            >
              <div className="p-2 max-w-[200px]" style={{ color: '#1a1a2e' }}>
                {selected.type === 'player' && (
                  <>
                    <h3 className="font-bold text-sm">{selected.data.displayName}</h3>
                    <p className="text-xs text-gray-600 mt-1">{selected.data.bio}</p>
                    <p className="text-xs mt-1">📍 {selected.data.distance} km away</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {selected.data.sports?.map((s) => (
                        <span key={s.name} className="text-xs bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded">
                          {s.icon} {s.name}
                        </span>
                      ))}
                    </div>
                  </>
                )}
                {selected.type === 'venue' && (
                  <>
                    <h3 className="font-bold text-sm">{selected.data.name}</h3>
                    <p className="text-xs text-gray-600 mt-1">{selected.data.address}</p>
                    <p className="text-xs mt-1">💰 ₹{selected.data.pricePerHour}/hr</p>
                    <p className="text-xs">📍 {selected.data.distance} km away</p>
                    <p className="text-xs">⭐ {selected.data.rating}</p>
                  </>
                )}
                {selected.type === 'match' && (
                  <>
                    <h3 className="font-bold text-sm">{selected.data.title}</h3>
                    <p className="text-xs text-gray-600 mt-1">{selected.data.sport?.icon} {selected.data.sport?.name}</p>
                    <p className="text-xs mt-1">📍 {selected.data.distance} km away</p>
                    <p className="text-xs">{selected.data.slotsAvailable || 0} spots left</p>
                  </>
                )}
              </div>
            </InfoWindowF>
          )}
        </GoogleMap>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6">
        {[
          { color: 'bg-indigo-500', label: 'Players' },
          { color: 'bg-emerald-500', label: 'Venues' },
          { color: 'bg-amber-500', label: 'Matches' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${color}`} />
            <span className="text-xs text-white/50">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
