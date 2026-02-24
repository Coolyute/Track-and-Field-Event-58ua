import React from 'react';
import { School } from 'lucide-react';
import { BibNumberDisplay } from '../BibNumberDisplay';

interface Entry {
  type: 'individual' | 'relay';
  gender: 'M' | 'F';
  eventName: string;
  athleteName?: string;
  bibNumber?: number;
  ageCategory?: string;
  ageGroup?: string;
}

interface SchoolEntryCardProps {
  schoolName: string;
  entries: Entry[];
}

export function SchoolEntryCard({ schoolName, entries }: SchoolEntryCardProps) {
  const individualEntries = entries.filter(e => e.type === 'individual');
  const relayEntries = entries.filter(e => e.type === 'relay');

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <div className="bg-gray-50 px-6 py-4 border-b">
        <div className="flex items-center">
          <School className="w-5 h-5 text-blue-600 mr-2" />
          <h3 className="text-lg font-semibold text-gray-900">{schoolName}</h3>
        </div>
      </div>

      <div className="p-6">
        {/* Individual Events */}
        {individualEntries.length > 0 && (
          <div className="mb-6">
            <h4 className="text-sm font-medium text-gray-500 uppercase mb-3">Individual Events</h4>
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
                    <td className="py-2">{entry.athleteName}</td>
                    <td className="py-2">
                      <BibNumberDisplay bibNumber={entry.bibNumber} />
                    </td>
                    <td className="py-2">
                      {entry.gender === 'M' ? 'Boys' : 'Girls'} {entry.ageCategory}
                    </td>
                    <td className="py-2">{entry.eventName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Relay Events */}
        {relayEntries.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-gray-500 uppercase mb-3">Relay Events</h4>
            <table className="min-w-full">
              <thead>
                <tr className="text-xs text-gray-500 uppercase">
                  <th className="text-left py-2">Category</th>
                  <th className="text-left py-2">Event</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {relayEntries.map((entry, index) => (
                  <tr key={`${entry.eventName}-${index}`}>
                    <td className="py-2">
                      {entry.gender === 'M' ? 'Boys' : 'Girls'} {entry.ageGroup}
                    </td>
                    <td className="py-2">{entry.eventName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}