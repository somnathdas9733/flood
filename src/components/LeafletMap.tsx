"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { TriageIncident, UrgencyLevel } from "@/lib/triage/types";

interface LeafletMapProps {
  incidents: TriageIncident[];
}

const URGENCY_COLORS: Record<UrgencyLevel, string> = {
  Critical: "#ef4444",
  High: "#f97316",
  Medium: "#eab308",
  Low: "#38bdf8",
};

export default function LeafletMap({ incidents }: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Strictly plot ONLY confirmed incidents with non-null location and coordinates
  const mappableIncidents = incidents.filter(
    (inc) =>
      inc.status === "confirmed" &&
      inc.location !== null &&
      inc.lat !== null &&
      inc.lng !== null
  );

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [22.45, 88.38],
      zoom: 9,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    if (mappableIncidents.length === 0) {
      return;
    }

    const bounds: L.LatLngExpression[] = [];

    for (const inc of mappableIncidents) {
      const lat = inc.lat!;
      const lng = inc.lng!;
      bounds.push([lat, lng]);

      const color = URGENCY_COLORS[inc.urgency];
      const marker = L.circleMarker([lat, lng], {
        radius: inc.urgency === "Critical" ? 11 : 9,
        fillColor: color,
        color: "#0f172a",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9,
      });

      const popupHtml = `
        <div style="font-family: system-ui, sans-serif; min-width: 190px; color: #0f172a;">
          <div style="font-weight: 700; font-size: 13px; margin-bottom: 4px;">
            ${inc.location}
          </div>
          <div style="font-size: 12px; margin-bottom: 4px;">
            <strong>Urgency:</strong> ${inc.urgency} &bull;
            <strong>Reports:</strong> ${inc.report_count}
          </div>
          ${
            inc.people_count
              ? `<div style="font-size: 12px;"><strong>People:</strong> ${inc.people_count}</div>`
              : ""
          }
          ${
            inc.injuries
              ? `<div style="font-size: 12px; color: #b91c1c;"><strong>Injuries:</strong> ${inc.injuries}</div>`
              : ""
          }
          <div style="font-size: 11px; margin-top: 6px; color: #334155;">
            ${inc.suggested_teams.slice(0, 2).join("<br/>")}
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.addTo(layerGroup);
    }

    if (bounds.length === 1) {
      map.setView(bounds[0], 12, { animate: true });
    } else if (bounds.length > 1) {
      map.fitBounds(bounds as L.LatLngBoundsExpression, {
        padding: [36, 36],
        maxZoom: 13,
      });
    }
  }, [mappableIncidents]);

  return (
    <div
      ref={containerRef}
      className="h-80 w-full rounded-lg border border-white/[0.08] bg-[#0d0d0f] z-0"
      aria-label="Confirmed Disaster Incident Map"
    />
  );
}
