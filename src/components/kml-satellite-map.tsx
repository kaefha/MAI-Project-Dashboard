'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { ParsedKmlData } from '@/lib/kml-parser';

interface KmlSatelliteMapProps {
  planKml?: ParsedKmlData | null;
  surveiKml?: ParsedKmlData | null;
  heightClass?: string;
}

export default function KmlSatelliteMap({
  planKml,
  surveiKml,
  heightClass = 'h-80',
}: KmlSatelliteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const baseLayersRef = useRef<{
    satellite: L.LayerGroup;
    street: L.TileLayer;
  } | null>(null);
  const [mapMode, setMapMode] = useState<'satellite' | 'street'>('satellite');

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const esriImagery = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
      }
    );

    const esriLabels = L.tileLayer(
      'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        opacity: 0.85,
      }
    );

    const satelliteGroup = L.layerGroup([esriImagery, esriLabels]);

    const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    });

    const map = L.map(containerRef.current, {
      center: [3.5952, 98.6722], // Default Medan / Indonesia
      zoom: 13,
      layers: [satelliteGroup],
    });

    const overlayGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    overlayGroupRef.current = overlayGroup;
    baseLayersRef.current = { satellite: satelliteGroup, street: streetLayer };

    return () => {
      map.remove();
      mapRef.current = null;
      overlayGroupRef.current = null;
      baseLayersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layers = baseLayersRef.current;
    if (!map || !layers) return;

    if (mapMode === 'satellite') {
      if (map.hasLayer(layers.street)) map.removeLayer(layers.street);
      if (!map.hasLayer(layers.satellite)) map.addLayer(layers.satellite);
    } else {
      if (map.hasLayer(layers.satellite)) map.removeLayer(layers.satellite);
      if (!map.hasLayer(layers.street)) map.addLayer(layers.street);
    }
  }, [mapMode]);

  useEffect(() => {
    const map = mapRef.current;
    const group = overlayGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const allCoords: [number, number][] = [];

    const drawKml = (
      kml: ParsedKmlData | null | undefined,
      color: string,
      labelPrefix: string,
      dashArray?: string
    ) => {
      if (!kml) return;

      for (const line of kml.lines) {
        if (line.coords.length === 0) continue;
        allCoords.push(...line.coords);
        L.polyline(line.coords, {
          color,
          weight: 4,
          opacity: 0.92,
          dashArray,
        })
          .bindPopup(
            `<div style="font-size:12px;"><strong>[${labelPrefix}] ${line.name}</strong><br/>Panjang: ${Math.round(
              line.distanceMeters
            ).toLocaleString('id-ID')} m</div>`
          )
          .addTo(group);
      }

      for (const pt of kml.points) {
        allCoords.push([pt.lat, pt.lng]);
        L.circleMarker([pt.lat, pt.lng], {
          radius: 5.5,
          color: '#ffffff',
          weight: 1.5,
          fillColor: color,
          fillOpacity: 0.95,
        })
          .bindPopup(
            `<div style="font-size:12px;"><strong>[${labelPrefix}] ${pt.name}</strong>${
              pt.description ? `<br/>${pt.description}` : ''
            }<br/><span style="color:#666;">${pt.lat.toFixed(6)}, ${pt.lng.toFixed(6)}</span></div>`
          )
          .addTo(group);
      }
    };

    drawKml(planKml, '#38bdf8', 'KML Plan', '6 5');
    drawKml(surveiKml, '#22c55e', 'KML Survei');

    if (allCoords.length > 0) {
      const bounds = L.latLngBounds(allCoords);
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 18 });
    }
  }, [planKml, surveiKml]);

  const planDist = planKml?.totalDistanceMeters ?? 0;
  const surveiDist = surveiKml?.totalDistanceMeters ?? 0;
  const diffDist = surveiKml && planKml ? surveiDist - planDist : null;

  return (
    <div className="rounded-lg border overflow-hidden bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2 text-[9.5pt]">
        <div className="flex flex-wrap items-center gap-3">
          {planKml && (
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-4 h-0.5 border-t-2 border-dashed border-sky-400" />
              <strong>Plan:</strong> {planDist.toLocaleString('id-ID')} m ({planKml.points.length} titik)
            </span>
          )}
          {surveiKml && (
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-4 h-0.5 bg-green-500" />
              <strong>Survei:</strong> {surveiDist.toLocaleString('id-ID')} m ({surveiKml.points.length} titik)
            </span>
          )}
          {diffDist !== null && (
            <span
              className={`font-semibold ${
                diffDist > 0 ? 'text-amber-600' : diffDist < 0 ? 'text-emerald-600' : 'text-muted-foreground'
              }`}
            >
              Selisih: {diffDist > 0 ? '+' : ''}
              {diffDist.toLocaleString('id-ID')} m
            </span>
          )}
          {!planKml && !surveiKml && (
            <span className="text-muted-foreground">
              Upload file <code>.kml</code> pada KML Plan atau KML Survei untuk melihat trace rute Satelit.
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 rounded-md border bg-background p-0.5">
          <button
            type="button"
            onClick={() => setMapMode('satellite')}
            className={`rounded px-2 py-0.5 text-[9pt] font-medium transition-colors ${
              mapMode === 'satellite'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Satelit (Earth)
          </button>
          <button
            type="button"
            onClick={() => setMapMode('street')}
            className={`rounded px-2 py-0.5 text-[9pt] font-medium transition-colors ${
              mapMode === 'street'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Peta Jalan
          </button>
        </div>
      </div>
      <div ref={containerRef} className={`w-full ${heightClass} z-0`} />
    </div>
  );
}
