import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { DANANG_CENTER } from "@/lib/venue-map";

export interface VenueMapMarker {
  id: string;
  name: string;
  address: string;
  areaName: string;
  city: string;
  latitude: number;
  longitude: number;
}

interface VenueMapProps {
  markers: VenueMapMarker[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  emptyMessage?: string;
  className?: string;
}

const pinIcon = L.divIcon({
  className: "",
  html: '<span style="display:block;width:22px;height:22px;border:3px solid white;border-radius:50% 50% 50% 0;background:#dc2626;transform:rotate(-45deg);box-shadow:0 2px 7px #0006"></span>',
  iconSize: [28, 32],
  iconAnchor: [13, 30],
});

function popupContent(venue: VenueMapMarker): HTMLElement {
  const content = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = venue.name;
  const address = document.createElement("div");
  address.textContent = `${venue.address}, ${venue.areaName}, ${venue.city}`;
  content.append(title, address);
  return content;
}

export function VenueMap({
  markers,
  selectedId = null,
  onSelect,
  emptyMessage = "Chưa có sân nào có vị trí trên bản đồ.",
  className = "h-[420px] w-full",
}: VenueMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const markerRef = useRef<Map<string, L.Marker>>(new Map());
  const onSelectRef = useRef(onSelect);
  const [tileError, setTileError] = useState(false);

  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);

  useEffect(() => {
    if (!containerRef.current) return;
    const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView(
      [DANANG_CENTER.lat, DANANG_CENTER.lng], 13,
    );
    const markerIndex = markerRef.current;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).on("tileerror", () => setTileError(true)).addTo(map);
    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      markerIndex.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    markerRef.current.clear();
    const bounds = L.latLngBounds([]);
    for (const venue of markers) {
      const position = L.latLng(venue.latitude, venue.longitude);
      const marker = L.marker(position, { icon: pinIcon, title: venue.name })
        .bindPopup(popupContent(venue))
        .on("click", () => onSelectRef.current?.(venue.id))
        .addTo(layer);
      markerRef.current.set(venue.id, marker);
      bounds.extend(position);
    }
    if (markers.length === 1) map.setView(bounds.getCenter(), 15);
    else if (markers.length > 1) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
  }, [markers]);

  useEffect(() => {
    const marker = selectedId ? markerRef.current.get(selectedId) : null;
    if (marker && mapRef.current) {
      mapRef.current.panTo(marker.getLatLng());
      marker.openPopup();
    }
  }, [selectedId, markers]);

  return (
    <div className={`relative isolate overflow-hidden rounded-lg border border-solid border-neutral-border bg-[#edf1ed] ${className}`}>
      <div ref={containerRef} className="h-full w-full" aria-label="Bản đồ các sân đối tác" />
      {(tileError || markers.length === 0) && (
        <div className="pointer-events-none absolute inset-x-3 bottom-9 z-[500] rounded-md bg-white px-3 py-2 text-caption font-caption text-neutral-600">
          {tileError ? "Không thể tải nền bản đồ. Hãy kiểm tra kết nối mạng." : emptyMessage}
        </div>
      )}
    </div>
  );
}
