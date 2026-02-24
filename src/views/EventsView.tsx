import React, { useState, useRef, useMemo } from 'react';
import { Search, Plus, Pencil, Trash2, Upload, Download } from 'lucide-react';
import { FixedSizeList as List } from 'react-window';
import { useData } from '../context/DataContext';
import { EventForm } from '../components/events/EventForm';
import { EventTypeTag } from '../components/events/EventTypeTag';
import { EventEntriesModal } from '../components/events/EventEntriesModal';
import { TrackEvent } from '../types';
import { importEvents, exportEvents } from '../utils/eventImportExport';

const ROW_HEIGHT = 40;
const HEADER_HEIGHT = 90;
const LIST_HEIGHT = ROW_HEIGHT * 12;

interface EventRowProps {
  index: number;
  style: React.CSSProperties;
  data: {
    events: TrackEvent[];
    onEdit: (event: TrackEvent) => void;
    onDelete: (id: string) => void;
    onShowEntries: (id: string) => void;
    getEntriesCount: (event: TrackEvent) => number;
  };
}

const EventRow = React.memo(({ index, style, data }: EventRowProps) => {
  const { events, onEdit, onDelete, onShowEntries, getEntriesCount } = data;
  const event = events[index];

  return (
    <div className="border-b border-gray-200 hover:bg-gray-50" style={style}>
      <div className="flex items-center px-4 py-2">
        <div className="w-[200px] min-w-0">
          <div className="text-sm font-medium text-gray-900 truncate">{event.name}</div>
        </div>
        <div className="w-[100px] text-center">
          <EventTypeTag type={event.type} />
        </div>
        <div className="w-[100px] text-center text-sm text-gray-900">
          {event.gender === 'M' ? 'Boys' : 'Girls'}
        </div>
        <div className="w-[100px] text-center">
          <span className="px-2 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
            {event.ageGroup}
          </span>
        </div>
        <div className="w-[100px] text-center">
          <button
            onClick={() => onShowEntries(event.id)}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            {getEntriesCount(event)}
          </button>
        </div>
        <div className="w-[100px] text-right space-x-2">
          <button
            onClick={() => onEdit(event)}
            className="text-blue-600 hover:text-blue-900 p-1"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(event.id)}
            className="text-red-600 hover:text-red-900 p-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
});

EventRow.displayName = 'EventRow';

export function EventsView() {
  const { athletes, trackEvents, setTrackEvents, relayEntries } = useData();
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<TrackEvent | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<List>(null);
  const [newEvent, setNewEvent] = useState<Omit<TrackEvent, 'id'>>({
    name: '',
    type: 'track',
    gender: 'M',
    ageGroup: 'U9'
  });

  const filteredEvents = useMemo(() => {
    return trackEvents.filter(event =>
      event.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.ageGroup.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [trackEvents, searchTerm]);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await importEvents(file, trackEvents);
      setTrackEvents(result.newEvents);
      alert(`Import completed!\nSuccessful: ${result.successCount}\nFailed: ${result.errorCount}`);
      
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      alert('Import failed. Please check the file format.');
    }
  };

  const handleExport = () => {
    exportEvents(trackEvents);
  };

  const handleSubmit = (eventData: Omit<TrackEvent, 'id'>) => {
    if (editingEvent) {
      // Update existing event
      const updatedEvents = trackEvents.map(event =>
        event.id === editingEvent.id ? { ...event, ...eventData } : event
      );
      setTrackEvents(updatedEvents);
    } else {
      // Add new event
      const newEventWithId: TrackEvent = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        ...eventData
      };
      setTrackEvents([...trackEvents, newEventWithId]);
    }
    setShowForm(false);
    setEditingEvent(null);
    setNewEvent({
      name: '',
      type: 'track',
      gender: 'M',
      ageGroup: 'U9'
    });
  };

  const handleEdit = (event: TrackEvent) => {
    setEditingEvent(event);
    setNewEvent({
      name: event.name,
      type: event.type,
      gender: event.gender,
      ageGroup: event.ageGroup
    });
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      setTrackEvents(trackEvents.filter(event => event.id !== id));
    }
  };

  const getEntriesCount = (event: TrackEvent) => {
    if (event.type === 'relay') {
      return (relayEntries as Record<string, string[]>)[event.id]?.length || 0;
    } else {
      return athletes.filter(athlete => 
        athlete.events.includes(event.name) &&
        athlete.gender === event.gender &&
        athlete.ageCategory === event.ageGroup
      ).length;
    }
  };

  const rowData = useMemo(() => ({
    events: filteredEvents,
    onEdit: handleEdit,
    onDelete: handleDelete,
    onShowEntries: setSelectedEvent,
    getEntriesCount
  }), [filteredEvents]);

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <div className="flex-none bg-white border-b" style={{ height: HEADER_HEIGHT }}>
        <div className="px-4 py-2 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-bold text-gray-900">Events</h2>
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search events..."
                className="pl-8 pr-3 py-1 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Search className="w-4 h-4 text-gray-400 absolute left-2 top-1.5" />
            </div>
          </div>
          
          <div className="flex space-x-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImport}
              accept=".xlsx,.xls"
              className="hidden"
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center px-2 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Upload className="w-3.5 h-3.5 mr-1" />
              Import
            </button>
            <button 
              onClick={handleExport}
              className="flex items-center px-2 py-1 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <Download className="w-3.5 h-3.5 mr-1" />
              Export
            </button>
            <button 
              onClick={() => {
                setEditingEvent(null);
                setNewEvent({
                  name: '',
                  type: 'track',
                  gender: 'M',
                  ageGroup: 'U9'
                });
                setShowForm(true);
              }}
              className="flex items-center px-2 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add
            </button>
          </div>
        </div>

        <div className="px-4 border-t bg-white">
          <div className="flex items-center py-2">
            <div className="w-[200px] text-xs font-medium text-gray-500 uppercase tracking-wider">Event Name</div>
            <div className="w-[100px] text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Type</div>
            <div className="w-[100px] text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Gender</div>
            <div className="w-[100px] text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Age Group</div>
            <div className="w-[100px] text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Entries</div>
            <div className="w-[100px] text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <List
          ref={listRef}
          height={LIST_HEIGHT}
          itemCount={filteredEvents.length}
          itemSize={ROW_HEIGHT}
          width="100%"
          itemData={rowData}
          className="custom-scrollbar"
        >
          {EventRow}
        </List>
      </div>

      {showForm && (
        <EventForm
          event={editingEvent ? {
            name: editingEvent.name,
            type: editingEvent.type,
            gender: editingEvent.gender,
            ageGroup: editingEvent.ageGroup
          } : newEvent}
          isEditing={!!editingEvent}
          onSubmit={handleSubmit}
          onChange={setNewEvent}
          onClose={() => {
            setShowForm(false);
            setEditingEvent(null);
            setNewEvent({
              name: '',
              type: 'track',
              gender: 'M',
              ageGroup: 'U9'
            });
          }}
        />
      )}

      {selectedEvent && (
        <EventEntriesModal
          eventId={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  );
}