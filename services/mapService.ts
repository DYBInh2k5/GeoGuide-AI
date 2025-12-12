import { Coordinates, RouteData, RouteStep } from '../types';

// Using Nominatim for Geocoding (OpenStreetMap)
const GEOCODE_API = 'https://nominatim.openstreetmap.org/search';
// Using OSRM for Routing (Open Source Routing Machine)
const ROUTE_API = 'https://router.project-osrm.org/route/v1/driving';

export const geocodeLocation = async (query: string): Promise<Coordinates | null> => {
  try {
    const response = await fetch(`${GEOCODE_API}?format=json&q=${encodeURIComponent(query)}&limit=1`);
    const data = await response.json();
    
    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon)
      };
    }
    return null;
  } catch (error) {
    console.error("Geocoding error:", error);
    return null;
  }
};

const formatInstruction = (maneuver: any, name: string): string => {
  const type = maneuver.type;
  const modifier = maneuver.modifier;
  const roadName = name || 'the road';

  if (type === 'depart') return `Head ${modifier || ''} on ${roadName}`;
  if (type === 'arrive') return `Arrive at destination`;
  if (type === 'roundabout') return `Enter roundabout and take exit ${maneuver.exit}`;
  
  const action = type === 'turn' ? 'Turn' : type === 'merge' ? 'Merge' : type === 'fork' ? 'Keep' : type;
  const direction = modifier ? modifier.replace('_', ' ') : '';
  
  // Clean up formatting
  const text = `${action} ${direction}`.trim();
  
  if (name) return `${text} onto ${name}`;
  return text;
};

export const getRoute = async (start: Coordinates, end: Coordinates): Promise<RouteData[] | null> => {
  try {
    // OSRM expects "lon,lat"
    const startStr = `${start.lng},${start.lat}`;
    const endStr = `${end.lng},${end.lat}`;
    // Add steps=true and alternatives=true
    const url = `${ROUTE_API}/${startStr};${endStr}?overview=full&geometries=geojson&steps=true&alternatives=true`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
      // Parse all routes
      return data.routes.map((route: any) => {
        const coordinates = route.geometry.coordinates.map((coord: number[]) => [coord[1], coord[0]] as [number, number]);
        
        const steps: RouteStep[] = [];
        if (route.legs && route.legs.length > 0) {
          route.legs[0].steps.forEach((step: any) => {
            steps.push({
              instruction: formatInstruction(step.maneuver, step.name),
              distance: step.distance,
              duration: step.duration
            });
          });
        }

        return {
          coordinates,
          duration: route.duration,
          distance: route.distance,
          summary: route.legs[0]?.summary || 'Route',
          steps
        };
      });
    }
    return null;
  } catch (error) {
    console.error("Routing error:", error);
    return null;
  }
};

/**
 * Extracts origin and destination from a Google Maps URI if present.
 * Example URI: https://www.google.com/maps/dir/San+Francisco,+CA/Los+Angeles,+CA
 */
export const extractRouteFromURI = (uri: string): { origin: string, destination: string } | null => {
  try {
    const url = new URL(uri);
    if (url.pathname.startsWith('/maps/dir/')) {
      const parts = url.pathname.split('/').filter(p => p);
      // Expected format: maps, dir, Origin, Destination
      // parts[0] = maps, parts[1] = dir
      if (parts.length >= 4) {
        return {
          origin: decodeURIComponent(parts[2].replace(/\+/g, ' ')),
          destination: decodeURIComponent(parts[3].replace(/\+/g, ' '))
        };
      }
    }
  } catch (e) {
    // invalid url
  }
  return null;
};
