export interface KmlPoint {
  name: string;
  description?: string;
  lat: number;
  lng: number;
}

export interface KmlLine {
  name: string;
  description?: string;
  coords: [number, number][]; // [lat, lng]
  distanceMeters: number;
}

export interface ParsedKmlData {
  fileName: string;
  points: KmlPoint[];
  lines: KmlLine[];
  totalDistanceMeters: number;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineMeters(a: [number, number], b: [number, number]): number {
  const R = 6371000;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function parseCoordinateTuples(raw: string): [number, number][] {
  const tokens = raw.trim().split(/\s+/);
  const coords: [number, number][] = [];
  for (const token of tokens) {
    const parts = token.split(',');
    if (parts.length < 2) continue;
    const lng = Number(parts[0]);
    const lat = Number(parts[1]);
    if (!Number.isNaN(lat) && !Number.isNaN(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      coords.push([lat, lng]);
    }
  }
  return coords;
}

function computeLineDistance(coords: [number, number][]): number {
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    total += haversineMeters(coords[i - 1], coords[i]);
  }
  return total;
}

export function parseKmlText(xmlText: string, fileName: string): ParsedKmlData {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const placemarks = Array.from(doc.getElementsByTagName('Placemark'));

  const points: KmlPoint[] = [];
  const lines: KmlLine[] = [];

  for (const pm of placemarks) {
    const nameEl = pm.getElementsByTagName('name')[0];
    const descEl = pm.getElementsByTagName('description')[0];
    const name = nameEl?.textContent?.trim() || 'Placemark';
    const description = descEl?.textContent?.trim() || undefined;

    const pointEls = Array.from(pm.getElementsByTagName('Point'));
    for (const pt of pointEls) {
      const coordEl = pt.getElementsByTagName('coordinates')[0];
      if (!coordEl?.textContent) continue;
      const parsed = parseCoordinateTuples(coordEl.textContent);
      if (parsed.length > 0) {
        points.push({ name, description, lat: parsed[0][0], lng: parsed[0][1] });
      }
    }

    const lineEls = Array.from(pm.getElementsByTagName('LineString'));
    for (const ln of lineEls) {
      const coordEl = ln.getElementsByTagName('coordinates')[0];
      if (!coordEl?.textContent) continue;
      const coords = parseCoordinateTuples(coordEl.textContent);
      if (coords.length >= 2) {
        lines.push({
          name,
          description,
          coords,
          distanceMeters: computeLineDistance(coords),
        });
      }
    }
  }

  // Fallback: if KML has raw <LineString> outside <Placemark>
  if (placemarks.length === 0) {
    const rawLines = Array.from(doc.getElementsByTagName('LineString'));
    rawLines.forEach((ln, idx) => {
      const coordEl = ln.getElementsByTagName('coordinates')[0];
      if (!coordEl?.textContent) return;
      const coords = parseCoordinateTuples(coordEl.textContent);
      if (coords.length >= 2) {
        lines.push({
          name: `Jalur ${idx + 1}`,
          coords,
          distanceMeters: computeLineDistance(coords),
        });
      }
    });
  }

  const totalDistanceMeters = Math.round(
    lines.reduce((sum, l) => sum + l.distanceMeters, 0)
  );

  return {
    fileName,
    points,
    lines,
    totalDistanceMeters,
  };
}
