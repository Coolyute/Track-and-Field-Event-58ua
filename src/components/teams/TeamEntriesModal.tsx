import React from 'react';
import { X, School } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { BibNumberDisplay } from '../BibNumberDisplay';

interface TeamEntriesModalProps {
  schoolId: string;
  onClose: () => void;
}

export function TeamEntriesModal({ schoolId, onClose }: TeamEntriesModalProps) {
  const { schools, athletes, trackEvents, relayEntries } = useData();
  const school = schools.find(s => s.id === schoolId);

  if (!school) return null;

  // Get individual entries
  const individualEntries = athletes
    .filter(athlete => athlete.schoolId === schoolId)
    .flatMap(athlete => 
      athlete.events
        .filter(eventName => {
          const event = trackEvents.find(e => e.name === eventName);
          return event && event.type !== 'relay';
        })
        .map(eventName => ({
          athleteName: athlete.name,
          bibNumber: athlete.bibNumber,
          gender: athlete.gender,
          ageCategory: athlete.ageCategory,
          eventName
        }))
    );

  // Get relay entries
  const relayEntryList = trackEvents
    .filter(event => event.type === 'relay')
    .flatMap(event => {
      const hasEntry = (relayEntries as Record<string, string[]>)[event.id]?.includes(schoolId);
      if (!hasEntry) return [];
      
      return [{
        gender: event.gender,
        ageGroup: event.ageGroup,
        eventName: event.name
      }];
    });

  // Calculate total entries
  const totalEntries = individualEntries.length + relayEntryList.length;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl">
        <div className="flex justify-between items-center p-6 border-b">
          <div className="flex items-center">
            <School className="w-6 h-6 text-blue-600 mr-3" />
            <div>
              <h2 className="text-2xl font-semibold text-gray-900">{school.name}</h2>
              <p className="text-sm text-gray-500 mt-1">
                Event Entries ({totalEntries} total: {individualEntries.length} individual, {relayEntryList.length} relay)
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-500">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 max-h-[calc(100vh-200px)] overflow-y-auto">
          {/* Individual Events */}
          {individualEntries.length > 0 && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold mb-4">Individual Events</h3>
              <table className="min-w-full">
                <thead>
                  <tr className="text-xs text-gray-500 uppercase">
                    <th className="text-left py-2">Athlete</th>
                    <th className="text-left py-2">Bib #</th>
                    <th className="text-left py-2">Category</th>
                    <th className="text-left py-2">Event</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {individualEntries.map((entry, index) => (
                    <tr key={`${entry.athleteName}-${entry.eventName}-${index}`}>
                      <td className="py-3">{entry.athleteName}</td>
                      <td className="py-3">
                        <BibNumberDisplay bibNumber={entry.bibNumber} />
                      </td>
                      <td className="py-3">
                        {entry.gender === 'M' ? 'Boys' : 'Girls'} {entry.ageCategory}
                      </td>
                      <td className="py-3">{entry.eventName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Relay Events */}
          {relayEntryList.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-4">Relay Events</h3>
              <table className="min-w-full">
                <thead>
                  <tr className="text-xs text-gray-500 uppercase">
                    <th className="text-left py-2">Category</th>
                    <th className="text-left py-2">Event</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {relayEntryList.map((entry, index) => (
                    <tr key={`${entry.eventName}-${index}`}>
                      <td className="py-3">
                        {entry.gender === 'M' ? 'Boys' : 'Girls'} {entry.ageGroup}
                      </td>
                      <td className="py-3">{entry.eventName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {individualEntries.length === 0 && relayEntryList.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No entries found for this team
            </div>
          )}
        </div>
      </div>
    </div>
  );
}