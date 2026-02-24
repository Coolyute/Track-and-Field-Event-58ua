import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Trash2, Pencil, X, Search } from 'lucide-react';
import { FixedSizeList as List } from 'react-window';
import { useData } from '../../context/DataContext';
import { BibNumberDisplay } from '../BibNumberDisplay';

const ROW_HEIGHT = 40;

interface EntryRowProps {
  index: number;
  style: React.CSSProperties;
  data: {
    entries: any[];
    activeTab: 'individual' | 'relay';
    onRemoveEntry: (athleteId: string, eventName: string) => void;
    onEditName: (athleteId: string, e: React.MouseEvent) => void;
  };
}

const EntryRow = React.memo(({ index, style, data }: EntryRowProps) => {
  const { entries, activeTab, onRemoveEntry, onEditName } = data;
  const entry = entries[index];

  return (
    <div className="border-b border-gray-200 hover:bg-gray-50" style={style}>
      <div className="flex items-center px-4 py-2">
        {activeTab === 'individual' && (
          <>
            <div className="w-[250px] min-w-0">
              <div className="flex items-center">
                <div className="text-sm font-medium text-gray-900 truncate">{entry.athleteName}</div>
                <button
                  onClick={(e) => onEditName(entry.athleteId, e)}
                  className="ml-1 p-0.5 text-gray-400 hover:text-gray-600"
                  title="Edit name"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="w-[80px] text-center">
              <BibNumberDisplay bibNumber={entry.bibNumber} className="text-xs" />
            </div>
          </>
        )}
        <div className="w-[180px] text-sm text-gray-900 truncate">{entry.school}</div>
        <div className="w-[80px] text-center">
          <span className="text-sm text-gray-900">{entry.gender === 'M' ? 'Male' : 'Female'}</span>
        </div>
        <div className="w-[100px] text-center">
          <span className="px-2 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
            {activeTab === 'individual' ? entry.ageCategory : entry.ageGroup}
          </span>
        </div>
        <div className="w-[200px] text-sm text-gray-900 truncate">{entry.event}</div>
        <div className="w-[80px] text-right">
          {activeTab === 'individual' && (
            <button
              onClick={() => onRemoveEntry(entry.athleteId, entry.event)}
              className="text-red-600 hover:text-red-900 p-1"
              title="Remove entry"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
});

EntryRow.displayName = 'EntryRow';

interface EntriesTableProps {
  entries: any[];
  activeTab: 'individual' | 'relay';
  onRemoveEntry: (athleteId: string, eventName: string) => void;
}

export function EntriesTable({ entries, activeTab, onRemoveEntry }: EntriesTableProps) {
  const { athletes, setAthletes } = useData();
  const [editingName, setEditingName] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<List>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setEditingName(null);
        setSearchTerm('');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleEditStart = (athleteId: string, e: React.MouseEvent) => {
    const buttonElement = e.currentTarget as HTMLElement;
    const rect = buttonElement.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    
    const dropdownStyle = spaceBelow < 240 ? {
      bottom: '100%',
      marginBottom: '8px'
    } : {
      top: '100%',
      marginTop: '8px'
    };

    setEditingName(athleteId);
    setSearchTerm('');
    setDropdownStyle(dropdownStyle);
    setTimeout(() => searchRef.current?.focus(), 100);
  };

  const handleSelectAthlete = (entry: any, selectedName: string) => {
    const originalAthlete = athletes.find(a => a.id === entry.athleteId);
    if (!originalAthlete) return;

    const newAthlete = {
      ...originalAthlete,
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: selectedName.trim(),
      events: [entry.event]
    };

    const updatedAthletes = athletes.map(athlete => {
      if (athlete.id === entry.athleteId) {
        return {
          ...athlete,
          events: athlete.events.filter(e => e !== entry.event)
        };
      }
      return athlete;
    });

    setAthletes([...updatedAthletes, newAthlete]);
    setEditingName(null);
    setSearchTerm('');
  };

  const uniqueAthletes = useMemo(() => {
    return athletes.reduce((acc, athlete) => {
      if (!acc.some(a => a.name === athlete.name)) {
        acc.push({
          name: athlete.name,
          bibNumber: athlete.bibNumber
        });
      }
      return acc;
    }, [] as { name: string; bibNumber?: number }[]);
  }, [athletes]);

  const filteredAthletes = useMemo(() => {
    return uniqueAthletes.filter(athlete =>
      athlete.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [uniqueAthletes, searchTerm]);

  const rowData = useMemo(() => ({
    entries,
    activeTab,
    onRemoveEntry,
    onEditName: handleEditStart
  }), [entries, activeTab, onRemoveEntry]);

  if (entries.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="p-4 text-center text-gray-500">
          No entries found
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      {/* Fixed Header */}
      <div className="bg-gray-50 border-b">
        <div className="flex items-center px-4 py-2">
          {activeTab === 'individual' && (
            <>
              <div className="w-[250px] text-xs font-medium text-gray-500 uppercase tracking-wider">Name</div>
              <div className="w-[80px] text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Bib #</div>
            </>
          )}
          <div className="w-[180px] text-xs font-medium text-gray-500 uppercase tracking-wider">Team</div>
          <div className="w-[80px] text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Gender</div>
          <div className="w-[100px] text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
            {activeTab === 'individual' ? 'Category' : 'Age Group'}
          </div>
          <div className="w-[200px] text-xs font-medium text-gray-500 uppercase tracking-wider">Event</div>
          <div className="w-[80px] text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</div>
        </div>
      </div>

      {/* Virtualized List */}
      <div className="custom-scrollbar" style={{ height: 'calc(100vh - 250px)' }}>
        <List
          ref={listRef}
          height={Math.min(entries.length * ROW_HEIGHT, window.innerHeight - 250)}
          itemCount={entries.length}
          itemSize={ROW_HEIGHT}
          width="100%"
          itemData={rowData}
        >
          {EntryRow}
        </List>
      </div>

      {editingName && (
        <div 
          ref={dropdownRef} 
          className="absolute z-50 bg-white rounded-md shadow-lg border border-gray-200 max-h-[240px] overflow-y-auto"
          style={dropdownStyle}
        >
          <div className="p-2">
            <div className="relative">
              <input
                ref={searchRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search athletes..."
                className="w-full pl-8 pr-8 py-1.5 text-sm border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Search className="w-4 h-4 text-gray-400 absolute left-2 top-2" />
              <button
                onClick={() => {
                  setEditingName(null);
                  setSearchTerm('');
                }}
                className="absolute right-2 top-1.5 p-0.5 text-gray-400 hover:text-gray-600"
                title="Cancel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div>
            {filteredAthletes.map((athlete, index) => (
              <button
                key={index}
                className="w-full text-left px-3 py-1.5 hover:bg-gray-50 flex items-center justify-between border-t text-sm"
                onClick={() => handleSelectAthlete(entries.find(e => e.athleteId === editingName), athlete.name)}
              >
                <span>{athlete.name}</span>
                <span className="text-gray-400 text-xs">
                  #{athlete.bibNumber?.toString().padStart(4, '0')}
                </span>
              </button>
            ))}
            {filteredAthletes.length === 0 && (
              <div className="px-3 py-2 text-sm text-gray-500">
                No matching athletes found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}