import React, { useState, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid'; 
import MapComponent from './components/MapComponent';
import ChatMessage from './components/ChatMessage';
import RouteDetailsPanel from './components/RouteDetailsPanel';
import { sendMessageToGemini } from './services/geminiService';
import { geocodeLocation, getRoute, extractRouteFromURI } from './services/mapService';
import { Coordinates, Message, ChatMode, RouteData, PlaceCategory, MinRating, SearchFilters } from './types';
import { Send, Map as MapIcon, Sparkles, Navigation, Star } from 'lucide-react';

// Default to San Francisco if geolocation fails
const DEFAULT_CENTER: Coordinates = { lat: 37.7749, lng: -122.4194 };

const CATEGORIES: PlaceCategory[] = ['All', 'Restaurant', 'Cafe', 'Park', 'Hotel', 'Attraction'];
const RATINGS: MinRating[] = ['Any', '4.0', '4.5'];

const App: React.FC = () => {
  // State
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "Hello! I'm GeoGuide. I can help you find places, plan routes, and check traffic. Try asking 'Directions from Fisherman's Wharf to Golden Gate Bridge' or 'Find high-rated coffee shops nearby'.",
      timestamp: Date.now()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [mapCenter, setMapCenter] = useState<Coordinates>(DEFAULT_CENTER);
  const [chatMode, setChatMode] = useState<ChatMode>(ChatMode.GEO_EXPERT);
  
  // Route State
  const [routes, setRoutes] = useState<RouteData[]>([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(0);
  
  // Filter State
  const [selectedCategory, setSelectedCategory] = useState<PlaceCategory>('All');
  const [selectedRating, setSelectedRating] = useState<MinRating>('Any');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize Geolocation
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setUserLocation(coords);
          setMapCenter(coords);
        },
        (error) => {
          console.warn("Geolocation error:", error);
          // Keep default center
        }
      );
    }
  }, []);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || isLoading) return;

    const userMsgText = inputText.trim();
    setInputText('');

    const newUserMsg: Message = {
      id: Math.random().toString(36).substring(7),
      role: 'user',
      text: userMsgText,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, newUserMsg]);
    setIsLoading(true);

    // Add loading placeholder
    const loadingMsgId = Math.random().toString(36).substring(7);
    setMessages(prev => [...prev, {
      id: loadingMsgId,
      role: 'model',
      text: '',
      timestamp: Date.now(),
      isLoading: true
    }]);

    try {
      const history = messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));

      const filters: SearchFilters = {
        category: selectedCategory,
        rating: selectedRating
      };

      // Use map center as the context location for the query
      const response = await sendMessageToGemini({
        message: userMsgText,
        history,
        location: mapCenter, 
        mode: chatMode,
        filters
      });

      // Check for route directions in the response's grounding metadata
      if (response.groundingChunks) {
        for (const chunk of response.groundingChunks) {
           if (chunk.maps?.uri) {
             const routeInfo = extractRouteFromURI(chunk.maps.uri);
             if (routeInfo) {
               console.log("Found route info:", routeInfo);
               
               const originCoords = await geocodeLocation(routeInfo.origin);
               const destCoords = await geocodeLocation(routeInfo.destination);
               
               if (originCoords && destCoords) {
                 const fetchedRoutes = await getRoute(originCoords, destCoords);
                 if (fetchedRoutes && fetchedRoutes.length > 0) {
                   setRoutes(fetchedRoutes);
                   setSelectedRouteIndex(0); // Default to first (usually fastest)
                 }
               }
             }
           }
        }
      }

      setMessages(prev => prev.map(msg => {
        if (msg.id === loadingMsgId) {
          return {
            ...msg,
            text: response.text,
            isLoading: false,
            groundingChunks: response.groundingChunks
          };
        }
        return msg;
      }));

    } catch (error) {
      console.error("Failed to send message", error);
      setMessages(prev => prev.map(msg => {
        if (msg.id === loadingMsgId) {
          return {
            ...msg,
            text: "Sorry, I encountered an error processing your request. Please check your connection or API key.",
            isLoading: false
          };
        }
        return msg;
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleLocateMe = () => {
    if (userLocation) {
      setMapCenter(userLocation);
    } else {
       if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const coords = {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            };
            setUserLocation(coords);
            setMapCenter(coords);
          },
          (error) => alert("Could not get your location.")
        );
      }
    }
  };

  const clearRoutes = () => {
    setRoutes([]);
    setSelectedRouteIndex(0);
  };

  return (
    <div className="flex flex-col md:flex-row h-screen w-full bg-gray-100 overflow-hidden">
      
      {/* Sidebar / Chat Area */}
      <div className="flex flex-col w-full md:w-[450px] h-[50vh] md:h-full bg-white shadow-xl z-20 border-r border-gray-200">
        
        {/* Header */}
        <div className="p-4 border-b border-gray-100 bg-white flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white p-2 rounded-lg shadow-md">
                <Navigation size={20} />
              </div>
              <h1 className="font-bold text-xl text-gray-800">GeoGuide AI</h1>
            </div>
          </div>
          
          {/* Mode Toggle */}
          <div className="flex bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setChatMode(ChatMode.GEO_EXPERT)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md text-sm font-medium transition-all ${
                chatMode === ChatMode.GEO_EXPERT 
                  ? 'bg-white text-blue-600 shadow-sm' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <MapIcon size={16} />
              Map & Search
            </button>
            <button
              onClick={() => setChatMode(ChatMode.PRO_CHAT)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md text-sm font-medium transition-all ${
                chatMode === ChatMode.PRO_CHAT 
                  ? 'bg-white text-indigo-600 shadow-sm' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Sparkles size={16} />
              Pro Chat
            </button>
          </div>

          {/* Filter Bar */}
          {chatMode === ChatMode.GEO_EXPERT && (
            <div className="flex flex-col gap-2 pt-1 animate-in fade-in slide-in-from-top-2 duration-300">
              {/* Categories */}
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`whitespace-nowrap px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                      selectedCategory === cat
                        ? 'bg-blue-50 text-blue-600 border-blue-200'
                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              
              {/* Ratings */}
              <div className="flex items-center gap-2 text-xs text-gray-500">
                 <span className="font-medium">Min Rating:</span>
                 {RATINGS.map(rating => (
                    <button
                      key={rating}
                      onClick={() => setSelectedRating(rating)}
                      className={`flex items-center gap-1 px-2 py-0.5 rounded-md border transition-all ${
                        selectedRating === rating
                          ? 'bg-amber-50 text-amber-700 border-amber-200 font-semibold'
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {rating !== 'Any' && <Star size={10} className="fill-current" />}
                      {rating === 'Any' ? 'Any' : `${rating}+`}
                    </button>
                 ))}
              </div>
            </div>
          )}
          
        </div>

        {/* Messages List */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50/50 scrollbar-hide">
          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} />
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Section: Input + Route Details */}
        <div className="bg-white border-t border-gray-100">
          
          <div className="p-4">
            <form onSubmit={handleSendMessage} className="relative flex items-center">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={chatMode === ChatMode.GEO_EXPERT ? "Search places or routes..." : "Ask me anything..."}
                className="w-full bg-gray-100 text-gray-800 rounded-full pl-5 pr-12 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:bg-white transition-all shadow-inner border-none placeholder-gray-400"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={isLoading || !inputText.trim()}
                className="absolute right-2 p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 transition-colors shadow-md"
              >
                <Send size={18} />
              </button>
            </form>
          </div>

          {/* Route Details Collapsible Panel */}
          {routes.length > 0 && (
            <RouteDetailsPanel 
              routes={routes} 
              selectedRouteIndex={selectedRouteIndex} 
              onSelectRoute={setSelectedRouteIndex} 
            />
          )}
        </div>

      </div>

      {/* Map Area */}
      <div className="flex-1 h-[50vh] md:h-full relative bg-gray-200">
        <MapComponent 
          center={mapCenter} 
          onCenterChange={setMapCenter}
          userLocation={userLocation}
          routeData={routes.length > 0 ? routes[selectedRouteIndex] : null}
          onClearRoute={clearRoutes}
          activeFilters={{ category: selectedCategory, rating: selectedRating }}
        />
        
        {/* Floating Controls */}
        <div className="absolute top-4 right-4 z-[400] flex flex-col gap-2 pointer-events-none">
           <div className="pointer-events-auto flex flex-col gap-2">
            <button 
              onClick={handleLocateMe}
              className="p-3 bg-white rounded-lg shadow-lg text-gray-600 hover:text-blue-600 transition-colors flex items-center justify-center"
              title="Find my location"
            >
              <Navigation size={20} />
            </button>
           </div>
        </div>
      </div>

    </div>
  );
};

export default App;
