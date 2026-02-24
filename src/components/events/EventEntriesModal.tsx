import React from 'react';
import { X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { BibNumberDisplay } from '../BibNumberDisplay';

interface EventEntriesModalProps {
  eventId: string;
  onClose: () => void;
}

export function EventEntriesModal({ eventId, onClose }: EventEntriesModalProps) {
  const { athletes, schools, trackEvents, relayEntries } = useData();
  const event = trackEvents.find(e => e.id === eventId);

  if (!event) return null;

  const getEntries = () => {
    if (event.type === 'relay') {
      return (relayEntries[eventId] || []).map((schoolId: string) => {
        const school = schools.find(s => s.id === schoolId);
        return {
          id: schoolId,
          name: school?.name || '',
          type: 'relay'
        };
      });
    } else {
      return athletes
        .filter(athlete => 
          athlete.events.includes(event.name) &&
          athlete.gender === event.gender &&
          athlete.ageCategory === event.ageGroup
        )
        .map((athlete: any) => {
          const school = schools.find(s => s.id === athlete.schoolId);
          return {
            id: athlete.id,
            name: athlete.name,
            school: school?.name,
            bibNumber: athlete.bibNumber,
            type: 'individual'
          };
        });
    }
  };

  const entries = getEntries();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-6 border-b flex-shrink-0">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Event Entries</h2>
            <p className="text-sm text-gray-500 mt-1">
              {`${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} - ${event.name}`}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-500">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-grow">
          {entries.length > 0 ? (
            <table className="min-w-full">
              <thead className="bg-white sticky top-0">
                <tr className="text-xs text-gray-500 uppercase">
                  {event.type !== 'relay' && (
                    <>
                      <th className="text-left py-2">Bib #</th>
                      <th className="text-left py-2">Name</th>
                      <th className="text-left py-2">School</th>
                    </>
                  )}
                  {event.type === 'relay' && (
                    <th className="text-left py-2">School</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {entries.map((entry: any) => (
                  <tr key={entry.id}>
                    {event.type !== 'relay' && (
                      <>
                        <td className="py-3">
                          <BibNumberDisplay bibNumber={(entry as {bibNumber?: number}).bibNumber} />
                        </td>
                        <td className="py-3">{entry.name}</td>
                        <td className="py-3">{(entry as {school?: string}).school}</td>
                      </>
                    )}
                    {event.type === 'relay' && (
                      <td className="py-3">{entry.name}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No entries found for this event
            </div>
          )}
        </div>
      </div>
    </div>
  );
}