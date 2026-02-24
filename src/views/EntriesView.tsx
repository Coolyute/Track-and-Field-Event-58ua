import { useState, useRef } from 'react';
import { Search, Plus, Upload, Download } from 'lucide-react';
import { useData } from '../context/DataContext';
import { sortEntries } from '../utils/sortUtils';
import { EntryForm } from '../components/entries/EntryForm';
import { EntryImporter } from '../components/entries/EntryImporter';
import { EntriesTable } from '../components/entries/EntriesTable';
import { isDistanceEvent } from '../utils/eventValidation';
import { ensureBibNumberConsistency } from '../utils/athleteUtils';
import { Athlete, AgeCategory } from '../types';
import * as XLSX from 'xlsx';

export function EntriesView() {
  const { 
    athletes, 
    setAthletes,
    schools, 
    trackEvents,
    relayEntries,
    setRelayEntries 
  } = useData();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'individual' | 'relay'>('individual');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showEntryForm, setShowEntryForm] = useState(false);

  const handleRemoveEntry = (athleteId: string, eventName: string) => {
    const updatedAthletes = athletes.map((athlete: Athlete) => {
      if (athlete.id === athleteId) {
        return {
          ...athlete,
          events: athlete.events.filter(e => e !== eventName)
        };
      }
      return athlete;
    });
    setAthletes(updatedAthletes);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const data = new Uint8Array(await file.arrayBuffer());
      const workbook = XLSX.read(data, { type: 'array' });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      // Implement your import logic here
      console.log('Import data:', jsonData);
    } catch (error) {
      console.error('Error importing data:', error);
      alert('Failed to import event entries. Please check the file format.');
    }
  };

  const handleExport = () => {
    const exportData = entries.map(entry => ({
      Name: activeTab === 'individual' && 'athleteName' in entry ? entry.athleteName : '',
      Team: entry.school,
      Gender: entry.gender === 'M' ? 'Male' : 'Female',
      DOB: activeTab === 'individual' && 'dateOfBirth' in entry ? entry.dateOfBirth : '',
      'Age Category': activeTab === 'individual' ? entry.ageCategory : entry.ageGroup,
      Event: entry.event,
      'Bib Number': activeTab === 'individual' && 'bibNumber' in entry ? entry.bibNumber || '' : ''
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Entries');
    XLSX.writeFile(wb, 'event_entries.xlsx');
  };

  const handleImportComplete = (newAthletes: Athlete[], newRelayEntries: Record<string, string[]>) => {
    if (activeTab === 'individual') {
      // Ensure the ageCategory property is properly typed
      const typedAthletes = newAthletes.map(athlete => {
        const category = athlete.ageCategory;
        // Validate that the category is one of the allowed values
        if (['U9', 'U11', 'U13', 'U15', 'Open'].includes(category)) {
          return athlete as Athlete;
        }
        // Default to 'U9' if not valid
        return { ...athlete, ageCategory: 'U9' as AgeCategory };
      }) as Athlete[];
      setAthletes(typedAthletes);
    } else {
      setRelayEntries(newRelayEntries);
    }
  };

  const handleEntrySubmit = (entry: { athleteId: string; eventId: string }) => {
    const event = trackEvents.find(e => e.id === entry.eventId);
    if (!event) return;

    if (activeTab === 'relay') {
      // Create an updated copy of relay entries
      const updatedRelayEntries = { ...relayEntries };
      // Initialize the array if it doesn't exist yet
      if (!updatedRelayEntries[entry.eventId]) {
        updatedRelayEntries[entry.eventId] = [];
      }
      // Add the new entry
      updatedRelayEntries[entry.eventId] = [...updatedRelayEntries[entry.eventId], entry.athleteId];
      // Update state
      setRelayEntries(updatedRelayEntries);
    } else {
      // For distance events, create or update an Open category athlete
      if (isDistanceEvent(event.name)) {
        const athlete = athletes.find(a => a.id === entry.athleteId);
        if (!athlete) return;

        // Look for an existing Open category athlete with the same name
        let openAthlete = athletes.find(a => 
          a.name === athlete.name && 
          a.schoolId === athlete.schoolId &&
          a.gender === athlete.gender &&
          a.ageCategory === 'Open'
        );

        if (openAthlete) {
          // Update existing Open athlete
          const updatedAthletes = athletes.map((a: Athlete) => {
            if (a.id === openAthlete!.id) {
              return {
                ...a,
                events: [...a.events, event.name],
                bibNumber: a.bibNumber || athlete.bibNumber // Ensure bib number is copied
              };
            }
            return a;
          });
          const consistentAthletes = ensureBibNumberConsistency(updatedAthletes);
          setAthletes(consistentAthletes);
        } else {
          // Create new Open athlete
          const newOpenAthlete: Athlete = {
            ...athlete,
            id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}-open`,
            ageCategory: 'Open',
            events: [event.name]
          };
          const updatedAthletes = [...athletes, newOpenAthlete];
          const consistentAthletes = ensureBibNumberConsistency(updatedAthletes);
          setAthletes(consistentAthletes);
        }
      } else {
        // Regular event - add to the athlete's events
        const updatedAthletes = athletes.map((athlete: Athlete) => {
          if (athlete.id === entry.athleteId) {
            return {
              ...athlete,
              events: [...athlete.events, event.name]
            };
          }
          return athlete;
        });
        setAthletes(updatedAthletes);
      }
    }
    setShowEntryForm(false);
  };

  // Get individual entries
  const individualEntries = athletes.flatMap(athlete => 
    athlete.events
      .filter(eventName => {
        const event = trackEvents.find(e => e.name === eventName);
        return event && event.type !== 'relay';
      })
      .map((eventName, index) => ({
        id: `${athlete.id}-${eventName}-${index}`,
        athleteId: athlete.id,
        athleteName: athlete.name,
        bibNumber: athlete.bibNumber,
        school: schools.find(s => s.id === athlete.schoolId)?.name || '',
        gender: athlete.gender,
        dateOfBirth: athlete.dateOfBirth,
        ageCategory: athlete.ageCategory,
        event: eventName
      }))
  );

  // Get relay entries
  const relayEventEntries = trackEvents
    .filter(event => event.type === 'relay')
    .flatMap(event => {
      const eventSchools = relayEntries[event.id] || [];
      return eventSchools.map((schoolId: string) => {
        const school = schools.find(s => s.id === schoolId);
        return {
          id: `relay-${schoolId}-${event.id}`,
          school: school?.name || '',
          gender: event.gender === 'M' ? 'Boys' : 'Girls',
          ageGroup: event.ageGroup,
          event: event.name,
          schoolId: schoolId,
          eventId: event.id,
          athleteId: schoolId
        };
      });
    });

  const entries = activeTab === 'individual' ? sortEntries(individualEntries) : sortEntries(relayEventEntries);

  const filteredEntries = entries.filter(entry =>
    entry.school.toLowerCase().includes(searchTerm.toLowerCase()) ||
    entry.event.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (activeTab === 'individual' && entry.athleteName?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <div className="flex-none bg-white border-b px-4 py-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <div className="flex rounded-lg overflow-hidden">
              <button
                onClick={() => setActiveTab('individual')}
                className={`px-3 py-1.5 text-sm font-medium ${
                  activeTab === 'individual'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Individual Events
              </button>
              <button
                onClick={() => setActiveTab('relay')}
                className={`px-3 py-1.5 text-sm font-medium ${
                  activeTab === 'relay'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Relay Events
              </button>
            </div>

            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search entries..."
                className="pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Search className="w-4 h-4 text-gray-400 absolute left-2 top-2" />
            </div>
          </div>

          <div className="flex space-x-2">
            <EntryImporter
              ref={fileInputRef}
              activeTab={activeTab}
              athletes={athletes}
              schools={schools}
              trackEvents={trackEvents}
              relayEntries={relayEntries}
              onImportComplete={handleImportComplete}
            />

            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Upload className="w-4 h-4 mr-1" />
              Import
            </button>

            <button 
              onClick={handleExport}
              className="flex items-center px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <Download className="w-4 h-4 mr-1" />
              Export
            </button>

            <button 
              onClick={() => setShowEntryForm(true)}
              className="flex items-center px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Entry
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <EntriesTable
          entries={filteredEntries}
          activeTab={activeTab}
          onRemoveEntry={handleRemoveEntry}
        />
      </div>

      {showEntryForm && (
        <EntryForm
          onSubmit={handleEntrySubmit}
          onClose={() => setShowEntryForm(false)}
          activeTab={activeTab}
        />
      )}
    </div>
  );
}