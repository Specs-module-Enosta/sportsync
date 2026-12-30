import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { DANANG_CENTER, type LatLngLiteral } from "@/lib/venue-map";

interface LocationPickerProps {
  value: LatLngLiteral | null;
  onChange: (next: LatLngLiteral) => void;
}

export function LocationPicker({ value, onChange }: LocationPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  useEffect(() => {
    if (!containerRef.current) return;
    const map = L.map(containerRef.current, { scrollWheelZoom: true })
      .setView([DANANG_CENTER.lat, DANANG_CENTER.lng], 13);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    map.on("click", (event: L.LeafletMouseEvent) => {
      onChangeRef.current({
        lat: Math.round(event.latlng.lat * 1e6) / 1e6,
        lng: Math.round(event.latlng.lng * 1e6) / 1e6,
      });
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markerRef.current?.remove();
    markerRef.current = null;
    if (!value) return;
    markerRef.current = L.circleMarker([value.lat, value.lng], {
      radius: 9, color: "#fff", weight: 3, fillColor: "#dc2626", fillOpacity: 1,
    }).addTo(map);
    map.setView([value.lat, value.lng], Math.max(map.getZoom(), 15));
  }, [value]);

  return (
    <div className="relative isolate h-[300px] w-full overflow-hidden rounded-lg border border-neutral-border bg-[#edf1ed]">
      <div ref={containerRef} className="h-full w-full" aria-label="Chỉnh vị trí cụm sân trên bản đồ" />
    </div>
  );
}
