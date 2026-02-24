import React, { useState } from 'react';
import { Medal, List, Table } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { BibNumberDisplay } from '../BibNumberDisplay';
import { ReportFilters } from './ReportFilters';
import { IndexableRecord, Heat, PointsMap } from '../../types';

export function TopAthletesReport() {
  const { athletes, schools, trackEvents } = useData();
  const [heats] = useLocalStorage<Heat[]>('heats', []);
  const [finalPositions] = useLocalStorage<IndexableRecord<number | 'DNS' | 'DNF' | 'DQ'>>('finalPositions', {});
  const [viewMode, setViewMode] = useState<'simple' | 'detailed'>('simple');
  const [filters, setFilters] = useState({
    ageGroup: 'all',
    gender: 'all',
    school: 'all',
    event: 'all'
  });

  const pointsMap: PointsMap = {
    1: 9,  // Gold
    2: 7,  // Silver
    3: 6,  // Bronze
    4: 5,
    5: 4,
    6: 3,
    7: 2,
    8: 1
  };

  const athleteResultsMap = new Map();

  trackEvents.forEach(event => {
    if (event.type === 'relay') return;

    const eventHeats = heats.filter((heat: Heat) => heat.eventId === event.id);
    const allLanes = eventHeats.flatMap(heat => heat.lanes);
    
    allLanes
      .filter(lane => {
        const position = finalPositions[`${event.id}-${lane.athleteId}`];
        return position !== undefined;
      })
      .forEach(lane => {
        const position = finalPositions[`${event.id}-${lane.athleteId}`];
        const athlete = athletes.find(a => a.id === lane.athleteId);
        const school = schools.find(s => s.id === athlete?.schoolId);

        if (athlete && school && position) {
          if (
            (filters.ageGroup !== 'all' && athlete.ageCategory !== filters.ageGroup) ||
            (filters.gender !== 'all' && athlete.gender !== filters.gender) ||
            (filters.school !== 'all' && athlete.schoolId !== filters.school)
          ) {
            return;
          }

          const points = typeof position === 'number' ? pointsMap[position] || 0 : 0;
          const result = {
            name: athlete.name,
            school: school.name,
            event: `${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} ${event.name}`,
            position,
            points,
            ageGroup: athlete.ageCategory,
            gender: athlete.gender,
            bibNumber: athlete.bibNumber
          };

          if (!athleteResultsMap.has(athlete.id)) {
            athleteResultsMap.set(athlete.id, {
              name: athlete.name,
              school: school.name,
              ageGroup: athlete.ageCategory,
              gender: athlete.gender,
              bibNumber: athlete.bibNumber,
              totalPoints: 0,
              events: []
            });
          }

          const athleteEntry = athleteResultsMap.get(athlete.id);
          athleteEntry.totalPoints += points;
          athleteEntry.events.push(result);
          athleteResultsMap.set(athlete.id, athleteEntry);
        }
      });
  });

  const athletesByCategory = Array.from(athleteResultsMap.values()).reduce((acc, athlete) => {
    const key = `${athlete.gender}-${athlete.ageGroup}`;
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(athlete);
    return acc;
  }, {} as Record<string, any[]>);

  const ageGroups = ['U9', 'U11', 'U13', 'U15', 'Open'];
  const genders = ['F', 'M'];
  const topAthletes: any[] = [];

  ageGroups.forEach(ageGroup => {
    genders.forEach(gender => {
      const key = `${gender}-${ageGroup}`;
      if (athletesByCategory[key]) {
        const sortedAthletes = athletesByCategory[key].sort((a: any, b: any) => b.totalPoints - a.totalPoints);
        if (sortedAthletes.length > 0) {
          const highestPoints = sortedAthletes[0].totalPoints;
          const tiedAthletes = sortedAthletes.filter((athlete: any) => athlete.totalPoints === highestPoints);
          topAthletes.push(...tiedAthletes);
        }
      }
    });
  });

  const getMedalColor = (position: number) => {
    switch (position) {
      case 1: return 'text-yellow-500';
      case 2: return 'text-gray-400';
      case 3: return 'text-orange-500';
      default: return 'text-gray-500';
    }
  };

  if (topAthletes.length === 0) {
    return (
      <div className="text-center py-4 text-gray-500">
        No results available for the selected filters
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="screen-only">
        <div className="flex justify-end space-x-2 mb-4">
          <button
            onClick={() => setViewMode('simple')}
            className={`p-1.5 rounded-lg ${
              viewMode === 'simple' 
                ? 'bg-blue-100 text-blue-700' 
                : 'text-gray-500 hover:bg-gray-100'
            }`}
            title="Simple View"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('detailed')}
            className={`p-1.5 rounded-lg ${
              viewMode === 'detailed' 
                ? 'bg-blue-100 text-blue-700' 
                : 'text-gray-500 hover:bg-gray-100'
            }`}
            title="Detailed View"
          >
            <Table className="w-4 h-4" />
          </button>
        </div>
      </div>

      {viewMode === 'simple' ? (
        <div className="space-y-2">
          {topAthletes.map((athlete, index) => {
            const prevAthlete = index > 0 ? topAthletes[index - 1] : null;
            const isNewCategory = prevAthlete && 
              (prevAthlete.ageGroup !== athlete.ageGroup || prevAthlete.gender !== athlete.gender);

            return (
              <div 
                key={`${athlete.gender}-${athlete.ageGroup}-${index}`}
                className={`${isNewCategory ? 'mt-4' : ''}`}
              >
                <div className="bg-white rounded-lg shadow p-3">
                  <div className="text-sm font-medium text-gray-900">
                    {athlete.gender === 'M' ? 'Boys' : 'Girls'} {athlete.ageGroup}
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium">{athlete.name}</span>
                      <span className="text-gray-500">•</span>
                      <span className="text-gray-700">{athlete.school}</span>
                    </div>
                    <div className="font-bold text-blue-600">{athlete.totalPoints} pts</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {topAthletes.map((athlete, index) => {
            const prevAthlete = index > 0 ? topAthletes[index - 1] : null;
            const isNewCategory = prevAthlete && 
              (prevAthlete.ageGroup !== athlete.ageGroup || prevAthlete.gender !== athlete.gender);

            return (
              <div 
                key={`${athlete.gender}-${athlete.ageGroup}-${index}`}
                className={`${isNewCategory ? 'mt-6' : ''}`}
              >
                <div className="bg-white rounded-lg shadow overflow-hidden">
                  <div className="p-3 border-b">
                    <div className="text-sm font-medium text-gray-900">
                      {athlete.gender === 'M' ? 'Boys' : 'Girls'} {athlete.ageGroup}
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-medium">{athlete.name}</span>
                        <span className="text-gray-500">•</span>
                        <span className="text-gray-700">{athlete.school}</span>
                      </div>
                      <div className="font-bold text-blue-600">{athlete.totalPoints} pts</div>
                    </div>
                  </div>

                  <div className="p-3">
                    <table className="min-w-full">
                      <thead>
                        <tr className="text-xs text-gray-500 uppercase">
                          <th className="text-left py-1">Event</th>
                          <th className="text-center py-1">Position</th>
                          <th className="text-right py-1">Points</th>
                        </tr>
                      </thead>
                      <tbody>
                        {athlete.events
                          .sort((a: any, b: any) => b.points - a.points)
                          .map((event: any, i: number) => (
                            <tr key={i} className="border-t">
                              <td className="py-1.5">{event.event}</td>
                              <td className="py-1.5 text-center">
                                <span className={`inline-flex items-center ${getMedalColor(event.position)}`}>
                                  {event.position}
                                  {event.position <= 3 && (
                                    <Medal className="w-3.5 h-3.5 ml-1" />
                                  )}
                                </span>
                              </td>
                              <td className="py-1.5 text-right font-medium">{event.points}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <style>
        {`
          @media print {
            .screen-only {
              display: none !important;
            }
            @page {
              margin: 1.5cm;
            }
            .space-y-4 > * + * {
              margin-top: 1rem !important;
            }
            .mt-4,
            .mt-6 {
              margin-top: 1rem !important;
            }
          }
        `}
      </style>
    </div>
  );
}