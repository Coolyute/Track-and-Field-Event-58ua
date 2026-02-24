import React, { useState } from 'react';
import { TrackEvent, Heat } from '../types';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { hasEventEntries } from '../utils/entryUtils';
import { useData } from '../context/DataContext';
import { GripVertical } from 'lucide-react';

interface EventsListProps {
  events: TrackEvent[];
  selectedEvent: string | null;
  onEventSelect: (eventId: string) => void;
  onGenerateHeats: (eventId: string) => void;
  activeTab: 'individual' | 'relay';
  onTabChange: (tab: 'individual' | 'relay') => void;
}

export function EventsList({
  events,
  selectedEvent,
  onEventSelect,
  onGenerateHeats,
  activeTab,
  onTabChange
}: EventsListProps) {
  const { athletes, relayEntries } = useData();
  const [heats] = useLocalStorage<Heat[]>('heats', []);
  const [eventOrder, setEventOrder] = useLocalStorage<string[]>('eventOrder', []);
  const [draggedEvent, setDraggedEvent] = useState<string | null>(null);

  // Filter events based on the active tab
  const filteredEvents = events.filter(event => 
    activeTab === 'relay' ? event.type === 'relay' : event.type !== 'relay'
  );

  // Sort events based on custom order
  const sortedEvents = [...filteredEvents].sort((a, b) => {
    const indexA = eventOrder.indexOf(a.id);
    const indexB = eventOrder.indexOf(b.id);
    
    if (indexA !== -1 && indexB !== -1) {
      return indexA - indexB;
    }
    
    if (indexA !== -1) return -1;
    if (indexB !== -1) return 1;
    
    const ageOrder: Record<string, number> = { 'U9': 1, 'U11': 2, 'U13': 3, 'U15': 4, 'Open': 5 };
    const ageCompare = ageOrder[a.ageGroup] - ageOrder[b.ageGroup];
    if (ageCompare !== 0) return ageCompare;
    
    if (a.gender !== b.gender) {
      return a.gender === 'F' ? -1 : 1;
    }
    
    return a.name.localeCompare(b.name);
  });

  const handleDragStart = (eventId: string) => {
    setDraggedEvent(eventId);
  };

  const handleDragOver = (e: React.DragEvent, eventId: string) => {
    e.preventDefault();
    if (!draggedEvent || draggedEvent === eventId) return;

    const draggedIndex = eventOrder.indexOf(draggedEvent);
    const targetIndex = eventOrder.indexOf(eventId);

    if (draggedIndex === -1 && targetIndex === -1) {
      const newOrder = [...eventOrder];
      newOrder.push(draggedEvent, eventId);
      setEventOrder(newOrder);
      return;
    }

    if (draggedIndex === -1) {
      const newOrder = [...eventOrder];
      newOrder.splice(targetIndex, 0, draggedEvent);
      setEventOrder(newOrder);
      return;
    }

    if (targetIndex === -1) {
      const newOrder = [...eventOrder];
      newOrder.push(eventId);
      setEventOrder(newOrder);
      return;
    }

    const newOrder = [...eventOrder];
    newOrder.splice(draggedIndex, 1);
    newOrder.splice(targetIndex, 0, draggedEvent);
    setEventOrder(newOrder);
  };

  const handleDragEnd = () => {
    setDraggedEvent(null);
  };

  const handleGenerateHeats = (eventId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const existingHeats = heats.some(heat => heat.eventId === eventId);
    
    if (existingHeats) {
      const confirmed = window.confirm(
        'This event already has heats assigned. Generating new heats will replace the existing ones. Do you want to continue?'
      );
      if (!confirmed) return;
    }
    
    onGenerateHeats(eventId);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Tab Buttons */}
      <div className="flex-none p-3 border-b">
        <div className="flex space-x-2">
          <button
            onClick={() => onTabChange('individual')}
            className={`flex-1 px-3 py-1.5 text-sm font-medium rounded-lg ${
              activeTab === 'individual'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            Individual Events
          </button>
          <button
            onClick={() => onTabChange('relay')}
            className={`flex-1 px-3 py-1.5 text-sm font-medium rounded-lg ${
              activeTab === 'relay'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            Relay Events
          </button>
        </div>
      </div>

      {/* Scrollable Events List - Fixed height for 8 items */}
      <div className="flex-1 overflow-hidden">
        <div 
          className="h-[calc(8*3.5rem)] overflow-y-auto custom-scrollbar"
          style={{ scrollbarGutter: 'stable' }}
        >
          <div className="p-3 space-y-1">
            {sortedEvents.map(event => {
              const hasExistingHeats = heats.some(heat => heat.eventId === event.id);
              const displayName = `${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} - ${event.name}`;
              const hasEntries = hasEventEntries(event.id, event, activeTab, relayEntries, athletes);
              
              return (
                <div
                  key={event.id}
                  draggable
                  onDragStart={() => handleDragStart(event.id)}
                  onDragOver={(e) => handleDragOver(e, event.id)}
                  onDragEnd={handleDragEnd}
                  className={`p-2 rounded-lg cursor-pointer transition-colors ${
                    selectedEvent === event.id
                      ? 'bg-blue-50 text-blue-700'
                      : 'hover:bg-gray-50'
                  } ${draggedEvent === event.id ? 'opacity-50' : ''}`}
                  onClick={() => onEventSelect(event.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center flex-1">
                      <GripVertical className="w-4 h-4 text-gray-400 mr-2 cursor-grab" />
                      <span className="text-sm">{displayName}</span>
                    </div>
                    {selectedEvent === event.id && hasEntries && (
                      <button
                        onClick={(e) => handleGenerateHeats(event.id, e)}
                        className={`px-2 py-1 text-xs rounded ${
                          hasExistingHeats
                            ? 'bg-orange-600 hover:bg-orange-700'
                            : 'bg-blue-600 hover:bg-blue-700'
                        } text-white ml-2`}
                      >
                        {hasExistingHeats ? 'Regenerate Heats' : 'Generate Heats'}
                      </button>
                    )}
                  </div>
                  {hasExistingHeats && (
                    <div className="mt-1 text-xs text-gray-500 pl-6">
                      Heats already assigned
                    </div>
                  )}
                </div>
              );
            })}

            {sortedEvents.length === 0 && (
              <div className="text-center py-4 text-gray-500 text-sm">
                No {activeTab} events available
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}