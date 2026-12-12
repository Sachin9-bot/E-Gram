import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import { useTranslation } from "react-i18next";

// Use simple inline SVG marker icon so Vite asset bundling never loses default PNGs.
const pinIcon = L.divIcon({
  className: "egram-map-pin",
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#0F2942;border:3px solid #0D7377;box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

interface PanchayatMapProps {
  latitude: string | null;
  longitude: string | null;
  label: string;
}

export function PanchayatMap({ latitude, longitude, label }: PanchayatMapProps) {
  const { t } = useTranslation();
  const lat = latitude ? Number.parseFloat(latitude) : Number.NaN;
  const lng = longitude ? Number.parseFloat(longitude) : Number.NaN;

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return (
      <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
        {t("directory.coordinatesNotAvailable")}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-md border border-slate-200">
      <MapContainer
        center={[lat, lng]}
        zoom={13}
        scrollWheelZoom={false}
        className="h-64 w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[lat, lng]} icon={pinIcon}>
          <Popup>{label}</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}
