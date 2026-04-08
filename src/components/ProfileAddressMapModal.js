import React, {
  useState,
  useCallback,
  useEffect,
  useRef,
  useId,
} from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  useMapEvents,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import { Geolocation } from '@capacitor/geolocation';
import 'leaflet/dist/leaflet.css';
import './MapPickerModal.css';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';


delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});


const DEFAULT_CENTER = { lat: 14.5995, lng: 120.9842 };
const DEFAULT_CENTER_POS = [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng];


const MAP_BEHAVIOR = {
  scrollWheelZoom: true,
  zoomAnimation: false,
  fadeAnimation: false,
  markerZoomAnimation: false,
  inertia: false,
};

const MAP_STYLE = {
  width: '100%',
  height: 'min(45vh, 320px)',
  borderRadius: '12px',
};


async function reverseGeocodePhoton(lat, lng) {
  const url = `https://photon.komoot.io/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Geocoder returned ${res.status}`);
  }
  const data = await res.json();
  const props = data.features?.[0]?.properties;
  return formatPhotonAddress(props);
}

function formatPhotonAddress(props) {
  if (!props) return null;
  const line1 = [props.housenumber, props.street].filter(Boolean).join(' ').trim();
  const line1OrName = line1 || props.name || props.street;
  const locality =
    props.city ||
    props.town ||
    props.village ||
    props.district ||
    props.county;
  const parts = [
    line1OrName,
    locality,
    props.state,
    props.postcode,
    props.country,
  ].filter(Boolean);
  const joined = parts.join(', ');
  return joined || props.name || null;
}

function MapModalShell({ title, titleId, children, onClose, footer }) {
  return (
    <div
      className="map-picker-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        className="map-picker-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="map-picker-modal-header">
          <h2 id={titleId} className="map-picker-modal-title">
            {title}
          </h2>
          <button
            type="button"
            className="map-picker-modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <div className="map-picker-modal-body">{children}</div>
        {footer}
      </div>
    </div>
  );
}

function MapClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}


function MapInvalidateOnMount() {
  const map = useMap();
  useEffect(() => {
    const fix = () => {
      try {
        map.invalidateSize({ animate: false });
      } catch {
        /* ignore */
      }
    };
    fix();
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(fix);
    });
    const t = window.setTimeout(fix, 200);
    return () => {
      cancelAnimationFrame(id);
      window.clearTimeout(t);
    };
  }, [map]);
  return null;
}

const DEFAULT_TITLE = 'Choose address on map';
const DEFAULT_HINT =
  'Tap the map or drag the pin, then confirm to fill the address field.';
const DEFAULT_CONFIRM = 'Use this address';


 
export function ProfileAddressMapModal({
  isOpen,
  onClose,
  onPickAddress,
  title = DEFAULT_TITLE,
  hint = DEFAULT_HINT,
  confirmLabel = DEFAULT_CONFIRM,
}) {
  const titleId = useId();
  const mapRef = useRef(null);
  const [marker, setMarker] = useState(() => ({ ...DEFAULT_CENTER }));
  const [statusMsg, setStatusMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setMarker({ ...DEFAULT_CENTER });
      setStatusMsg('');
      setBusy(false);
    }
  }, [isOpen]);

  const handleMyLocation = async () => {
    setBusy(true);
    setStatusMsg('Getting your location…');
    try {
      const permissions = await Geolocation.requestPermissions();
      if (permissions.location !== 'granted') {
        setStatusMsg('Location permission denied. Allow location in your app settings.');
        return;
      }

      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
      });

      const loc = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      };
      setMarker(loc);
      setStatusMsg('');
      mapRef.current?.flyTo([loc.lat, loc.lng], 16);
    } catch (err) {
      console.error(err);
      const message =
        err?.code === 1 ||
        err?.code === 2 ||
        (typeof err?.message === 'string' && /location|gps|services/i.test(err.message))
          ? 'Please enable your device location services.'
          : 'Could not get your location. Try moving the map and pin manually.';
      setStatusMsg(message);
    } finally {
      setBusy(false);
    }
  };

  const reverseGeocodeAndApply = useCallback(async () => {
    setBusy(true);
    setStatusMsg('');
    try {
      const formatted = await reverseGeocodePhoton(marker.lat, marker.lng);
      if (formatted) {
        onPickAddress(formatted);
        onClose();
      } else {
        setStatusMsg(
          'No address found for this spot. Move the pin or pick another place.'
        );
      }
    } catch (e) {
      console.error(e);
      setStatusMsg(
        'Could not look up the address. Check your connection or try again later.'
      );
    } finally {
      setBusy(false);
    }
  }, [marker.lat, marker.lng, onPickAddress, onClose]);

  const onMapPick = useCallback((loc) => {
    setMarker(loc);
  }, []);

  const onMarkerDragEnd = useCallback((e) => {
    const ll = e.target.getLatLng();
    setMarker({ lat: ll.lat, lng: ll.lng });
  }, []);

  if (!isOpen) return null;

  return (
    <MapModalShell
      title={title}
      titleId={titleId}
      onClose={onClose}
      footer={
        <div className="map-picker-modal-footer map-picker-modal-footer-stack">
          <button
            type="button"
            className="map-picker-btn map-picker-btn-secondary"
            onClick={handleMyLocation}
            disabled={busy}
          >
            Use my current location
          </button>
          <div className="map-picker-footer-row">
            <button
              type="button"
              className="map-picker-btn map-picker-btn-secondary"
              onClick={onClose}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="button"
              className="map-picker-btn map-picker-btn-primary"
              onClick={reverseGeocodeAndApply}
              disabled={busy}
            >
              {busy ? 'Working…' : confirmLabel}
            </button>
          </div>
          <p className="map-picker-attribution">
            Map data ©{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
            >
              OpenStreetMap
            </a>{' '}
            contributors · Geocoding via{' '}
            <a
              href="https://photon.komoot.io"
              target="_blank"
              rel="noopener noreferrer"
            >
              Photon
            </a>
          </p>
        </div>
      }
    >
      <p className="map-picker-hint">{hint}</p>
      <MapContainer
        center={DEFAULT_CENTER_POS}
        zoom={16}
        style={MAP_STYLE}
        ref={mapRef}
        {...MAP_BEHAVIOR}
      >
        <MapInvalidateOnMount />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onPick={onMapPick} />
        <Marker
          position={[marker.lat, marker.lng]}
          draggable
          eventHandlers={{ dragend: onMarkerDragEnd }}
        />
      </MapContainer>
      {statusMsg ? (
        <p className="map-picker-status" role="status">
          {statusMsg}
        </p>
      ) : null}
    </MapModalShell>
  );
}
