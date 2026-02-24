import React, { useState } from 'react';
import { Medal, ArrowLeft, Clock } from 'lucide-react';
import { BibNumberDisplay } from '../BibNumberDisplay';
import { Heat, TrackEvent, PublicEventEntry } from '../../types';
import { laneAssignmentOrder } from '../../utils/laneUtils';
import { Link, useNavigate } from 'react-router-dom';

interface PublicEventResultsProps {
  eventId: string;
  trackEvents: any[];
  athletes: any[];
  schools: any[];
  heats: any[];
  finalPositions: Record<string, any>;
  finalTimes: Record<string, string>;
  heatTimes: Record<string, string>;
  straightFinals: Record<string, boolean>;
  onBack: () => void;
  standalone?: boolean;
}

// Define a more specific type for finalist
interface PublicFinalist {
  athleteId: string;
  lane: number;
  name: string;
  school?: string; 
  bibNumber?: number;
  position?: number | 'DNS' | 'DNF' | 'DQ';
  time?: string;
  heatNumber?: number;
  heatPosition?: number;
}

export function PublicEventResults({ 
  eventId, 
  trackEvents,
  athletes,
  schools,
  heats,
  finalPositions,
  finalTimes,
  heatTimes,
  straightFinals,
  onBack, 
  standalone = false 
}: PublicEventResultsProps) {
  // Check if we have final positions for this event
  const hasFinalResults = Object.keys(finalPositions).some(key => 
    key.startsWith(`${eventId}-`)
  );
  
  const [activeView, setActiveView] = useState<'heats' | 'finals'>(hasFinalResults ? 'finals' : 'heats');
  const navigate = useNavigate();
  
  // Find the selected event
  const event = trackEvents.find((e: any) => e.id === eventId);
  if (!event) return <p className="text-center py-8">Event not found</p>;
  
  // Get all heats for this event
  const eventHeats = heats.filter((heat: any) => heat.eventId === eventId);
  
  // For relay events, we need to show schools instead of athletes
  const isRelay = event.type === 'relay';

  // Format a list of regular heats (not finals)
  const regularHeats = eventHeats.filter((heat: any) => !heat.isFinals);

  // Check if there's a finals heat
  const finalsHeat = eventHeats.find((heat: any) => heat.isFinals);
  const isStraightFinal = straightFinals[eventId];
  const isDistanceEvent = event.name.includes('1200m') || event.name.includes('800m');
  const isFieldEvent = event.type === 'field';

  // Check if any athlete in this event has a position assigned
  const hasHeatResults = regularHeats.some((heat: any) => 
    heat.lanes.some((lane: any) => typeof lane.position === 'number' || typeof lane.position === 'string')
  );


  // Get list of entries for this event (even without heats)
  const getEventEntries = (): PublicEventEntry[] => {
    if (isRelay) {
      // Find all schools in relay entries
      const schoolIds: string[] = [];
      for (const heat of eventHeats) {
        for (const lane of heat.lanes) {
          if (!schoolIds.includes(lane.athleteId)) {
            schoolIds.push(lane.athleteId);
          }
        }
      }
      
      return schoolIds.map(schoolId => {
        const school = schools.find((s: any) => s.id === schoolId);
        return {
          athleteId: schoolId,
          name: school?.name || 'Unknown Team',
          school: school?.name || ''
        };
      });
    } else {
      // Find all athletes in this event
      const athleteIds: string[] = [];
      for (const heat of eventHeats) {
        for (const lane of heat.lanes) {
          if (!athleteIds.includes(lane.athleteId)) {
            athleteIds.push(lane.athleteId);
          }
        }
      }
      
      // Add athletes from entries that might not be in heats yet
      const additionalAthletes = athletes.filter((athlete: any) => 
        athlete.events.includes(event.name) &&
        athlete.gender === event.gender &&
        athlete.ageCategory === event.ageGroup &&
        !athleteIds.includes(athlete.id)
      );
      
      for (const athlete of additionalAthletes) {
        athleteIds.push(athlete.id);
      }
      
      return athleteIds.map(athleteId => {
        const athlete = athletes.find((a: any) => a.id === athleteId);
        const school = schools.find((s: any) => s.id === athlete?.schoolId);
        return {
          athleteId,
          name: athlete?.name || 'Unknown Athlete',
          school: school?.name || '-',
          bibNumber: athlete?.bibNumber
        };
      });
    }
  };
      
  // Format finalists either from finals heat or from final positions
  const finalists: PublicFinalist[] = [];
  
  // First, determine the base finalists (lineup with lane assignments)
  let baseFinalists: Array<{
    athleteId: string;
    lane: number;
    name: string;
    school?: string;
    bibNumber?: number;
    heatNumber?: number;
    heatPosition?: number;
  }> = [];
  
  if (finalsHeat) {
    // Use the finals heat for base lineup
    baseFinalists = finalsHeat.lanes.map((lane: any) => {
      if (isRelay) {
        const school = schools.find((s: any) => s.id === lane.athleteId);
        return {
          athleteId: lane.athleteId,
          lane: lane.lane,
          name: school?.name || 'Unknown Team',
        };
      } else {
        const athlete = athletes.find((a: any) => a.id === lane.athleteId);
        const school = schools.find((s: any) => s.id === athlete?.schoolId);
        return {
          athleteId: lane.athleteId,
          lane: lane.lane,
          name: athlete?.name || 'Unknown Athlete',
          school: school?.name,
          bibNumber: athlete?.bibNumber,
        };
      }
    });
  } else if (isStraightFinal || isDistanceEvent || isFieldEvent) {
    // For straight finals, use all entries with lane assignment order
    const entries = getEventEntries();
    
    baseFinalists = entries.map((entry, idx) => {
      // Use lane assignment order for up to 8 entries, then sequential
      const lane = idx < laneAssignmentOrder.length ? laneAssignmentOrder[idx] : idx + 1;
      
      return {
        ...entry,
        lane,
      };
    });
  } else if (hasHeatResults) {
    // Use top finishers from heats to create a projected finals lineup
    const allLanes = regularHeats.flatMap((heat: any) => heat.lanes);
    const positionedLanes = allLanes.filter((lane: any) => {
      return typeof lane.position === 'number';
    }).sort((a, b) => (a.position as number) - (b.position as number))
      .slice(0, 8); // Take top 8 for finals
    
    baseFinalists = positionedLanes.map((lane: any, index) => {
      const finalLane = laneAssignmentOrder[index] || (index + 1);
      
      if (isRelay) {
        const school = schools.find((s: any) => s.id === lane.athleteId);
        return {
          athleteId: lane.athleteId,
          lane: finalLane,
          name: school?.name || 'Unknown Team',
          heatNumber: regularHeats.find((h: any) => h.lanes.some((l: any) => l.athleteId === lane.athleteId))?.heatNumber,
          heatPosition: lane.position,
        };
      } else {
        const athlete = athletes.find((a: any) => a.id === lane.athleteId);
        const school = schools.find((s: any) => s.id === athlete?.schoolId);
        return {
          athleteId: lane.athleteId,
          lane: finalLane,
          name: athlete?.name || 'Unknown Athlete',
          school: school?.name,
          bibNumber: athlete?.bibNumber,
          heatNumber: regularHeats.find((h: any) => h.lanes.some((l: any) => l.athleteId === lane.athleteId))?.heatNumber,
          heatPosition: lane.position,
        };
      }
    });
  }
  
  // Now apply final positions and times to the base finalists
  baseFinalists.forEach((baseFinalist) => {
    const position = finalPositions[`${eventId}-${baseFinalist.athleteId}`];
    const time = finalTimes[`${eventId}-${baseFinalist.athleteId}`];
    
    finalists.push({
      ...baseFinalist,
      position, // Only set if exists in finalPositions, otherwise undefined
      time,
    });
  });
  
  // Sort finalists by position
  const sortedFinalists = [...finalists].sort((a, b) => {
    // If both have positions, sort by position
    if (a.position && b.position) {
      // If either is a special status (DNS, DNF, DQ), put at the end
      const isASpecial = typeof a.position === 'string';
      const isBSpecial = typeof b.position === 'string';
      
      if (isASpecial && !isBSpecial) return 1;
      if (!isASpecial && isBSpecial) return -1;
      if (isASpecial && isBSpecial) {
        // Sort DNS, DNF, DQ alphabetically if both are special statuses
        return (a.position as string).localeCompare(b.position as string);
      }

      return (a.position as number) - (b.position as number);
    }
    
    // If only one has position, put the one with position first
    if (a.position) return -1;
    if (b.position) return 1;
    
    // If neither has position, sort by lane number
    return a.lane - b.lane;
  });
  
  const getMedalColor = (position: number) => {
    switch (position) {
      case 1: return 'text-yellow-500 dark:text-yellow-400';
      case 2: return 'text-gray-400 dark:text-gray-300';
      case 3: return 'text-orange-500 dark:text-orange-400';
      default: return 'text-gray-500 dark:text-gray-400';
    }
  };
  
  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'DNS': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
      case 'DNF': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300';
      case 'DQ': return 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300';
      default: return '';
    }
  };

  // Check if we have any time data to show the time column
  const showTimes = sortedFinalists.some(f => f.time) || regularHeats.some((heat: any) => 
    heat.lanes.some((lane: any) => heatTimes[`${heat.id}-${lane.athleteId}`])
  );

  const entriesWithoutHeats = getEventEntries();

  // Determine if we should show finals section based on the rules
  // Show finals if: straight final OR distance/field event OR if heat results exist
  const shouldShowFinals = isStraightFinal || isDistanceEvent || isFieldEvent || hasHeatResults;
  
  // Determine which athletes have qualified for finals
  // Method: collect all athlete IDs that appear in the finalists list
  const qualifiedAthleteIds = new Set(finalists.map(f => f.athleteId));

  return (
    <div className="py-6">
      <button 
        onClick={onBack} 
        className="mb-4 text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 text-sm font-medium flex items-center"
      >
        <ArrowLeft className="w-4 h-4 mr-1" />
        Back to all events
      </button>
      
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-3">
          <h1 className="text-lg font-bold">
            {event.gender === 'M' ? 'Boys' : 'Girls'} {event.ageGroup} - {event.name}
          </h1>
          <p className="text-blue-100 text-xs mt-1">
            {event.type === 'track' ? 'Track Event' : event.type === 'field' ? 'Field Event' : 'Relay'}
          </p>
        </div>

        {/* Tabs Navigation */}
        <div className="border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-750">
          <div className="flex">
            <button
              className={`flex-1 px-4 py-2 text-center text-sm font-medium ${
                activeView === 'heats'
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400 bg-white dark:bg-gray-800'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
              onClick={() => setActiveView('heats')}
            >
              Heats
            </button>
            
            <button
              className={`flex-1 px-4 py-2 text-center text-sm font-medium ${
                activeView === 'finals'
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400 bg-white dark:bg-gray-800'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
              onClick={() => setActiveView('finals')}
            >
              Finals
            </button>
          </div>
        </div>
        
        <div className="p-3">
          {activeView === 'heats' && (
            <>
              {regularHeats.length > 0 ? (
                <div className="space-y-4">
                  {regularHeats.map((heat: any) => (
                    <div key={heat.id} className="bg-gray-50 dark:bg-gray-750 rounded-lg overflow-hidden">
                      <h3 className="text-base font-medium text-gray-800 dark:text-gray-200 px-3 py-2 bg-gray-100 dark:bg-gray-700">
                        Heat {heat.heatNumber}
                      </h3>
                      
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="text-xs text-gray-500 dark:text-gray-400 font-medium border-b dark:border-gray-700">
                              <th className="px-2 py-1 text-left whitespace-nowrap">Pos.</th>
                              <th className="px-2 py-1 text-left whitespace-nowrap">Lane</th>
                              <th className="px-2 py-1 text-left whitespace-nowrap">{isRelay ? 'Team' : 'Athlete'}</th>
                              {!isRelay && (
                                <th className="px-2 py-1 text-left whitespace-nowrap">Team</th>
                              )}
                              {!isRelay && (
                                <th className="px-2 py-1 text-left whitespace-nowrap">Bib #</th>
                              )}
                              {showTimes && (
                                <th className="px-2 py-1 text-left whitespace-nowrap">Time</th>
                              )}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {heat.lanes.map((lane: any) => {
                              const position = lane.position;
                              const time = heatTimes[`${heat.id}-${lane.athleteId}`];
                              const isQualified = qualifiedAthleteIds.has(lane.athleteId);
                              
                              if (isRelay) {
                                const school = schools.find((s: any) => s.id === lane.athleteId);
                                return (
                                  <tr key={`${lane.athleteId}-${lane.lane}`} className="hover:bg-gray-100 dark:hover:bg-gray-700 text-sm">
                                    <td className="px-2 py-1.5 whitespace-nowrap">
                                      {typeof position === 'number' ? (
                                        <div className="flex items-center space-x-1">
                                          <span>{position}</span>
                                          {isQualified && (
                                            <span className="inline-flex items-center px-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                                              Q
                                            </span>
                                          )}
                                        </div>
                                      ) : position ? (
                                        <span className={`px-1 py-0.5 text-xs rounded-full font-medium ${getStatusStyle(position as string)}`}>
                                          {position}
                                        </span>
                                      ) : (
                                        '-'
                                      )}
                                    </td>
                                    <td className="px-2 py-1.5 whitespace-nowrap">{lane.lane}</td>
                                    <td className="px-2 py-1.5 font-medium dark:text-white">{school?.name || 'Unknown Team'}</td>
                                    {showTimes && (
                                      <td className="px-2 py-1.5 whitespace-nowrap">
                                        {time ? (
                                          <div className="flex items-center text-gray-600 dark:text-gray-300 text-xs">
                                            <Clock className="w-3 h-3 mr-1 text-gray-400" />
                                            <span>{time}</span>
                                          </div>
                                        ) : (
                                          '-'
                                        )}
                                      </td>
                                    )}
                                  </tr>
                                );
                              } else {
                                const athlete = athletes.find((a: any) => a.id === lane.athleteId);
                                const school = schools.find((s: any) => s.id === athlete?.schoolId);
                                return (
                                  <tr key={`${lane.athleteId}-${lane.lane}`} className="hover:bg-gray-100 dark:hover:bg-gray-700 text-sm">
                                    <td className="px-2 py-1.5 whitespace-nowrap">
                                      {typeof position === 'number' ? (
                                        <div className="flex items-center space-x-1">
                                          <span>{position}</span>
                                          {isQualified && (
                                            <span className="inline-flex items-center px-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                                              Q
                                            </span>
                                          )}
                                        </div>
                                      ) : position ? (
                                        <span className={`px-1 py-0.5 text-xs rounded-full font-medium ${getStatusStyle(position as string)}`}>
                                          {position}
                                        </span>
                                      ) : (
                                        '-'
                                      )}
                                    </td>
                                    <td className="px-2 py-1.5 whitespace-nowrap">{lane.lane}</td>
                                    <td className="px-2 py-1.5 font-medium dark:text-white truncate max-w-[120px]">{athlete?.name || 'Unknown Athlete'}</td>
                                    <td className="px-2 py-1.5 text-gray-600 dark:text-gray-300 truncate max-w-[80px]">{school?.name || '-'}</td>
                                    <td className="px-2 py-1.5 whitespace-nowrap">
                                      <BibNumberDisplay bibNumber={athlete?.bibNumber} className="text-xs" />
                                    </td>
                                    {showTimes && (
                                      <td className="px-2 py-1.5 whitespace-nowrap">
                                        {time ? (
                                          <div className="flex items-center text-gray-600 dark:text-gray-300 text-xs">
                                            <Clock className="w-3 h-3 mr-1 text-gray-400" />
                                            <span>{time}</span>
                                          </div>
                                        ) : (
                                          '-'
                                        )}
                                      </td>
                                    )}
                                  </tr>
                                );
                              }
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
                  {isStraightFinal || isDistanceEvent || isFieldEvent ? (
                    <div className="text-center py-4 text-gray-700 dark:text-gray-300">
                      <p className="mb-2 font-medium">
                        {isStraightFinal ? "This is a straight final event." : 
                         isDistanceEvent ? "This is a distance event." : 
                         "This is a field event."}
                      </p>
                      <p>Please check the Finals tab to see all entries.</p>
                    </div>
                  ) : (
                    entriesWithoutHeats.length > 0 ? (
                      <div>
                        <h3 className="text-base font-medium text-gray-800 dark:text-gray-200 mb-3">
                          Event Entries
                        </h3>
                        <p className="mb-3 text-xs text-gray-600 dark:text-gray-400">
                          Heats have not been generated yet. These athletes are entered in this event.
                        </p>
                        <table className="w-full">
                          <thead>
                            <tr className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                              {!isRelay && (
                                <th className="px-2 py-1 text-left">Athlete</th>
                              )}
                              {!isRelay && (
                                <th className="px-2 py-1 text-left">Team</th>
                              )}
                              {isRelay && (
                                <th className="px-2 py-1 text-left">Team</th>
                              )}
                              {!isRelay && (
                                <th className="px-2 py-1 text-left">Bib #</th>
                              )}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {entriesWithoutHeats.map((entry: any, index) => (
                              <tr key={`entry-${entry.athleteId}-${index}`} className="hover:bg-gray-100 dark:hover:bg-gray-700 text-sm">
                                {!isRelay && (
                                  <td className="px-2 py-1.5 font-medium dark:text-white truncate max-w-[120px]">
                                    {entry.name}
                                  </td>
                                )}
                                {!isRelay && (
                                  <td className="px-2 py-1.5 text-gray-600 dark:text-gray-300 truncate max-w-[80px]">
                                    {entry.school || '-'}
                                  </td>
                                )}
                                {isRelay && (
                                  <td className="px-2 py-1.5 font-medium dark:text-white">
                                    {entry.name}
                                  </td>
                                )}
                                {!isRelay && entry.bibNumber && (
                                  <td className="px-2 py-1.5">
                                    <BibNumberDisplay bibNumber={entry.bibNumber} className="text-xs" />
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        No entries available for this event yet
                      </div>
                    )
                  )}
                </div>
              )}
            </>
          )}
          
          {activeView === 'finals' && (
            <>
              {shouldShowFinals ? (
                sortedFinalists.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-xs text-gray-500 dark:text-gray-400 font-medium bg-gray-50 dark:bg-gray-750 border-b dark:border-gray-700">
                          <th className="px-2 py-1.5 text-left whitespace-nowrap">Pos.</th>
                          <th className="px-2 py-1.5 text-left whitespace-nowrap">Lane</th>
                          <th className="px-2 py-1.5 text-left whitespace-nowrap">{isRelay ? 'Team' : 'Athlete'}</th>
                          {!isRelay && (
                            <th className="px-2 py-1.5 text-left whitespace-nowrap">Team</th>
                          )}
                          {!isRelay && (
                            <th className="px-2 py-1.5 text-left whitespace-nowrap">Bib #</th>
                          )}
                          {showTimes && (
                            <th className="px-2 py-1.5 text-left whitespace-nowrap">Time</th>
                          )}
                          {sortedFinalists.some(f => f.heatNumber) && (
                            <th className="px-2 py-1.5 text-left whitespace-nowrap">Heat</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {sortedFinalists.map((finalist) => (
                          <tr key={`${finalist.athleteId}-${finalist.lane}`} className="hover:bg-gray-50 dark:hover:bg-gray-750 text-sm">
                            <td className="px-2 py-1.5 whitespace-nowrap">
                              {typeof finalist.position === 'number' ? (
                                <span className={`inline-flex items-center ${getMedalColor(finalist.position)}`}>
                                  {finalist.position}
                                  {finalist.position <= 3 && (
                                    <Medal className="w-3.5 h-3.5 ml-0.5" />
                                  )}
                                </span>
                              ) : finalist.position ? (
                                <span className={`px-1 py-0.5 text-xs rounded-full font-medium ${getStatusStyle(finalist.position as string)}`}>
                                  {finalist.position}
                                </span>
                              ) : (
                                '-'
                              )}
                            </td>
                            <td className="px-2 py-1.5 whitespace-nowrap">{finalist.lane}</td>
                            <td className="px-2 py-1.5 font-medium dark:text-white truncate max-w-[120px]">
                              {finalist.name}
                            </td>
                            {!isRelay && (
                              <td className="px-2 py-1.5 text-gray-600 dark:text-gray-300 truncate max-w-[80px]">
                                {finalist.school || '-'}
                              </td>
                            )}
                            {!isRelay && (
                              <td className="px-2 py-1.5 whitespace-nowrap">
                                {finalist.bibNumber !== undefined && (
                                  <BibNumberDisplay bibNumber={finalist.bibNumber} className="text-xs" />
                                )}
                              </td>
                            )}
                            {showTimes && (
                              <td className="px-2 py-1.5 whitespace-nowrap">
                                {finalist.time ? (
                                  <div className="flex items-center text-gray-600 dark:text-gray-300 text-xs">
                                    <Clock className="w-3 h-3 mr-0.5 text-gray-400" />
                                    <span>{finalist.time}</span>
                                  </div>
                                ) : (
                                  '-'
                                )}
                              </td>
                            )}
                            {finalist.heatNumber && (
                              <td className="px-2 py-1.5 text-gray-500 dark:text-gray-400 text-xs whitespace-nowrap">
                                Heat {finalist.heatNumber}
                                {finalist.heatPosition && (
                                  <span className="ml-1">
                                    (Pos. {finalist.heatPosition})
                                  </span>
                                )}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
                    {(isDistanceEvent || isFieldEvent || isStraightFinal) && entriesWithoutHeats.length > 0 ? (
                      <div>
                        <h3 className="text-base font-medium text-gray-800 dark:text-gray-200 mb-3">
                          {isDistanceEvent ? "Distance Event" : isFieldEvent ? "Field Event" : "Straight Final"}
                        </h3>
                        <p className="mb-3 text-xs text-gray-600 dark:text-gray-400">
                          All competitors will compete in a single final. Results will be posted when available.
                        </p>
                        <div className="overflow-x-auto">
                          <table className="w-full">
                            <thead>
                              <tr className="text-xs text-gray-500 dark:text-gray-400 font-medium border-b dark:border-gray-700">
                                <th className="px-2 py-1.5 text-left whitespace-nowrap">Pos.</th>
                                <th className="px-2 py-1.5 text-left whitespace-nowrap">Lane</th>
                                <th className="px-2 py-1.5 text-left whitespace-nowrap">{isRelay ? 'Team' : 'Athlete'}</th>
                                {!isRelay && (
                                  <th className="px-2 py-1.5 text-left whitespace-nowrap">Team</th>
                                )}
                                {!isRelay && (
                                  <th className="px-2 py-1.5 text-left whitespace-nowrap">Bib #</th>
                                )}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                              {entriesWithoutHeats.map((entry: any, index) => (
                                <tr key={`entry-${entry.athleteId}-${index}`} className="hover:bg-gray-100 dark:hover:bg-gray-700 text-sm">
                                  <td className="px-2 py-1.5 whitespace-nowrap">-</td>
                                  <td className="px-2 py-1.5 whitespace-nowrap">{index + 1}</td>
                                  <td className="px-2 py-1.5 font-medium dark:text-white truncate max-w-[120px]">
                                    {entry.name}
                                  </td>
                                  {!isRelay && (
                                    <td className="px-2 py-1.5 text-gray-600 dark:text-gray-300 truncate max-w-[80px]">
                                      {entry.school || '-'}
                                    </td>
                                  )}
                                  {!isRelay && entry.bibNumber !== undefined && (
                                    <td className="px-2 py-1.5 whitespace-nowrap">
                                      <BibNumberDisplay bibNumber={entry.bibNumber} className="text-xs" />
                                    </td>
                                  )}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                        No results available yet
                      </div>
                    )}
                  </div>
                )
              ) : (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
                  {regularHeats.length > 0 ? (
                    <div className="text-center py-6 text-gray-700 dark:text-gray-300">
                      <p className="font-medium mb-2">Heat results not yet available</p>
                      <p>Finals list will appear after heat results are entered.</p>
                      <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                        Please check back later for updated results.
                      </p>
                    </div>
                  ) : (
                    <div className="text-center py-6 text-gray-500 dark:text-gray-400">
                      <p>No finals data available for this event yet.</p>
                      {!isDistanceEvent && !isFieldEvent && !isStraightFinal && (
                        <p className="mt-2 text-xs">Heats must be completed before finals can be displayed.</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}