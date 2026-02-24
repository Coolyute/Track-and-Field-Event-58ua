import React from 'react';
import { useData } from '../../context/DataContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { BibNumberDisplay } from '../BibNumberDisplay';
import { Heat, TrackEvent } from '../../types';

interface HeatsReportProps {
  reportType: 'individual' | 'relay';
  filters: {
    ageGroup: string;
    gender: string;
    school: string;
    event: string;
  };
}

export function HeatsReport({ reportType, filters }: HeatsReportProps) {
  const { schools, athletes, trackEvents } = useData();
  const [heats] = useLocalStorage<Heat[]>('heats', []);

  // Get all events that match the filters
  const filteredEvents = trackEvents
    .filter(event => {
      if (reportType === 'relay' ? event.type !== 'relay' : event.type === 'relay') return false;
      if (filters.ageGroup !== 'all' && event.ageGroup !== filters.ageGroup) return false;
      if (filters.gender !== 'all' && event.gender !== filters.gender) return false;
      if (filters.event !== 'all' && event.name !== filters.event) return false;
      return true;
    });

  // For each event, get its heats
  const eventHeats = filteredEvents.map(event => {
    const eventHeats = heats
      .filter(heat => heat.eventId === event.id && !heat.isFinals)
      .map((heat: any) => ({
        ...heat,
        lanes: heat.lanes.map((lane: any) => {
          if (reportType === 'relay') {
            const school = schools.find(s => s.id === lane.athleteId);
            if (filters.school !== 'all' && school?.id !== filters.school) return null;
            return {
              lane: lane.lane,
              name: school?.name || '',
              position: lane.position
            };
          } else {
            const athlete = athletes.find(a => a.id === lane.athleteId);
            const school = schools.find(s => s.id === athlete?.schoolId);
            if (filters.school !== 'all' && school?.id !== filters.school) return null;
            return {
              lane: lane.lane,
              name: athlete?.name || '',
              school: school?.name || '',
              bibNumber: athlete?.bibNumber,
              position: lane.position
            };
          }
        }).filter(Boolean)
      }))
      .filter(heat => heat.lanes.length > 0);

    return {
      event,
      heats: eventHeats
    };
  }).filter(eventData => eventData.heats.length > 0);

  if (eventHeats.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No heats data available for the selected filters
      </div>
    );
  }

  const getPositionStyle = (position: number | 'DNS' | 'DNF' | 'DQ' | undefined) => {
    if (!position) return '';
    if (typeof position === 'string') {
      switch (position) {
        case 'DNS': return 'bg-gray-100 text-gray-800';
        case 'DNF': return 'bg-orange-100 text-orange-800';
        case 'DQ': return 'bg-red-100 text-red-800';
        default: return '';
      }
    }
    switch (position) {
      case 1: return 'text-yellow-500 font-bold';
      case 2: return 'text-gray-500 font-bold';
      case 3: return 'text-orange-500 font-bold';
      default: return 'text-gray-700';
    }
  };

  return (
    <div className="space-y-8">
      {eventHeats.map(({ event, heats }) => (
        <div key={event.id} className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="p-6">
            <h3 className="text-xl font-semibold mb-4">
              {event.gender === 'M' ? 'Boys' : 'Girls'} {event.ageGroup} - {event.name}
            </h3>

            <div className="space-y-6">
              {heats.map((heat, index) => (
                <div key={heat.id} className="bg-gray-50 rounded-lg p-4">
                  <h4 className="text-lg font-medium text-gray-900 mb-4">Heat {heat.heatNumber}</h4>
                  <table className="min-w-full">
                    <thead>
                      <tr>
                        <th className="text-left py-2">Lane</th>
                        {reportType !== 'relay' && (
                          <th className="text-left py-2">Bib #</th>
                        )}
                        <th className="text-left py-2">{reportType === 'relay' ? 'School' : 'Name'}</th>
                        {reportType !== 'relay' && (
                          <th className="text-left py-2">School</th>
                        )}
                        <th className="text-center py-2">Position</th>
                      </tr>
                    </thead>
                    <tbody>
                      {heat.lanes.map((lane: any) => (
                        <tr key={`${heat.id}-${lane.lane}`} className="border-t">
                          <td className="py-2">{lane.lane}</td>
                          {reportType !== 'relay' && (
                            <td className="py-2">
                              <BibNumberDisplay bibNumber={lane.bibNumber} />
                            </td>
                          )}
                          <td className="py-2">{lane.name}</td>
                          {reportType !== 'relay' && (
                            <td className="py-2">{lane.school}</td>
                          )}
                          <td className="py-2 text-center">
                            {typeof lane.position === 'string' ? (
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPositionStyle(lane.position)}`}>
                                {lane.position}
                              </span>
                            ) : (
                              <span className={getPositionStyle(lane.position)}>
                                {lane.position || '-'}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}