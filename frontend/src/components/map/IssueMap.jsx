import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from './leafletSetup';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../common/StatusBadge';

// Fix default marker icon paths for Vite/Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function createColoredPin(color = '#2563eb') {
  return L.divIcon({
    className: 'custom-civic-pin',
    html: `<div style="width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};border:2.5px solid #ffffff;box-shadow:0 3px 8px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26],
  });
}

function MapCenterUpdater({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && Array.isArray(center) && center.length === 2) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
}

function LocationClickHandler({ onSelect }) {
  useMapEvents({
    click(e) {
      if (onSelect) {
        onSelect({ latitude: e.latlng.lat, longitude: e.latlng.lng });
      }
    },
  });
  return null;
}

function ClusteredMarkers({ issues, onSelectIssue }) {
  const map = useMap();

  useEffect(() => {
    const createCluster = L.markerClusterGroup || window.L?.markerClusterGroup;
    const clusterGroup =
      typeof createCluster === 'function'
        ? createCluster({
            chunkedLoading: true,
            maxClusterRadius: 45,
          })
        : L.layerGroup();

    issues.forEach((issue) => {
      const coords = issue.location?.coordinates;
      if (!coords || coords.length !== 2) return;
      const [lng, lat] = coords;
      const pinColor = issue.category?.color || '#2563eb';
      const marker = L.marker([lat, lng], { icon: createColoredPin(pinColor) });

      marker.on('click', () => {
        onSelectIssue(issue);
      });

      clusterGroup.addLayer(marker);
    });

    map.addLayer(clusterGroup);
    return () => {
      map.removeLayer(clusterGroup);
    };
  }, [issues, map, onSelectIssue]);

  return null;
}

export function IssueMap({
  center = [12.9716, 77.5946],
  zoom = 13,
  height = '380px',
  selectable = false,
  selectedPosition = null,
  onSelectLocation = null,
  issues = [],
  clustered = false,
  onSelectIssue = null,
}) {
  const mapCenter = selectedPosition
    ? [selectedPosition.latitude, selectedPosition.longitude]
    : center;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 shadow-sm" style={{ height }}>
      <MapContainer center={mapCenter} zoom={zoom} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapCenterUpdater center={mapCenter} />

        {selectable && <LocationClickHandler onSelect={onSelectLocation} />}

        {selectable && selectedPosition && (
          <Marker position={[selectedPosition.latitude, selectedPosition.longitude]}>
            <Popup>Selected Issue Location</Popup>
          </Marker>
        )}

        {clustered && onSelectIssue ? (
          <ClusteredMarkers issues={issues} onSelectIssue={onSelectIssue} />
        ) : (
          issues.map((issue) => {
            const coords = issue.location?.coordinates;
            if (!coords || coords.length !== 2) return null;
            const [lng, lat] = coords;
            return (
              <Marker
                key={issue._id}
                position={[lat, lng]}
                icon={createColoredPin(issue.category?.color || '#2563eb')}
              >
                <Popup>
                  <div className="min-w-[180px] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-500">{issue.referenceId}</span>
                      <StatusBadge status={issue.status} />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{issue.title}</p>
                    <p className="text-xs text-slate-600">
                      {issue.categoryName} · {issue.address?.locality}
                    </p>
                    <Link
                      to={`/issues/${issue._id}`}
                      className="inline-block text-xs font-semibold text-blue-600 hover:underline"
                    >
                      View details →
                    </Link>
                  </div>
                </Popup>
              </Marker>
            );
          })
        )}
      </MapContainer>
    </div>
  );
}
