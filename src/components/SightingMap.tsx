import { useEffect, useState } from "react";
import { MapContainer, TileLayer, useMapEvents, Marker } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export type LatLng = { lat: number; lng: number };

// Glowing toxic-green pin built as inline SVG via DivIcon
const pinIcon = L.divIcon({
  className: "aegis-pin",
  html: `
    <div style="position:relative;width:28px;height:28px;transform:translate(-50%,-100%);">
      <div style="position:absolute;left:50%;top:50%;width:36px;height:36px;border-radius:50%;
        background:radial-gradient(circle, oklch(0.78 0.20 150 / 0.55) 0%, transparent 70%);
        transform:translate(-50%,-50%);animation:aegisPulse 1.6s ease-out infinite;"></div>
      <svg viewBox="0 0 24 24" width="28" height="28" style="position:relative;filter:drop-shadow(0 0 6px oklch(0.78 0.20 150));">
        <path d="M12 2 C7 2 3 6 3 11 c0 7 9 11 9 11 s9-4 9-11 c0-5-4-9-9-9 z"
          fill="oklch(0.78 0.20 150 / 0.25)" stroke="oklch(0.78 0.20 150)" stroke-width="1.5"/>
        <circle cx="12" cy="11" r="3" fill="oklch(0.78 0.20 150)"/>
      </svg>
    </div>
    <style>
      @keyframes aegisPulse {
        0% { transform: translate(-50%,-50%) scale(0.6); opacity: 1; }
        100% { transform: translate(-50%,-50%) scale(2.4); opacity: 0; }
      }
    </style>
  `,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

function ClickCatcher({ onPick }: { onPick: (p: LatLng) => void }) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

export function SightingMap({
  value,
  onChange,
}: {
  value: LatLng | null;
  onChange: (p: LatLng) => void;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className="flex h-[420px] items-center justify-center rounded border border-toxic/30 bg-background/60 text-[10px] tracking-[0.25em] text-toxic-dim">
        BOOTING TACTICAL OVERLAY...
      </div>
    );
  }

  return (
    <div className="relative h-[420px] overflow-hidden rounded border border-toxic/40 bg-background/60">
      <MapContainer
        center={[51.5074, -0.1278]}
        zoom={5}
        scrollWheelZoom
        style={{ height: "100%", width: "100%", background: "#0a0f14" }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        <ClickCatcher onPick={onChange} />
        {value && <Marker position={[value.lat, value.lng]} icon={pinIcon} />}
      </MapContainer>

      {/* HUD overlay */}
      <div className="pointer-events-none absolute left-3 top-3 z-[400] flex items-center gap-2 rounded border border-toxic/40 bg-background/80 px-2 py-1 text-[10px] tracking-[0.25em] text-toxic backdrop-blur">
        <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-toxic" />
        TACTICAL OVERLAY · CLICK TO LOCK
      </div>
      <div className="pointer-events-none absolute right-3 top-3 z-[400] rounded border border-toxic/30 bg-background/80 px-2 py-1 text-[10px] tracking-widest text-toxic-dim backdrop-blur">
        DATUM: WGS84
      </div>
    </div>
  );
}
