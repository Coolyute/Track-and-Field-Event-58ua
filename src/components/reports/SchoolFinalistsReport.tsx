import React, { useState } from 'react';
import { Medal } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { formatFinalists } from '../../utils/finalsUtils';
import { BibNumberDisplay } from '../BibNumberDisplay';
import { ReportFilters } from './ReportFilters';
import { IndexableRecord, Heat } from '../../types';

export function SchoolFinalistsReport() {
  const { schools, athletes, trackEvents } = useData();
  const [heats] = useLocalStorage<Heat[]>('heats', []);
  const [finalPositions] = useLocalStorage<IndexableRecord<number | 'DNS' | 'DNF' | 'DQ'>>('finalPositions', {});
  const [filters, setFilters] = useState({
    ageGroup: 'all',
    gender: 'all',
    school: 'all',
    event: 'all'
  });

  // Get all finalists from the Finals Report logic
  const finalistsData = trackEvents
    .filter(event => {
      if (filters.ageGroup !== 'all' && event.ageGroup !== filters.ageGroup) return false;
      if (filters.gender !== 'all' && event.gender !== filters.gender) return false;
      if (filters.event !== 'all' && event.name !== filters.event) return false;
      return true;
    })
    .map(event => {
      const finalists = formatFinalists(
        event.id,
        heats,
        trackEvents,
        athletes,
        schools,
        finalPositions as Record<string, number>
      );

      return {
        eventName: `${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} - ${event.name}`,
        finalists,
        type: event.type
      };
    })
    .filter(event => event.finalists.length > 0);

  // Group finalists by school
  const schoolFinalists = schools
    .map(school => {
      const finalists: any[] = [];

      finalistsData.forEach(event => {
        event.finalists.forEach(finalist => {
          if (event.type === 'relay') {
            if (finalist.athleteId === school.id) {
              finalists.push({
                eventName: event.eventName,
                type: 'relay',
                position: finalist.finalPosition,
                lane: finalist.lane
              });
            }
          } else {
            const athlete = athletes.find(a => a.id === finalist.athleteId);
            if (athlete?.schoolId === school.id) {
              finalists.push({
                eventName: event.eventName,
                type: 'individual',
                athleteName: finalist.name,
                bibNumber: finalist.bibNumber,
                position: finalist.finalPosition,
                lane: finalist.lane
              });
            }
          }
        });
      });

      return {
        schoolName: school.name,
        finalists
      };
    })
    .filter(school => 
      (filters.school === 'all' || schools.find(s => s.name === school.schoolName)?.id === filters.school) && 
      school.finalists.length > 0
    );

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

  if (schoolFinalists.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No finalists data available for the selected filters
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ReportFilters
        filters={filters}
        onFilterChange={setFilters}
        schools={schools}
        trackEvents={trackEvents}
      />

      {schoolFinalists.map((school) => (
        <div key={school.schoolName} className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="bg-gray-50 px-6 py-4 border-b">
            <h3 className="text-xl font-semibold text-gray-900">{school.schoolName}</h3>
          </div>

          <div className="p-6">
            <table className="min-w-full">
              <thead>
                <tr className="text-xs text-gray-500 uppercase">
                  <th className="text-left py-2">Event</th>
                  <th className="text-left py-2">Type</th>
                  <th className="text-left py-2">Athlete</th>
                  <th className="text-center py-2">Lane</th>
                  <th className="text-center py-2">Position</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {school.finalists.map((finalist, index) => (
                  <tr key={`${finalist.eventName}-${index}`}>
                    <td className="py-3">{finalist.eventName}</td>
                    <td className="py-3 capitalize">{finalist.type}</td>
                    <td className="py-3">
                      {finalist.type === 'relay' ? (
                        school.schoolName
                      ) : (
                        <div className="flex items-center space-x-2">
                          <span>{finalist.athleteName}</span>
                          <BibNumberDisplay bibNumber={finalist.bibNumber} />
                        </div>
                      )}
                    </td>
                    <td className="py-3 text-center">{finalist.lane}</td>
                    <td className="py-3 text-center">
                      {finalist.position ? (
                        typeof finalist.position === 'number' ? (
                          <span className={`inline-flex items-center ${getMedalColor(finalist.position)}`}>
                            {finalist.position}
                            {finalist.position <= 3 && (
                              <Medal className="w-4 h-4 ml-1" />
                            )}
                          </span>
                        ) : (
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusStyle(finalist.position)}`}>
                            {finalist.position}
                          </span>
                        )
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}