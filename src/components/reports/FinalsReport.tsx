import React, { useState, useEffect } from 'react';
import { Medal } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { formatFinalists } from '../../utils/finalsUtils';
import { BibNumberDisplay } from '../BibNumberDisplay';
import { ReportFilters } from './ReportFilters';
import { Heat, TrackEvent, Athlete } from '../../types';

interface Filters {
  ageGroup: string;
  gender: string;
  school: string;
  event: string;
}

export function FinalsReport() {
  const { athletes, schools, trackEvents } = useData();
  const [heats] = useLocalStorage<Heat[]>('heats', []);
  const [finalPositions] = useLocalStorage<Record<string, any>>('finalPositions', {});
  const [straightFinals] = useLocalStorage<Record<string, boolean>>('straightFinals', {});
  const [filters, setFilters] = useState<Filters>({
    ageGroup: 'all',
    gender: 'all',
    school: 'all',
    event: 'all'
  });

  // Custom sort order for events
  const getEventSortOrder = (event: TrackEvent): number => {
    if (event.type !== 'relay') {
      if (event.name === '1200m' && event.ageGroup === 'Open') return 1;
      if (event.name === '800m' && event.ageGroup === 'Open') return 2;
      if (event.name === '400m' && event.ageGroup === 'U13') return 3;
      if (event.name === '400m' && event.ageGroup === 'U15') return 4;
      if (event.name === '80m' && event.ageGroup === 'U9') return 5;
      if (event.name === '100m' && event.ageGroup === 'U11') return 6;
      if (event.name === '100m' && event.ageGroup === 'U13') return 7;
      if (event.name === '100m' && event.ageGroup === 'U15') return 8;
      if (event.name === '150m' && event.ageGroup === 'U9') return 9;
      if (event.name === '200m' && event.ageGroup === 'U11') return 10;
      if (event.name === '200m' && event.ageGroup === 'U13') return 11;
      if (event.name === '200m' && event.ageGroup === 'U15') return 12;
    } else {
      if (event.name === '4x100m Relay' && event.ageGroup === 'U9') return 13;
      if (event.name === '4x100m Relay' && event.ageGroup === 'U11') return 14;
      if (event.name === '4x100m Relay' && event.ageGroup === 'U13') return 15;
      if (event.name === '4x100m Relay' && event.ageGroup === 'U15') return 16;
      if (event.name === 'Medley Relay' && event.ageGroup === 'Open') return 17;
    }
    return 100;
  };

  // Filter and sort events
  const filteredEvents = trackEvents
    .filter(event => {
      if (filters.ageGroup !== 'all' && event.ageGroup !== filters.ageGroup) return false;
      if (filters.gender !== 'all' && event.gender !== filters.gender) return false;
      if (filters.event !== 'all' && event.name !== filters.event) return false;
      return true;
    })
    .sort((a, b) => {
      const orderA = getEventSortOrder(a);
      const orderB = getEventSortOrder(b);
      
      // First sort by custom order
      if (orderA !== orderB) return orderA - orderB;
      
      // Then sort by gender (Girls before Boys)
      if (a.gender !== b.gender) {
        return a.gender === 'F' ? -1 : 1;
      }
      
      return 0;
    });

  const getMedalColor = (position: number) => {
    switch (position) {
      case 1: return 'text-yellow-500';
      case 2: return 'text-gray-400';
      case 3: return 'text-orange-500';
      default: return 'text-gray-500';
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'DNS': return 'bg-gray-100 text-gray-800';
      case 'DNF': return 'bg-orange-100 text-orange-800';
      case 'DQ': return 'bg-red-100 text-red-800';
      default: return '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="screen-only">
        <ReportFilters
          filters={filters}
          onFilterChange={setFilters}
          schools={schools}
          trackEvents={trackEvents}
        />
      </div>

      <div className="space-y-8">
        {filteredEvents.map(event => {
          const finalists = formatFinalists(
            event.id,
            heats,
            trackEvents,
            athletes,
            schools,
            finalPositions
          );

          // Filter finalists by school if school filter is active
          const filteredFinalists = filters.school === 'all' 
            ? finalists 
            : finalists.filter(finalist => {
                if (event.type === 'relay') {
                  return finalist.athleteId === filters.school;
                } else {
                  const athlete = athletes.find(a => a.id === finalist.athleteId);
                  return athlete?.schoolId === filters.school;
                }
              });

          if (filteredFinalists.length === 0) return null;

          const isDistanceEvent = event.name.includes('1200m') || event.name.includes('800m');
          const isStraightFinal = straightFinals?.[event.id] || false;

          return (
            <div key={event.id} className="bg-white rounded-lg shadow-lg overflow-hidden print-event">
              <div className="p-6">
                <h3 className="text-xl font-semibold mb-2">
                  {event.gender === 'M' ? 'Boys' : 'Girls'} {event.ageGroup} - {event.name}
                </h3>
                {(isDistanceEvent || isStraightFinal) && (
                  <p className="text-sm text-gray-500 mb-4">
                    {isDistanceEvent ? 'Distance Event' : 'Straight Final'}
                  </p>
                )}

                <table className="min-w-full">
                  <thead>
                    <tr>
                      {!isDistanceEvent && (
                        <th className="text-left py-2">Lane</th>
                      )}
                      {event.type !== 'relay' && (
                        <th className="text-left py-2">Bib #</th>
                      )}
                      <th className="text-left py-2">{event.type === 'relay' ? 'School' : 'Name'}</th>
                      {event.type !== 'relay' && (
                        <th className="text-left py-2">School</th>
                      )}
                      <th className="text-center py-2">Position</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFinalists.map((finalist) => (
                      <tr key={`${finalist.athleteId}-${finalist.finalLane}`} className="border-t">
                        {!isDistanceEvent && (
                          <td className="py-3">{finalist.finalLane}</td>
                        )}
                        {event.type !== 'relay' && (
                          <td className="py-3">
                            <BibNumberDisplay bibNumber={finalist.bibNumber} />
                          </td>
                        )}
                        <td className="py-3">{finalist.name}</td>
                        {event.type !== 'relay' && (
                          <td className="py-3">{finalist.school}</td>
                        )}
                        <td className="py-3 text-center">
                          {typeof finalist.finalPosition === 'number' ? (
                            <span className={`inline-flex items-center ${getMedalColor(finalist.finalPosition)}`}>
                              {finalist.finalPosition}
                              {finalist.finalPosition <= 3 && (
                                <Medal className="w-4 h-4 ml-1" />
                              )}
                            </span>
                          ) : finalist.finalPosition ? (
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusStyle(finalist.finalPosition)}`}>
                              {finalist.finalPosition}
                            </span>
                          ) : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>

      <style>
        {`
          @media print {
            .screen-only {
              display: none !important;
            }
            .print-event {
              break-inside: avoid;
              page-break-inside: avoid;
            }
          }
        `}
      </style>
    </div>
  );
}