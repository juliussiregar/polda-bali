"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { MarkerItem } from "./components/MapLibre3D";

const MapLibre3D = dynamic(
  () => import("./components/MapLibre3D").then((mod) => mod.default),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          height: "100vh",
          width: "100%",
          background: "#e5e3df",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 16,
          color: "#666",
        }}
      >
        Loading map...
      </div>
    ),
  }
);

export default function Home() {
  const [markers] = useState<MarkerItem[]>([
    { id: "polda-bali", lat: -8.6705, lng: 115.2126, label: "Polda Bali" },
    { id: "polres-denpasar", lat: -8.6500, lng: 115.2167, label: "Polres Denpasar" },
    { id: "polres-badung", lat: -8.5833, lng: 115.1667, label: "Polres Badung" },
    { id: "polres-gianyar", lat: -8.5333, lng: 115.3333, label: "Polres Gianyar" },
    { id: "polres-tabanan", lat: -8.5333, lng: 115.1167, label: "Polres Tabanan" },
    { id: "polres-buleleng", lat: -8.1167, lng: 115.0833, label: "Polres Buleleng" },
    { id: "polres-karangasem", lat: -8.4500, lng: 115.6167, label: "Polres Karangasem" },
    { id: "polres-klungkung", lat: -8.5333, lng: 115.4000, label: "Polres Klungkung" },
    { id: "polres-jembrana", lat: -8.3667, lng: 114.6667, label: "Polres Jembrana" },
  ]);

  const [selectedMarker, setSelectedMarker] = useState<MarkerItem | null>(null);

  return (
    <div style={{ position: "relative", height: "100vh", width: "100vw", overflow: "hidden" }}>
      {/* Header */}
      <header
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 64,
          background: "white",
          boxShadow: "0 1px 4px rgba(0,0,0,0.15)",
          display: "flex",
          alignItems: "center",
          padding: "0 20px",
          zIndex: 1000,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 40,
              height: 40,
              background: "linear-gradient(135deg, #1a73e8 0%, #4285f4 100%)",
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 20,
            }}
          >
            📍
          </div>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 600, color: "#202124", margin: 0 }}>
              Polda Bali Tracking
            </h1>
            <p style={{ fontSize: 13, color: "#5f6368", margin: 0 }}>
              Real-time location monitoring
            </p>
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        style={{
          position: "absolute",
          top: 64,
          left: 0,
          width: 320,
          bottom: 0,
          background: "white",
          boxShadow: "2px 0 4px rgba(0,0,0,0.1)",
          overflowY: "auto",
          zIndex: 999,
        }}
      >
        <div style={{ padding: "16px 20px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 16,
            }}
          >
            <h2 style={{ fontSize: 16, fontWeight: 600, color: "#202124", margin: 0 }}>
              Locations ({markers.length})
            </h2>
            <span
              style={{
                fontSize: 12,
                color: "#5f6368",
                background: "#e8f0fe",
                padding: "4px 8px",
                borderRadius: 12,
                fontWeight: 500,
              }}
            >
              Active
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {markers.map((marker) => (
              <button
                key={marker.id}
                onClick={() => setSelectedMarker(marker)}
                style={{
                  padding: "12px 16px",
                  background:
                    selectedMarker?.id === marker.id ? "#e8f0fe" : "#f8f9fa",
                  border:
                    selectedMarker?.id === marker.id
                      ? "2px solid #1a73e8"
                      : "2px solid transparent",
                  borderRadius: 8,
                  cursor: "pointer",
                  textAlign: "left",
                  transition: "all 0.2s",
                }}
                onMouseEnter={(e) => {
                  if (selectedMarker?.id !== marker.id) {
                    e.currentTarget.style.background = "#f1f3f4";
                    e.currentTarget.style.borderColor = "#dadce0";
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedMarker?.id !== marker.id) {
                    e.currentTarget.style.background = "#f8f9fa";
                    e.currentTarget.style.borderColor = "transparent";
                  }
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 18 }}>🚓</span>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: "#202124",
                        marginBottom: 4,
                      }}
                    >
                      {marker.label || marker.id}
                    </div>
                    <div style={{ fontSize: 12, color: "#5f6368" }}>
                      {marker.lat.toFixed(4)}, {marker.lng.toFixed(4)}
                    </div>
                  </div>
                  {selectedMarker?.id === marker.id && (
                    <span style={{ fontSize: 16, color: "#1a73e8" }}>→</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Map Container */}
      <main
        style={{
          position: "absolute",
          top: 64,
          left: 320,
          right: 0,
          bottom: 0,
        }}
      >
        <MapLibre3D markers={markers} selectedMarker={selectedMarker} />
      </main>
    </div>
  );
}
