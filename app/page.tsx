"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import type { MarkerItem } from "./components/MapLibre3D";
import { 
  loadKejahatanByRegion, 
  getJenisKejadianColor,
  getJenisKejadianIcon,
  type KejahatanData 
} from "./utils/excelReader";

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
  const [polresMarkers] = useState<MarkerItem[]>([
    { id: "polda-bali", lat: -8.6487572, lng: 115.2226363, label: "Polda Bali", isPolres: true },
    { id: "polres-denpasar", lat: -8.6484854, lng: 115.1780204, label: "Polres Denpasar", isPolres: true },
    { id: "polres-badung", lat: -8.5611641, lng: 115.1699144, label: "Polres Badung", isPolres: true },
    { id: "polres-gianyar", lat: -8.5415852, lng: 115.3206274, label: "Polres Gianyar", isPolres: true },
    { id: "polres-tabanan", lat: -8.5392915, lng: 115.1304024, label: "Polres Tabanan", isPolres: true },
    { id: "polres-buleleng", lat: -8.1123615, lng: 115.0880604, label: "Polres Buleleng", isPolres: true },
    { id: "polres-karangasem", lat: -8.4547855, lng: 115.6157795, label: "Polres Karangasem", isPolres: true },
    { id: "polres-klungkung", lat: -8.5344708, lng: 115.397438, label: "Polres Klungkung", isPolres: true },
    { id: "polres-jembrana", lat: -8.3593452, lng: 114.6223244, label: "Polres Jembrana", isPolres: true },
    { id: "polres-bangli", lat: -8.4627853, lng: 115.3520016, label: "Polres Bangli", isPolres: true },
  ]);

  const [kejahatanMarkers, setKejahatanMarkers] = useState<MarkerItem[]>([]);
  const [selectedPolres, setSelectedPolres] = useState<MarkerItem | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<MarkerItem | null>(null);
  const [isLoadingKejahatan, setIsLoadingKejahatan] = useState(false);
  const [kejahatanData, setKejahatanData] = useState<KejahatanData[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Load data kejahatan saat polres diklik
  useEffect(() => {
    async function loadKejahatanData() {
      if (!selectedPolres) {
        setKejahatanMarkers([]);
        setKejahatanData([]);
        return;
      }

      setIsLoadingKejahatan(true);
      try {
        const data = await loadKejahatanByRegion(selectedPolres.label || '');
        setKejahatanData(data);
        
        // Convert ke MarkerItem dengan warna sesuai jenis kejadian
        const markers: MarkerItem[] = data.map(item => ({
          id: item.id,
          lat: item.lat,
          lng: item.lng,
          label: `${item.jenisKejadian} - ${item.satker}`,
          color: getJenisKejadianColor(item.jenisKejadian),
          jenisKejadian: item.jenisKejadian,
          satker: item.satker,
          tanggal: item.tanggal,
          jam: item.jam,
          kronologi: item.kronologi,
          isPolres: false,
        }));
        
        setKejahatanMarkers(markers);
      } catch (error) {
        console.error("Error loading kejahatan data:", error);
        setKejahatanMarkers([]);
        setKejahatanData([]);
      } finally {
        setIsLoadingKejahatan(false);
      }
    }

    loadKejahatanData();
  }, [selectedPolres]);

  // Combine markers
  const allMarkers = [...polresMarkers, ...kejahatanMarkers];

  const handlePolresClick = (marker: MarkerItem) => {
    if (marker.isPolres) {
      // Toggle: jika polres yang sama diklik lagi, clear selection
      if (selectedPolres?.id === marker.id) {
        setSelectedPolres(null);
        setSelectedMarker(null);
      } else {
        setSelectedPolres(marker);
        setSelectedMarker(marker);
      }
    } else {
      // Klik pada marker kejahatan
      setSelectedMarker(marker);
    }
    // Tutup sidebar pada mobile setelah memilih marker
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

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
        {/* Hamburger Button */}
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          style={{
            display: "none",
            background: "transparent",
            border: "none",
            fontSize: 24,
            cursor: "pointer",
            color: "#202124",
            padding: "8px",
            marginRight: 12,
            borderRadius: 4,
          }}
          className="hamburger-btn"
        >
          {isSidebarOpen ? "✕" : "☰"}
        </button>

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
            <p style={{ fontSize: 13, color: "#5f6368", margin: 0 }} className="header-subtitle">
              Real-time location monitoring
            </p>
          </div>
        </div>
      </header>

      {/* Overlay untuk mobile */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.5)",
            zIndex: 998,
            display: "none",
          }}
          className="sidebar-overlay"
        />
      )}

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
          transition: "left 0.3s ease",
        }}
        className="sidebar"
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
              {selectedPolres ? `Kejahatan ${selectedPolres.label}` : "Cabang Polisi"}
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
              {selectedPolres ? `${kejahatanMarkers.length} kasus` : `${polresMarkers.length} cabang`}
            </span>
          </div>

          {selectedPolres && (
            <div style={{ marginBottom: 16 }}>
              <button
                onClick={() => {
                  setSelectedPolres(null);
                  setSelectedMarker(null);
                }}
                style={{
                  padding: "8px 12px",
                  background: "#f1f3f4",
                  border: "1px solid #dadce0",
                  borderRadius: 6,
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: 500,
                  color: "#202124",
                  width: "100%",
                }}
              >
                ← Kembali ke Daftar Cabang
              </button>
            </div>
          )}

          {isLoadingKejahatan && selectedPolres && (
            <div style={{ padding: "20px", textAlign: "center", color: "#5f6368" }}>
              Memuat data kejahatan...
            </div>
          )}

          {!selectedPolres ? (
            // Tampilkan daftar polres
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {polresMarkers.map((marker) => {
                // Di dalam blok !selectedPolres, tidak ada yang dipilih
                const isSelected = false;
                return (
                <button
                  key={marker.id}
                  onClick={() => handlePolresClick(marker)}
                  style={{
                    padding: "12px 16px",
                    background:
                      isSelected ? "#e8f0fe" : "#f8f9fa",
                    border:
                      isSelected
                        ? "2px solid #1a73e8"
                        : "2px solid transparent",
                    borderRadius: 8,
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "all 0.2s",
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.background = "#f1f3f4";
                      e.currentTarget.style.borderColor = "#dadce0";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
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
                        Klik untuk lihat kejahatan
                      </div>
                    </div>
                    {isSelected && (
                      <span style={{ fontSize: 16, color: "#1a73e8" }}>→</span>
                    )}
                  </div>
                </button>
                );
              })}
            </div>
          ) : (
            // Tampilkan daftar kejahatan
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {kejahatanMarkers.length === 0 && !isLoadingKejahatan && (
                <div style={{ padding: "20px", textAlign: "center", color: "#5f6368" }}>
                  Tidak ada data kejahatan untuk daerah ini
                </div>
              )}
              {kejahatanMarkers.map((marker) => {
                const kejahatan = kejahatanData.find(k => k.id === marker.id);
                return (
                  <button
                    key={marker.id}
                    onClick={() => handlePolresClick(marker)}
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
                      <span style={{ fontSize: 18 }}>
                        {getJenisKejadianIcon(marker.jenisKejadian || '')}
                      </span>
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
                        {kejahatan && (
                          <>
                            <div style={{ fontSize: 12, color: "#5f6368", marginBottom: 2 }}>
                              {kejahatan.tanggal} {kejahatan.jam && `• ${kejahatan.jam}`}
                            </div>
                            {kejahatan.kronologi && (
                              <div style={{ fontSize: 11, color: "#9aa0a6", marginTop: 4, 
                                overflow: "hidden", textOverflow: "ellipsis", 
                                display: "-webkit-box", WebkitLineClamp: 2, 
                                WebkitBoxOrient: "vertical" }}>
                                {kejahatan.kronologi}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                      {selectedMarker?.id === marker.id && (
                        <span style={{ fontSize: 16, color: "#1a73e8" }}>→</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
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
          transition: "left 0.3s ease",
        }}
        className="map-container"
      >
        <MapLibre3D markers={allMarkers} selectedMarker={selectedMarker} />
      </main>

      {/* Responsive Styles */}
      <style jsx>{`
        @media (max-width: 768px) {
          .hamburger-btn {
            display: block !important;
          }

          .header-subtitle {
            display: none !important;
          }

          .sidebar {
            left: ${isSidebarOpen ? "0" : "-320px"} !important;
            box-shadow: ${isSidebarOpen ? "4px 0 8px rgba(0,0,0,0.2)" : "none"} !important;
          }

          .sidebar-overlay {
            display: ${isSidebarOpen ? "block" : "none"} !important;
          }

          .map-container {
            left: 0 !important;
          }
        }

        @media (max-width: 480px) {
          .sidebar {
            width: 280px !important;
            left: ${isSidebarOpen ? "0" : "-280px"} !important;
          }
        }
      `}</style>
    </div>
  );
}
