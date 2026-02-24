import { useState, useMemo } from 'react';
import { Medal, List, Table } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { BibNumberDisplay } from '../BibNumberDisplay';
import { IndexableRecord, Heat } from '../../types';

interface AthleteResult {
  name: string;
  school: string;
  ageGroup: string;
  gender: string;
  bibNumber?: number;
  totalPoints: number;
  events: {
    event: string;
    position: number;
    points: number;
  }[];
}

export function TopAthletes() {
  const { athletes, schools, trackEvents } = useData();
  const [heats] = useLocalStorage<Heat[]>('heats', []);
  const [finalPositions] = useLocalStorage<IndexableRecord<number | 'DNS' | 'DNF' | 'DQ'>>('finalPositions', {});
  const [viewMode, setViewMode] = useState<'simple' | 'detailed'>('simple');

  const pointsMap: Record<number, number> = {
    1: 9,  // Gold
    2: 7,  // Silver
    3: 6,  // Bronze
    4: 5,
    5: 4,
    6: 3,
    7: 2,
    8: 1
  };

  const athleteResultsMap = new Map<string, AthleteResult>();

  trackEvents.forEach(event => {
    if (event.type === 'relay') return;

    const eventHeats = heats.filter((heat) => heat.eventId === event.id);
    const allLanes = eventHeats.flatMap(heat => heat.lanes);
    
    allLanes
      .filter(lane => lane && lane.athleteId) // Add null check
      .filter(lane => {
        const position = finalPositions[`${event.id}-${lane.athleteId}`];
        return position !== undefined;
      })
      .forEach(lane => {
        const position = finalPositions[`${event.id}-${lane.athleteId}`];
        const athlete = athletes.find(a => a.id === lane.athleteId);
        const school = schools.find(s => s.id === athlete?.schoolId);

        if (athlete && school && typeof position === 'number') {
          const points = pointsMap[position] || 0;
          
          // Find the primary athlete (non-Open category) for this person
          const primaryAthlete = athletes.find(a => 
            a.name === athlete.name && 
            a.schoolId === athlete.schoolId && 
            a.gender === athlete.gender &&
            a.ageCategory !== 'Open'
          ) || athlete; // Fallback to current athlete if no primary found
          
          // Use primary athlete's age category for grouping
          const groupingAgeCategory = primaryAthlete.ageCategory;
          
          const result = {
            name: athlete.name,
            school: school.name,
            event: `${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} ${event.name}`,
            position,
            points,
            ageGroup: groupingAgeCategory,
            gender: athlete.gender,
            bibNumber: athlete.bibNumber
          };

          // Use a composite key based on name, school, and gender to group all variants of the same athlete
          const athleteKey = `${athlete.name}-${athlete.schoolId}-${athlete.gender}`;
          
          if (!athleteResultsMap.has(athleteKey)) {
            athleteResultsMap.set(athleteKey, {
              name: athlete.name,
              school: school.name,
              ageGroup: groupingAgeCategory,
              gender: athlete.gender,
              bibNumber: primaryAthlete.bibNumber,
              totalPoints: 0,
              events: []
            });
          }

          const athleteEntry = athleteResultsMap.get(athleteKey)!;
          athleteEntry.totalPoints += points;
          athleteEntry.events.push(result);
          athleteResultsMap.set(athleteKey, athleteEntry);
        }
      });
  });

  const athletesByCategory: Record<string, AthleteResult[]> = Array.from(athleteResultsMap.values()).reduce((acc, athlete) => {
    const key = `${athlete.gender}-${athlete.ageGroup}`;
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(athlete);
    return acc;
  }, {} as Record<string, AthleteResult[]>);

  const ageGroups: string[] = ['U9', 'U11', 'U13', 'U15', 'Open'];
  const genders = ['F', 'M'];
  const topAthletes: AthleteResult[] = [];

  ageGroups.forEach(ageGroup => {
    genders.forEach(gender => {
      const key = `${gender}-${ageGroup}`;
      if (athletesByCategory[key]) {
        const sortedAthletes = athletesByCategory[key].sort((a: AthleteResult, b: AthleteResult) => b.totalPoints - a.totalPoints);
        if (sortedAthletes.length > 0) {
          const highestPoints = sortedAthletes[0].totalPoints;
          const tiedAthletes = sortedAthletes.filter((athlete: AthleteResult) => athlete.totalPoints === highestPoints);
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
        No results available yet
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-base font-semibold text-gray-900">Top Athletes by Category</h2>
        <div className="flex space-x-1">
          <button
            onClick={() => setViewMode('simple')}
            className={`p-1 rounded ${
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
            className={`p-1 rounded ${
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
                className={`${isNewCategory ? 'mt-3' : ''}`}
              >
                <div className="bg-white rounded-lg shadow p-2">
                  <div className="text-xs font-medium text-gray-700">
                    {athlete.gender === 'M' ? 'Boys' : 'Girls'} {athlete.ageGroup}
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <div className="flex items-center space-x-2 text-sm">
                      <span className="font-medium">{athlete.name}</span>
                      <span className="text-gray-400">•</span>
                      <span className="text-gray-600">{athlete.school}</span>
                    </div>
                    <div className="text-sm font-bold text-blue-600">{athlete.totalPoints} pts</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {topAthletes.map((athlete, index) => {
            const prevAthlete = index > 0 ? topAthletes[index - 1] : null;
            const isNewCategory = prevAthlete && 
              (prevAthlete.ageGroup !== athlete.ageGroup || prevAthlete.gender !== athlete.gender);

            return (
              <div 
                key={`${athlete.gender}-${athlete.ageGroup}-${index}`}
                className={`${isNewCategory ? 'mt-4' : ''}`}
              >
                <div className="bg-white rounded-lg shadow overflow-hidden">
                  <div className="p-2 border-b">
                    <div className="text-xs font-medium text-gray-700">
                      {athlete.gender === 'M' ? 'Boys' : 'Girls'} {athlete.ageGroup}
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <div className="flex items-center space-x-2 text-sm">
                        <span className="font-medium">{athlete.name}</span>
                        <span className="text-gray-400">•</span>
                        <span className="text-gray-600">{athlete.school}</span>
                      </div>
                      <div className="text-sm font-bold text-blue-600">{athlete.totalPoints} pts</div>
                    </div>
                  </div>

                  <div className="p-2">
                    <table className="min-w-full">
                      <thead>
                        <tr className="text-xs text-gray-500 uppercase">
                          <th className="text-left py-1">Event</th>
                          <th className="text-center py-1">Position</th>
                          <th className="text-right py-1">Points</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        {athlete.events
                          .sort((a, b) => b.points - a.points)
                          .map((event, i) => (
                            <tr key={i} className="border-t">
                              <td className="py-1">{event.event}</td>
                              <td className="py-1 text-center">
                                <span className={`inline-flex items-center ${getMedalColor(event.position)}`}>
                                  {event.position}
                                  {event.position <= 3 && (
                                    <Medal className="w-3 h-3 ml-1" />
                                  )}
                                </span>
                              </td>
                              <td className="py-1 text-right font-medium">{event.points}</td>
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
    </div>
  );
}