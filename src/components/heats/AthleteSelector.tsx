import React, { useState, useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { replaceAthleteInEvent } from '../../utils/athleteUtils';

interface AthleteSelectorProps {
  currentAthleteId: string;
  eventId: string;
  onAthleteChange: (newAthleteId: string) => void;
  onClose: () => void;
}

export function AthleteSelector({ currentAthleteId, eventId, onAthleteChange, onClose }: AthleteSelectorProps) {
  const { athletes, setAthletes, trackEvents } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [eligibleAthletes, setEligibleAthletes] = useState<typeof athletes>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const event = trackEvents.find(e => e.id === eventId);
    if (!event) return;

    const filtered = athletes.filter(athlete => 
      athlete.id !== currentAthleteId &&
      athlete.gender === event.gender &&
      athlete.ageCategory === event.ageGroup
    );

    setEligibleAthletes(filtered);
  }, [eventId, currentAthleteId, athletes, trackEvents]);

  const handleAthleteChange = (newAthleteId: string) => {
    const event = trackEvents.find(e => e.id === eventId);
    if (!event) return;

    // Update athletes' events
    const updatedAthletes = replaceAthleteInEvent(athletes, currentAthleteId, newAthleteId, event);
    setAthletes(updatedAthletes);

    // Call original handler
    onAthleteChange(newAthleteId);
    onClose();
  };

  const filteredAthletes = eligibleAthletes.filter(athlete =>
    athlete.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onClose();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  // Handle search input keydown
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Allow backspace and delete to work normally
    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.stopPropagation(); // Prevent event from bubbling up
      return; // Let the default input behavior handle the deletion
    }

    if (e.key === 'Escape') {
      onClose();
    }
  };

  const containerStyle = {
    position: 'fixed' as const,
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    maxHeight: '400px',
    width: '300px',
    zIndex: 1000,
    display: 'flex',
    flexDirection: 'column' as const,
    backgroundColor: 'white',
    borderRadius: '0.5rem',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
    border: '1px solid #e5e7eb'
  };

  return (
    <div 
      ref={containerRef}
      style={containerStyle}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="p-3 border-b">
        <div className="relative">
          <input
            ref={searchRef}
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search athletes..."
            className="w-full pl-9 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
        </div>
      </div>

      <div className="overflow-y-auto" style={{ maxHeight: 'calc(400px - 60px)' }}>
        {filteredAthletes.map(athlete => (
          <button
            key={athlete.id}
            onClick={() => handleAthleteChange(athlete.id)}
            className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors border-b last:border-0 flex items-center justify-between"
          >
            <span className="text-sm font-medium text-gray-900">
              {athlete.name}
            </span>
            <span className="text-sm text-gray-500">
              #{athlete.bibNumber?.toString().padStart(4, '0')}
            </span>
          </button>
        ))}
        {filteredAthletes.length === 0 && (
          <div className="text-center py-6 text-gray-500 text-sm">
            No matching athletes found
          </div>
        )}
      </div>
    </div>
  );
}