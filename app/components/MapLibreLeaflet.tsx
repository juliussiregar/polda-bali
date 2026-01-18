"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

export type MarkerItem = {
  id: string;
  lat: number;
  lng: number;
  label?: string;
};

type Props = {
  center?: [number, number];
  zoom?: number;
  markers?: MarkerItem[];
};

const DEFAULT_CENTER: [number, number] = [-6.2, 106.816666];

export default function MapLibreLeaflet({
  center,
  zoom = 11,
  markers = [],
}: Props) {
  const mapRef = useRef<any>(null);
  const divRef = useRef<HTMLDivElement | null>(null);
  const markerLayerRef = useRef<any>(null);
  const [L, setL] = useState<any>(null);

  useEffect(() => {
    import("leaflet").then((leaflet) => {
      const L = leaflet.default;
      
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });
      
      setL(L);
    });
  }, []);

  useEffect(() => {
    if (!L || !divRef.current || mapRef.current) return;

    const map = L.map(divRef.current, {
      center: center ?? DEFAULT_CENTER,
      zoom,
    });
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    markerLayerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      markerLayerRef.current = null;
    };
  }, [L]);

  useEffect(() => {
    if (!L) return;
    const layer = markerLayerRef.current;
    if (!layer) return;

    layer.clearLayers();
    for (const m of markers) {
      L.marker([m.lat, m.lng]).addTo(layer).bindPopup(m.label ?? m.id);
    }
  }, [L, markers]);

  return (
    <div
      ref={divRef}
      style={{ height: "70vh", width: "100%", borderRadius: 12, overflow: "hidden" }}
    />
  );
}
