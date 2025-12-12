import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents, CircleMarker, Polyline } from 'react-leaflet';
import { Coordinates, RouteData, SearchFilters } from '../types';
import { MapPin, Navigation, Car, Trash2, Filter } from 'lucide-react';

interface MapComponentProps {
  center: Coordinates;
  onCenterChange: (coords: Coordinates) => void;
  userLocation: Coordinates | null;
  routeData: RouteData | null;
  onClearRoute: () => void;
  activeFilters?: SearchFilters;
}

// Component to handle map movement events and Route fitting
const MapController: React.FC<{ 
  center: Coordinates; 
  onCenterChange: (coords: Coordinates) => void;
  routeData: RouteData | null;
}> = ({ center, onCenterChange, routeData }) => {
  const map = useMap();
  const [isProgrammaticMove, setIsProgrammaticMove] = useState(false);

  // Fit bounds when routeData changes
  useEffect(() => {
    if (routeData && routeData.coordinates.length > 0) {
      const bounds = routeData.coordinates.map(c => [c[0], c[1]] as [number, number]);
      map.fitBounds(bounds, { padding: [50, 50] });
      setIsProgrammaticMove(true);
    }
  }, [routeData, map]);

  // Update map view when center prop changes (only if not moving due to route fit)
  useEffect(() => {
    if (center && !isProgrammaticMove) {
      map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
    }
    setIsProgrammaticMove(false);
  }, [center, map]);

  useMapEvents({
    moveend: () => {
      // Don't trigger onCenterChange during flyTo/fitBounds animations immediately
      if (!isProgrammaticMove) {
        const newCenter = map.getCenter();
        onCenterChange({ lat: newCenter.lat, lng: newCenter.lng });
      }
    }
  });

  return null;
};

const MapComponent: React.FC<MapComponentProps> = ({ center, onCenterChange, userLocation, routeData, onClearRoute, activeFilters }) => {
  const [showTraffic, setShowTraffic] = useState(false);

  return (
    <div className="h-full w-full relative z-0">
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={13}
        scrollWheelZoom={true}
        className="h-full w-full"
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Traffic Layer Overlay */}
        {showTraffic && (
          <TileLayer
            url="https://mt0.google.com/vt?lyrs=m,traffic&x={x}&y={y}&z={z}"
            opacity={0.7}
            zIndex={10}
          />
        )}
        
        <MapController center={center} onCenterChange={onCenterChange} routeData={routeData} />

        {/* User Location Marker */}
        {userLocation && (
          <CircleMarker 
            center={[userLocation.lat, userLocation.lng]}
            radius={8}
            pathOptions={{ color: '#2563eb', fillColor: '#3b82f6', fillOpacity: 0.8 }}
          >
            <Popup>You are here</Popup>
          </CircleMarker>
        )}

        {/* Route Polyline */}
        {routeData && (
          <>
            <Polyline 
              positions={routeData.coordinates}
              pathOptions={{ color: '#3b82f6', weight: 6, opacity: 0.8 }}
            />
             {/* Start Marker */}
            <CircleMarker 
              center={routeData.coordinates[0]} 
              radius={6}
              pathOptions={{ color: 'green', fillColor: '#22c55e', fillOpacity: 1 }}
            />
             {/* End Marker */}
            <CircleMarker 
              center={routeData.coordinates[routeData.coordinates.length - 1]} 
              radius={6}
              pathOptions={{ color: 'red', fillColor: '#ef4444', fillOpacity: 1 }}
            />
          </>
        )}

      </MapContainer>
      
      {/* Center Indicator (Crosshair) - Hide if route is showing for cleaner view */}
      {!routeData && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none z-[400] text-blue-600 drop-shadow-md">
          <MapPin size={40} className="pb-4" fill="currentColor" fillOpacity={0.2} />
        </div>
      )}
      
      {/* Active Filters Overlay */}
      {activeFilters && (activeFilters.category !== 'All' || activeFilters.rating !== 'Any') && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[400] pointer-events-none">
           <div className="bg-white/90 backdrop-blur-md px-4 py-2 rounded-full shadow-md border border-gray-200 text-xs font-semibold text-gray-700 flex items-center gap-2">
             <Filter size={12} className="text-blue-500" />
             <span>
               {activeFilters.category !== 'All' ? activeFilters.category : 'Places'} 
               {activeFilters.rating !== 'Any' ? ` • ${activeFilters.rating}★+` : ''}
             </span>
           </div>
        </div>
      )}
      
      {/* Bottom Info Bar */}
      <div className="absolute bottom-6 left-6 z-[400] flex flex-col gap-2 pointer-events-none">
        <div className="bg-white/90 backdrop-blur-sm px-4 py-2 rounded-lg shadow-lg border border-gray-200 text-xs font-medium text-gray-600">
           Context Center: {center.lat.toFixed(4)}, {center.lng.toFixed(4)}
        </div>
        {routeData && (
           <div className="bg-blue-600/90 backdrop-blur-sm px-4 py-2 rounded-lg shadow-lg border border-blue-500 text-xs font-medium text-white flex gap-2 items-center">
             <Navigation size={14} />
             <span>Route: {(routeData.distance / 1000).toFixed(1)}km • {Math.round(routeData.duration / 60)} min</span>
           </div>
        )}
      </div>

      {/* Floating Controls */}
      <div className="absolute top-4 right-4 z-[400] flex flex-col gap-2">
         {/* Traffic Toggle */}
         <button 
          onClick={() => setShowTraffic(!showTraffic)}
          className={`p-3 rounded-lg shadow-lg transition-colors flex items-center justify-center ${
            showTraffic ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:text-blue-600'
          }`}
          title="Toggle Traffic Layer"
        >
          <Car size={20} />
        </button>

        {/* Clear Route */}
        {routeData && (
           <button 
            onClick={onClearRoute}
            className="p-3 bg-white rounded-lg shadow-lg text-red-500 hover:bg-red-50 transition-colors flex items-center justify-center"
            title="Clear Route"
          >
            <Trash2 size={20} />
          </button>
        )}
      </div>

    </div>
  );
};

export default MapComponent;
