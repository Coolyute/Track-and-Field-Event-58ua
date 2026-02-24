import React, { useState } from 'react';
import { ListChecks, GripVertical } from 'lucide-react';
import { TrackEvent } from '../../types';
import { useLocalStorage } from '../../hooks/useLocalStorage';

interface EventListProps {
  events: TrackEvent[];
  selectedEvent: string | null;
  onEventSelect: (eventId: string) => void;
  activeTab: 'individual' | 'relay';
  onTabChange: (tab: 'individual' | 'relay') => void;
  eventsWithFinalists: Set<string>;
}

export function EventList({
  events,
  selectedEvent,
  onEventSelect,
  activeTab,
  onTabChange,
  eventsWithFinalists
}: EventListProps) {
  const [eventOrder, setEventOrder] = useLocalStorage<string[]>('finalsEventOrder', []);
  const [draggedEvent, setDraggedEvent] = useState<string | null>(null);

  // Filter events based on type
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
            {sortedEvents.map(event => (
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
                    <span className="text-sm">{`${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} - ${event.name}`}</span>
                  </div>
                  {eventsWithFinalists.has(event.id) && (
                    <ListChecks className="w-4 h-4 text-green-600" />
                  )}
                </div>
                {eventsWithFinalists.has(event.id) && (
                  <div className="text-xs text-green-600 mt-1 pl-6">
                    Finals list available
                  </div>
                )}
              </div>
            ))}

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