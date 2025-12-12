import React, { useState } from 'react';
import { RouteData } from '../types';
import { ChevronDown, ChevronUp, Clock, Navigation, Map } from 'lucide-react';

interface RouteDetailsPanelProps {
  routes: RouteData[];
  selectedRouteIndex: number;
  onSelectRoute: (index: number) => void;
}

const RouteDetailsPanel: React.FC<RouteDetailsPanelProps> = ({ routes, selectedRouteIndex, onSelectRoute }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  if (!routes || routes.length === 0) return null;

  const currentRoute = routes[selectedRouteIndex];

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.round((seconds % 3600) / 60);
    if (hrs > 0) return `${hrs} hr ${mins} min`;
    return `${mins} min`;
  };

  const formatDist = (meters: number) => {
    if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
    return `${Math.round(meters)} m`;
  };

  return (
    <div className="bg-white border-t border-gray-200 shadow-up z-10 w-full animate-in slide-in-from-bottom duration-300">
      {/* Header / Main Summary */}
      <div className="p-4 flex flex-col gap-3">
        {routes.length > 1 && (
          <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-hide">
            {routes.map((r, idx) => (
              <button
                key={idx}
                onClick={() => onSelectRoute(idx)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  selectedRouteIndex === idx
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                 Route {idx + 1} ({formatTime(r.duration)})
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
           <div className="flex items-center gap-3">
             <div className="bg-green-100 p-2 rounded-full text-green-600">
               <Navigation size={20} />
             </div>
             <div>
               <div className="font-bold text-gray-800 text-lg leading-tight">
                 {formatTime(currentRoute.duration)}
               </div>
               <div className="text-sm text-gray-500 flex items-center gap-1">
                 {formatDist(currentRoute.distance)} • via {currentRoute.summary || 'fastest route'}
               </div>
             </div>
           </div>
           <button className="text-gray-400 hover:text-gray-600">
             {isExpanded ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
           </button>
        </div>
      </div>

      {/* Expanded Details */}
      {isExpanded && (
        <div className="max-h-[300px] overflow-y-auto border-t border-gray-100 bg-gray-50/50 p-2">
           <div className="space-y-1">
             {currentRoute.steps.map((step, idx) => (
               <div key={idx} className="flex gap-3 p-2 hover:bg-white rounded-lg transition-colors">
                 <div className="flex flex-col items-center mt-1">
                   <div className="w-2 h-2 rounded-full bg-gray-300"></div>
                   {idx < currentRoute.steps.length - 1 && (
                     <div className="w-0.5 h-full bg-gray-200 my-0.5"></div>
                   )}
                 </div>
                 <div className="flex-1">
                   <div className="text-sm text-gray-700 font-medium">{step.instruction}</div>
                   {step.distance > 0 && (
                     <div className="text-xs text-gray-400 mt-0.5">{formatDist(step.distance)}</div>
                   )}
                 </div>
               </div>
             ))}
             
             <div className="flex gap-3 p-2">
                <div className="flex flex-col items-center mt-1">
                   <div className="w-2 h-2 rounded-full bg-red-500"></div>
                </div>
                <div className="text-sm font-semibold text-gray-800">Arrive at destination</div>
             </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default RouteDetailsPanel;
