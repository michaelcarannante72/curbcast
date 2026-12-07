'use client';

import { useState, useRef, useEffect } from 'react';
import { Destination } from '@/types';

interface DestinationInputProps {
  destination: Destination | null;
  arrivalTime: Date | null;
  onDestinationChange: (dest: Destination) => void;
  onArrivalTimeChange: (time: Date) => void;
  onUseCurrentLocation: () => void;
  onNext: () => void;
  disabled: boolean;
}

export function DestinationInput({
  destination,
  arrivalTime,
  onDestinationChange,
  onArrivalTimeChange,
  onUseCurrentLocation,
  onNext,
  disabled,
}: DestinationInputProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const suggestions = [
    { name: 'Broadway & W 232nd St (Demo)', lat: 40.8830, lng: -73.9010 },
    { name: 'Broadway & W 231st St', lat: 40.8825, lng: -73.9012 },
    { name: 'Broadway & W 233rd St', lat: 40.8835, lng: -73.9008 },
    { name: 'Corlear Ave & W 232nd St', lat: 40.8822, lng: -73.9020 },
    { name: 'Bailey Ave & W 232nd St', lat: 40.8815, lng: -73.9030 },
    { name: 'Kingsbridge Ave & W 234th St', lat: 40.8845, lng: -73.8990 },
  ];

  const filteredSuggestions = suggestions.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (inputRef.current && !inputRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectSuggestion = (s: typeof suggestions[0]) => {
    onDestinationChange({ lat: s.lat, lng: s.lng, name: s.name });
    setSearchQuery(s.name);
    setShowSuggestions(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (destination && arrivalTime) {
      onNext();
    }
  };

  const now = new Date();
  const defaultArrival = arrivalTime || new Date(now.getTime() + 30 * 60 * 1000); // 30 min from now

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50" role="dialog" aria-modal="true" aria-labelledby="dest-title">
      <div className="absolute inset-0 bg-black/30" onClick={() => {}} aria-hidden="true" />
      
      <div className="relative bg-white rounded-t-2xl shadow-xl max-h-[90vh] overflow-hidden flex flex-col">
        <button
          onClick={() => setSearchQuery('')}
          className="mx-auto mt-3 w-10 h-1 bg-gray-300 rounded-full"
          aria-label="Drag handle"
        />
        
        <form onSubmit={handleSubmit} className="p-4 overflow-y-auto flex-1">
          <h2 id="dest-title" className="text-lg font-semibold text-gray-900 mb-4">Where are you going?</h2>

          {/* Destination Search */}
          <div className="relative mb-4" ref={inputRef}>
            <label htmlFor="destination" className="sr-only">Destination</label>
            <input
              id="destination"
              type="text"
              value={searchQuery || (destination?.name || '')}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Enter address or cross streets"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-base focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              autoComplete="off"
              aria-describedby="dest-help"
            />
            {showSuggestions && filteredSuggestions.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto">
                {filteredSuggestions.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSelectSuggestion(s)}
                    className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b last:border-0"
                  >
                    <p className="font-medium">{s.name}</p>
                  </button>
                ))}
              </div>
            )}
            <p id="dest-help" className="text-xs text-gray-500 mt-1">Tap a suggestion or type an address</p>
          </div>

          {/* Near Me Button */}
          <button
            type="button"
            onClick={onUseCurrentLocation}
            className="w-full mb-4 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
          >
            <span className="text-lg">📍</span>
            Use current location (Broadway & W 232nd St)
          </button>

          {/* Arrival Time */}
          <div className="mb-6">
            <label htmlFor="arrival-time" className="block text-sm font-medium text-gray-700 mb-2">
              Arrival time
            </label>
            <input
              id="arrival-time"
              type="datetime-local"
              value={defaultArrival.toISOString().slice(0, 16)}
              onChange={(e) => onArrivalTimeChange(new Date(e.target.value))}
              min={now.toISOString().slice(0, 16)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-base focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Next Button */}
          <button
            type="submit"
            disabled={disabled || !destination || !arrivalTime}
            className="w-full py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Park here →
          </button>
        </form>
      </div>
    </div>
  );
}