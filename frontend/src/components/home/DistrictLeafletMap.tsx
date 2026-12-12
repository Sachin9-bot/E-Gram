import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, Tooltip } from "react-leaflet";
import { Link } from "react-router-dom";
import L from "leaflet";
import type { PublicBlockItem } from "@/api/directory";
import { KRISHNAGIRI_BLOCK_COORDS } from "./krishnagiriBlockCoords";

const districtPinIcon = L.divIcon({
  className: "egram-district-pin",
  html: `<div style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:9999px;background:#087F80;border:3px solid #FFFFFF;box-shadow:0 2px 6px rgba(6,40,59,0.4);"><div style="width:7px;height:7px;border-radius:9999px;background:#FFE083;"></div></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

interface DistrictLeafletMapProps {
  blocks?: PublicBlockItem[];
  interactive?: boolean;
  heightClassName?: string;
}

export function DistrictLeafletMap({
  blocks,
  interactive = false,
  heightClassName = "h-[200px]",
}: DistrictLeafletMapProps) {
  const countByName = new Map<string, number>();
  blocks?.forEach((b) => {
    if (b.counts_verified) {
      countByName.set(b.name_en.toLowerCase(), b.panchayat_count);
    }
  });

  return (
    <MapContainer
      center={[12.52, 78.1]}
      zoom={interactive ? 10 : 9}
      zoomControl={interactive}
      attributionControl={interactive}
      dragging={interactive}
      scrollWheelZoom={interactive}
      doubleClickZoom={interactive}
      className={`w-full ${heightClassName} z-0 bg-[#E8F3F1]`}
    >
      <TileLayer
        className="egram-district-map-tiles"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
      />

      {KRISHNAGIRI_BLOCK_COORDS.map((coord) => {
        const isHq = coord.name === "Krishnagiri";
        const count = countByName.get(coord.name.toLowerCase());

        if (isHq) {
          return (
            <Marker
              key={coord.lgdCode}
              position={[coord.lat, coord.lng]}
              icon={districtPinIcon}
            >
              <Tooltip permanent direction="bottom" offset={[0, 8]}>
                <span className="font-semibold text-[11px] text-[#06283B]">
                  {coord.name}
                </span>
              </Tooltip>
              <Popup>
                <div className="text-xs space-y-1">
                  <div className="font-bold text-[#06283B]">{coord.name} Block</div>
                  {count !== undefined && <div>{count} Village Panchayats</div>}
                  <Link
                    to={`/panchayats?block=${encodeURIComponent(coord.lgdCode)}`}
                    className="inline-block font-semibold text-[#087F80] hover:underline"
                  >
                    Explore Panchayats →
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        }

        return (
          <CircleMarker
            key={coord.lgdCode}
            center={[coord.lat, coord.lng]}
            radius={interactive ? 7 : 5}
            pathOptions={{
              color: "#087F80",
              weight: 2,
              fillColor: "#FFFFFF",
              fillOpacity: 0.95,
            }}
          >
            {interactive && (
              <Tooltip direction="top" offset={[0, -6]}>
                <span className="font-medium text-[11px] text-[#06283B]">
                  {coord.name}
                </span>
              </Tooltip>
            )}
            <Popup>
              <div className="text-xs space-y-1">
                <div className="font-bold text-[#06283B]">{coord.name} Block</div>
                {count !== undefined && <div>{count} Village Panchayats</div>}
                <Link
                  to={`/panchayats?block=${encodeURIComponent(coord.lgdCode)}`}
                  className="inline-block font-semibold text-[#087F80] hover:underline"
                >
                  Explore Panchayats →
                </Link>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
