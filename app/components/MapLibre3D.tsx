"use client";

import { useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import { getJenisKejadianIcon } from "../utils/excelReader";

export type MarkerItem = {
  id: string;
  lat: number;
  lng: number;
  label?: string;
  color?: string; // Warna marker (hex)
  jenisKejadian?: string; // Curat, Curanmor, Curas
  isPolres?: boolean; // Flag untuk membedakan marker polres dengan kejahatan
  satker?: string;
  tanggal?: string;
  jam?: string;
  kronologi?: string;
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
  const detailBoxRef = useRef<HTMLDivElement | null>(null);
  const [maplibre, setMaplibre] = useState<any>(null);
  const [mapStyle, setMapStyle] = useState<"street" | "satellite">("street");
  const [isMapReady, setIsMapReady] = useState(false);
  const [is3D, setIs3D] = useState(false);
  const [showDetailBox, setShowDetailBox] = useState(true);
  const [detailBoxPosition, setDetailBoxPosition] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [locationAddress, setLocationAddress] = useState<string>("");
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);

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

    // Hapus semua marker yang ada
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    // Buat marker baru
    markers.forEach((m) => {
      const isSelected = selectedMarker?.id === m.id;
      // Buat custom HTML untuk marker dengan warna
      const markerColor = m.color || (m.isPolres ? '#1a73e8' : '#ef4444');
      
      // Ukuran marker: lebih besar jika dipilih
      let markerSize: number;
      if (isSelected) {
        markerSize = m.isPolres ? 36 : 24; // Marker dipilih: lebih besar
      } else {
        markerSize = m.isPolres ? 20 : 12; // Marker normal
      }
      
      const el = document.createElement('div');
      el.className = 'custom-marker';
      el.style.width = `${markerSize}px`;
      el.style.height = `${markerSize}px`;
      el.style.borderRadius = '50%';
      el.style.backgroundColor = markerColor;
      // Border untuk marker yang dipilih: border putih + border merah tebal di luar
      if (isSelected) {
        el.style.border = '4px solid white';
        el.style.boxShadow = '0 0 0 4px #ef4444, 0 4px 12px rgba(0,0,0,0.5)'; // Border merah tebal + shadow
      } else {
        el.style.border = '2px solid white';
        el.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)';
      }
      el.style.cursor = 'pointer';
      el.style.zIndex = isSelected ? '1000' : '100';
      // Hapus transition untuk mencegah marker bergerak saat zoom/transisi
      // el.style.transition = 'all 0.3s ease';
      
      // Icon berbeda untuk marker yang dipilih
      if (m.isPolres) {
        if (isSelected) {
          el.innerHTML = '🏢'; // Icon berbeda untuk polres yang dipilih
          el.style.fontSize = '24px';
        } else {
          el.innerHTML = '🚓';
          el.style.fontSize = '14px';
        }
        el.style.display = 'flex';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';
        el.style.padding = '2px';
      } else {
        // Untuk kejahatan, gunakan icon sesuai jenis kejadian
        const icon = m.jenisKejadian ? getJenisKejadianIcon(m.jenisKejadian) : '📍';
        el.innerHTML = icon;
        if (isSelected) {
          el.style.fontSize = '20px';
        } else {
          el.style.fontSize = '16px';
        }
        el.style.display = 'flex';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';
      }

      // Buat popup dengan informasi lengkap
      let popupContent = `<div style="color: black; font-weight: 600; margin-bottom: 6px; font-size: 14px;">${m.label ?? m.id}</div>`;
      if (m.jenisKejadian) {
        const color = m.color || '#ef4444';
        popupContent += `<div style="color: ${color}; font-size: 12px; font-weight: 600; margin-bottom: 4px;">${m.jenisKejadian}</div>`;
      }
      popupContent += `<div style="color: #666; font-size: 11px; margin-top: 4px; font-family: monospace;">${m.lat.toFixed(4)}, ${m.lng.toFixed(4)}</div>`;

      const popup = new maplibre.Popup({
        closeButton: true,
        closeOnClick: false,
      }).setHTML(popupContent);

      const marker = new maplibre.Marker({ 
        element: el,
        anchor: 'center', // Anchor di center untuk posisi yang stabil
      })
        .setLngLat([m.lng, m.lat])
        .setPopup(popup)
        .addTo(map);

      markersRef.current.push(marker);
    });
  }, [maplibre, markers, selectedMarker]);

  // Fly to selected marker dan reset detail box
  useEffect(() => {
    if (!mapRef.current || !selectedMarker) {
      setShowDetailBox(false);
      setLocationAddress("");
      return;
    }

    const map = mapRef.current;
    map.flyTo({
      center: [selectedMarker.lng, selectedMarker.lat],
      zoom: 14,
      duration: 1500,
      essential: true,
    });
    
    // Tampilkan detail box saat marker dipilih dan reset posisi ke kanan atas
    setShowDetailBox(true);
    setDetailBoxPosition(null); // Reset ke posisi default (kanan atas)

    // Fetch alamat dari koordinat menggunakan Nominatim API
    const fetchAddress = async () => {
      setIsLoadingAddress(true);
      setLocationAddress("");
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${selectedMarker.lat}&lon=${selectedMarker.lng}&zoom=18&addressdetails=1`,
          {
            headers: {
              'Accept-Language': 'id',
            }
          }
        );
        const data = await response.json();
        
        if (data && data.address) {
          const address = data.address;
          const parts = [];
          
          // Ambil nama jalan
          if (address.road) parts.push(address.road);
          
          // Ambil kelurahan/desa
          if (address.village) parts.push(address.village);
          else if (address.suburb) parts.push(address.suburb);
          else if (address.neighbourhood) parts.push(address.neighbourhood);
          
          // Ambil kecamatan
          if (address.municipality) parts.push(address.municipality);
          else if (address.city_district) parts.push(address.city_district);
          
          // Ambil kota/kabupaten
          if (address.city) parts.push(address.city);
          else if (address.town) parts.push(address.town);
          else if (address.county) parts.push(address.county);
          
          // Ambil provinsi
          if (address.state) parts.push(address.state);
          
          const fullAddress = parts.length > 0 ? parts.join(", ") : data.display_name;
          setLocationAddress(fullAddress);
        } else {
          setLocationAddress("Alamat tidak ditemukan");
        }
      } catch (error) {
        console.error("Error fetching address:", error);
        setLocationAddress("Gagal memuat alamat");
      } finally {
        setIsLoadingAddress(false);
      }
    };

    fetchAddress();
  }, [selectedMarker]);

  // Handle drag untuk detail box - hanya di border
  const handleBorderMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation(); // Prevent event bubbling
    
    setIsDragging(true);
    const rect = detailBoxRef.current?.getBoundingClientRect();
    const containerRect = mapContainerRef.current?.getBoundingClientRect();
    
    if (rect && containerRect) {
      // Hitung posisi saat ini - default kanan atas
      const currentX = detailBoxPosition?.x ?? (containerRect.width - rect.width - 20);
      const currentY = detailBoxPosition?.y ?? 20;
      
      // Simpan offset dari posisi mouse ke posisi box
      setDragStart({
        x: e.clientX - containerRect.left - currentX,
        y: e.clientY - containerRect.top - currentY,
      });
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !dragStart || !detailBoxRef.current || !mapContainerRef.current) return;
      
      const containerRect = mapContainerRef.current.getBoundingClientRect();
      const boxRect = detailBoxRef.current.getBoundingClientRect();
      
      // Hitung posisi baru berdasarkan posisi mouse saat ini
      // Kurangi dengan offset yang disimpan saat mouse down
      let newX = e.clientX - containerRect.left - dragStart.x;
      let newY = e.clientY - containerRect.top - dragStart.y;
      
      // Batasi agar tidak keluar dari container
      const maxX = containerRect.width - boxRect.width;
      const maxY = containerRect.height - boxRect.height;
      
      newX = Math.max(0, Math.min(maxX, newX));
      newY = Math.max(0, Math.min(maxY, newY));
      
      setDetailBoxPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setDragStart(null);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      // Prevent default untuk smooth dragging
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'grabbing';
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
      };
    }
  }, [isDragging, dragStart]);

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
        className="map-controls"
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

      {/* Detail Box untuk marker yang dipilih */}
      {selectedMarker && showDetailBox && (
        <div
          ref={detailBoxRef}
          style={{
            position: "absolute",
            top: detailBoxPosition ? `${detailBoxPosition.y}px` : "20px",
            right: detailBoxPosition ? "auto" : "20px",
            left: detailBoxPosition ? `${detailBoxPosition.x}px` : "auto",
            background: "white",
            borderRadius: 12,
            boxShadow: "0 4px 16px rgba(0,0,0,0.3)",
            padding: 0,
            maxWidth: "400px",
            width: "90%",
            zIndex: 2000,
            border: "4px solid #1a73e8",
            cursor: isDragging ? "grabbing" : "default",
            overflow: "hidden",
          }}
          className="detail-box"
        >
          {/* Border drag areas - hanya di pinggir border */}
          {/* Top border */}
          <div
            onMouseDown={handleBorderMouseDown}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "8px",
              cursor: isDragging ? "grabbing" : "grab",
              zIndex: 10,
              userSelect: "none",
            }}
          />
          {/* Right border */}
          <div
            onMouseDown={handleBorderMouseDown}
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              width: "8px",
              cursor: isDragging ? "grabbing" : "grab",
              zIndex: 10,
              userSelect: "none",
            }}
          />
          {/* Bottom border */}
          <div
            onMouseDown={handleBorderMouseDown}
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: "8px",
              cursor: isDragging ? "grabbing" : "grab",
              zIndex: 10,
              userSelect: "none",
            }}
          />
          {/* Left border */}
          <div
            onMouseDown={handleBorderMouseDown}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              bottom: 0,
              width: "8px",
              cursor: isDragging ? "grabbing" : "grab",
              zIndex: 10,
              userSelect: "none",
            }}
          />
          
          {/* Content area */}
          <div
            style={{
              position: "relative",
              zIndex: 2,
              background: "white",
              padding: "20px",
              pointerEvents: "auto",
              userSelect: "text",
              WebkitUserSelect: "text",
              MozUserSelect: "text",
              msUserSelect: "text",
            }}
          >
            {/* Header dengan tombol close */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
            <h3
              style={{
                fontSize: 18,
                fontWeight: 600,
                color: "#202124",
                margin: 0,
              }}
            >
              {selectedMarker.isPolres ? "📍 " : "⚠️ "}
              {selectedMarker.label || selectedMarker.id}
            </h3>
            <button
              onClick={() => setShowDetailBox(false)}
              style={{
                background: "transparent",
                border: "none",
                fontSize: 24,
                cursor: "pointer",
                color: "#5f6368",
                padding: "0 8px",
                lineHeight: 1,
                borderRadius: 4,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#f1f3f4";
                e.currentTarget.style.color = "#202124";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.color = "#5f6368";
              }}
            >
              ×
            </button>
          </div>

          {/* Detail Content */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {/* Lokasi/Alamat */}
            <div>
              <div
                style={{
                  fontSize: 12,
                  color: "#5f6368",
                  marginBottom: 4,
                  fontWeight: 500,
                }}
              >
                📍 Lokasi
              </div>
              {isLoadingAddress ? (
                <div style={{ fontSize: 13, color: "#9aa0a6", fontStyle: "italic" }}>
                  Memuat alamat...
                </div>
              ) : locationAddress ? (
                <div
                  style={{
                    fontSize: 13,
                    color: "#202124",
                    lineHeight: 1.5,
                  }}
                >
                  {locationAddress}
                </div>
              ) : (
                <div style={{ fontSize: 13, color: "#9aa0a6", fontStyle: "italic" }}>
                  Alamat tidak tersedia
                </div>
              )}
            </div>

            {selectedMarker.jenisKejadian && (
              <div>
                <div
                  style={{
                    fontSize: 12,
                    color: "#5f6368",
                    marginBottom: 4,
                    fontWeight: 500,
                  }}
                >
                  Jenis Kejadian
                </div>
                <div
                  style={{
                    fontSize: 14,
                    color: selectedMarker.color || "#ef4444",
                    fontWeight: 600,
                  }}
                >
                  {selectedMarker.jenisKejadian}
                </div>
              </div>
            )}

            {selectedMarker.satker && (
              <div>
                <div
                  style={{
                    fontSize: 12,
                    color: "#5f6368",
                    marginBottom: 4,
                    fontWeight: 500,
                  }}
                >
                  Satker
                </div>
                <div style={{ fontSize: 14, color: "#202124" }}>
                  {selectedMarker.satker}
                </div>
              </div>
            )}

            {(selectedMarker.tanggal || selectedMarker.jam) && (
              <div>
                <div
                  style={{
                    fontSize: 12,
                    color: "#5f6368",
                    marginBottom: 4,
                    fontWeight: 500,
                  }}
                >
                  Waktu Kejadian
                </div>
                <div style={{ fontSize: 14, color: "#202124" }}>
                  {selectedMarker.tanggal}
                  {selectedMarker.jam && ` • ${selectedMarker.jam}`}
                </div>
              </div>
            )}

            {selectedMarker.kronologi && (
              <div>
                <div
                  style={{
                    fontSize: 12,
                    color: "#5f6368",
                    marginBottom: 4,
                    fontWeight: 500,
                  }}
                >
                  Kronologi
                </div>
                <div
                  style={{
                    fontSize: 14,
                    color: "#202124",
                    lineHeight: 1.5,
                    maxHeight: "150px",
                    overflowY: "auto",
                  }}
                >
                  {selectedMarker.kronologi}
                </div>
              </div>
            )}

            {/* Koordinat */}
            <div>
              <div
                style={{
                  fontSize: 12,
                  color: "#5f6368",
                  marginBottom: 4,
                  fontWeight: 500,
                }}
              >
                Koordinat
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "#666",
                  fontFamily: "monospace",
                }}
              >
                {selectedMarker.lat.toFixed(6)}, {selectedMarker.lng.toFixed(6)}
              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* Responsive Styles untuk Detail Box */}
      <style jsx>{`
        @media (max-width: 768px) {
          .detail-box {
            max-width: calc(100% - 40px) !important;
            left: 20px !important;
            right: 20px !important;
            width: auto !important;
          }

          .map-controls {
            bottom: 10px !important;
            left: 10px !important;
            gap: 6px !important;
          }

          .map-controls button {
            padding: 8px 12px !important;
            font-size: 13px !important;
          }
        }

        @media (max-width: 480px) {
          .detail-box {
            max-width: calc(100% - 20px) !important;
            left: 10px !important;
            right: 10px !important;
            top: auto !important;
            bottom: 70px !important;
          }

          .map-controls {
            flex-direction: column !important;
            gap: 4px !important;
          }

          .map-controls button {
            padding: 6px 10px !important;
            font-size: 12px !important;
            min-width: 70px;
          }
        }
      `}</style>
    </div>
  );
}
