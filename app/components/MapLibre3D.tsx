"use client";

import { useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";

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
  selectedMarker?: MarkerItem | null;
};

// MapLibre menggunakan format [lng, lat] bukan [lat, lng]
// Koordinat Denpasar, Bali
const DEFAULT_CENTER: [number, number] = [115.2167, -8.65];

export default function MapLibre3D({
  center,
  zoom = 10,
  markers = [],
  selectedMarker,
}: Props) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const [maplibre, setMaplibre] = useState<any>(null);
  const [mapStyle, setMapStyle] = useState<"street" | "satellite">("street");
  const [isMapReady, setIsMapReady] = useState(false);
  const [is3D, setIs3D] = useState(false);

  // Load MapLibre GL dynamically
  useEffect(() => {
    import("maplibre-gl").then((module) => {
      setMaplibre(module.default);
    });
  }, []);

  // Initialize map
  useEffect(() => {
    if (!maplibre || !mapContainerRef.current || mapRef.current) return;

    const mapCenter = center ?? DEFAULT_CENTER;

    const map = new maplibre.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: "raster",
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          },
          satellite: {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
            attribution:
              "Esri, Maxar, Earthstar Geographics, and the GIS User Community",
            maxzoom: 19,
          },
        },
        layers: [
          {
            id: "osm",
            type: "raster",
            source: "osm",
            minzoom: 0,
            maxzoom: 22,
            layout: {
              visibility: "visible",
            },
          },
          {
            id: "satellite",
            type: "raster",
            source: "satellite",
            minzoom: 0,
            maxzoom: 19,
            layout: {
              visibility: "none",
            },
          },
        ],
      },
      center: mapCenter,
      zoom,
      pitch: 45,
      bearing: 0,
      maxBounds: [
        [114.4, -8.95],
        [115.75, -7.95],
      ],
      minZoom: 8,
      maxZoom: 22,
      scrollZoom: true,
      doubleClickZoom: true,
      dragRotate: true,
      touchPitch: true,
      pitchWithRotate: true,
      maxPitch: 85,
    });

    mapRef.current = map;

    map.addControl(
      new maplibre.NavigationControl({
        visualizePitch: true,
      }),
      "top-right"
    );

    map.on("load", () => {
      setIsMapReady(true);
    });

    return () => {
      map.remove();
      mapRef.current = null;
      setIsMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maplibre]);

  // Toggle map style
  useEffect(() => {
    if (!mapRef.current) return;

    const map = mapRef.current;

    if (mapStyle === "satellite") {
      map.setLayoutProperty("osm", "visibility", "none");
      map.setLayoutProperty("satellite", "visibility", "visible");
      map.setMaxZoom(19);
      if (map.getZoom() > 19) {
        map.setZoom(19);
      }
    } else {
      map.setLayoutProperty("osm", "visibility", "visible");
      map.setLayoutProperty("satellite", "visibility", "none");
      map.setMaxZoom(22);
    }
  }, [mapStyle]);

  // Update markers
  useEffect(() => {
    if (!maplibre || !mapRef.current) return;

    const map = mapRef.current;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    markers.forEach((m) => {
      const popup = new maplibre.Popup({
        closeButton: true,
        closeOnClick: false,
      }).setHTML(`<div style="color: black; font-weight: 600;">${m.label ?? m.id}</div>`);

      const marker = new maplibre.Marker()
        .setLngLat([m.lng, m.lat])
        .setPopup(popup)
        .addTo(map);

      markersRef.current.push(marker);
    });
  }, [maplibre, markers]);

  // Fly to selected marker
  useEffect(() => {
    if (!mapRef.current || !selectedMarker) return;

    const map = mapRef.current;
    map.flyTo({
      center: [selectedMarker.lng, selectedMarker.lat],
      zoom: 14,
      duration: 1500,
      essential: true,
    });
  }, [selectedMarker]);

  // Toggle 3D view
  const toggle3D = () => {
    if (!mapRef.current) return;
    
    const map = mapRef.current;
    const newPitch = is3D ? 0 : 45;
    
    map.easeTo({
      pitch: newPitch,
      duration: 1000,
    });
    
    setIs3D(!is3D);
  };

  return (
    <div style={{ position: "relative", height: "100%", width: "100%" }}>
      <div
        ref={mapContainerRef}
        style={{
          height: "100%",
          width: "100%",
        }}
      />

      {/* Map Controls */}
      <div
        style={{
          position: "absolute",
          bottom: 20,
          left: 20,
          display: "flex",
          gap: 8,
          zIndex: 1000,
        }}
      >
        <button
          onClick={() =>
            setMapStyle(mapStyle === "street" ? "satellite" : "street")
          }
          disabled={!isMapReady}
          style={{
            padding: "10px 16px",
            background: "white",
            border: "none",
            borderRadius: 4,
            cursor: isMapReady ? "pointer" : "not-allowed",
            fontWeight: 500,
            fontSize: 14,
            boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
            opacity: isMapReady ? 1 : 0.5,
            color: "#3c4043",
            transition: "all 0.2s",
          }}
          onMouseEnter={(e) => {
            if (isMapReady) {
              e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.3)";
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.boxShadow = "0 1px 4px rgba(0,0,0,0.3)";
          }}
        >
          {mapStyle === "street" ? "Satellite" : "Map"}
        </button>

        <button
          onClick={toggle3D}
          disabled={!isMapReady}
          style={{
            padding: "10px 16px",
            background: "white",
            border: "none",
            borderRadius: 4,
            cursor: isMapReady ? "pointer" : "not-allowed",
            fontWeight: 500,
            fontSize: 14,
            boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
            opacity: isMapReady ? 1 : 0.5,
            color: "#3c4043",
            transition: "all 0.2s",
          }}
          onMouseEnter={(e) => {
            if (isMapReady) {
              e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.3)";
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.boxShadow = "0 1px 4px rgba(0,0,0,0.3)";
          }}
        >
          {is3D ? "2D" : "3D"}
        </button>
      </div>
    </div>
  );
}
