import React from 'react';
import { Medal } from 'lucide-react';

interface TeamPoints {
  schoolId: string;
  schoolName: string;
  totalPoints: number;
  breakdown: Array<{
    eventName: string;
    athleteName?: string;
    position: number;
    points: number;
    type: 'individual' | 'relay';
  }>;
}

interface PublicTeamPointsProps {
  schools: any[];
  athletes: any[];
  trackEvents: any[];
  heats: any[];
  finalPositions: Record<string, any>;
}

export function PublicTeamPoints({ 
  schools, 
  athletes, 
  trackEvents, 
  heats, 
  finalPositions 
}: PublicTeamPointsProps) {
  // Points system
  const individualPointsMap: Record<number, number> = {
    1: 9,  // Gold
    2: 7,  // Silver
    3: 6,  // Bronze
    4: 5,
    5: 4,
    6: 3,
    7: 2,
    8: 1
  };

  // Points system for relay events
  const relayPointsMap: Record<number, number> = {
    1: 12, // Gold
    2: 10, // Silver
    3: 8,  // Bronze
    4: 6,
    5: 5,
    6: 4,
    7: 3,
    8: 2
  };

  // Calculate team points from finals data
  const calculateTeamPoints = () => {
    const schoolPoints: Record<string, TeamPoints> = {};

    // Initialize points for all schools
    schools.forEach(school => {
      schoolPoints[school.id] = {
        schoolId: school.id,
        schoolName: school.name,
        totalPoints: 0,
        breakdown: []
      };
    });

    // Process all events
    trackEvents.forEach(event => {
      const eventHeats = heats.filter((heat: any) => heat.eventId === event.id);
      const allLanes = eventHeats.flatMap((heat: any) => heat.lanes);
      
      // Get finalists with positions
      const finalists = allLanes
        .filter(lane => {
          const position = finalPositions[`${event.id}-${lane.athleteId}`];
          return position !== undefined;
        })
        .map(lane => {
          const position = finalPositions[`${event.id}-${lane.athleteId}`];
          return { ...lane, position };
        });

      finalists.forEach(finalist => {
        if (event.type === 'relay') {
          // For relay events, athleteId is schoolId
          const schoolId = finalist.athleteId;
          // Only process numeric positions
          if (typeof finalist.position === 'number') {
            const points = relayPointsMap[finalist.position] || 0;
            
            if (schoolPoints[schoolId]) {
              schoolPoints[schoolId].totalPoints += points;
              schoolPoints[schoolId].breakdown.push({
                eventName: `${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} ${event.name}`,
                position: finalist.position,
                points,
                type: 'relay'
              });
            }
          }
        } else {
          // For individual events
          const athlete = athletes.find((a: any) => a.id === finalist.athleteId);
          if (athlete && typeof finalist.position === 'number') {
            const points = individualPointsMap[finalist.position] || 0;
            
            if (schoolPoints[athlete.schoolId]) {
              schoolPoints[athlete.schoolId].totalPoints += points;
              schoolPoints[athlete.schoolId].breakdown.push({
                eventName: `${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} ${event.name}`,
                athleteName: athlete.name,
                position: finalist.position,
                points,
                type: 'individual'
              });
            }
          }
        }
      });
    });

    return Object.values(schoolPoints)
      .filter(school => school.totalPoints > 0)
      .sort((a, b) => b.totalPoints - a.totalPoints);
  };

  const teamPoints = calculateTeamPoints();

  const getMedalColor = (position: number) => {
    switch (position) {
      case 1: return 'text-yellow-500';
      case 2: return 'text-gray-400';
      case 3: return 'text-orange-500';
      default: return 'text-gray-500';
    }
  };

  if (teamPoints.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
        <Medal className="w-12 h-12 mx-auto mb-4" />
        <p>No team points available yet</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto -mx-4 sm:mx-0">
      <div className="inline-block min-w-full align-middle">
        <div className="overflow-hidden shadow-md rounded-lg">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th scope="col" className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-1/4">
                  Position
                </th>
                <th scope="col" className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-1/2">
                  School
                </th>
                <th scope="col" className="px-3 sm:px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-1/4">
                  Points
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {teamPoints.map((school, index) => (
                <tr key={school.schoolId} className={index < 3 ? 'bg-gray-50 dark:bg-gray-750' : ''}>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {index < 3 && <Medal className={`hidden sm:block w-5 h-5 mr-2 ${getMedalColor(index + 1)}`} />}
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {index < 3 && (
                          <span className={`sm:hidden mr-1 ${getMedalColor(index + 1)}`}>
                            {index === 0 ? "🥇" : index === 1 ? "🥈" : "🥉"}
                          </span>
                        )}
                        {index + 1}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate max-w-[140px] sm:max-w-none inline-block">
                      {school.schoolName}
                    </span>
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-right">
                    <span className={`text-sm font-bold ${index < 3 ? 'text-blue-600 dark:text-blue-400' : 'text-gray-900 dark:text-gray-100'}`}>
                      {school.totalPoints}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}