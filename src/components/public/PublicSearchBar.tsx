import React, { useState, useMemo } from 'react';
import { Search, X, Filter, Medal, Clock, Users } from 'lucide-react';

interface SearchResult {
  type: 'athlete' | 'team' | 'event';
  id: string;
  name: string;
  details: string;
  results?: Array<{
    eventName: string;
    position?: number;
    time?: string;
    eventId: string;
    heatPosition?: number;
    heatTime?: string;
    heatNumber?: number;
  }>;
}

interface PublicSearchBarProps {
  athletes: any[];
  schools: any[];
  trackEvents: any[];
  heats: any[];
  finalPositions: Record<string, any>;
  finalTimes: Record<string, string>;
  heatTimes: Record<string, string>;
  onEventSelect: (eventId: string) => void;
  onSearchStateChange?: (hasActiveSearch: boolean) => void;
}

export function PublicSearchBar({
  athletes,
  schools,
  trackEvents,
  heats,
  finalPositions,
  finalTimes,
  heatTimes,
  onEventSelect,
  onSearchStateChange
}: PublicSearchBarProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'athlete' | 'team' | 'event'>('all');
  const [isExpanded, setIsExpanded] = useState(false);

  const searchResults = useMemo(() => {
    if (!searchTerm.trim()) return [];

    const term = searchTerm.toLowerCase();
    const results: SearchResult[] = [];

    // Search athletes
    if (selectedFilter === 'all' || selectedFilter === 'athlete') {
      athletes.forEach((athlete: any) => {
        if (athlete.name.toLowerCase().includes(term)) {
          const school = schools.find((s: any) => s.id === athlete.schoolId);

          // Find all results for this athlete
          const athleteResults: Array<{
            eventName: string;
            position?: number;
            time?: string;
            eventId: string;
            heatPosition?: number;
            heatTime?: string;
            heatNumber?: number;
          }> = [];

          trackEvents.forEach((event: any) => {
            const position = finalPositions[`${event.id}-${athlete.id}`];
            const finalTime = finalTimes[`${event.id}-${athlete.id}`];

            // Get heat results for this athlete in this event
            const athleteHeats = heats.filter((h: any) => h.eventId === event.id);
            let heatPosition: number | undefined;
            let heatTime: string | undefined;
            let heatNumber: number | undefined;

            athleteHeats.forEach((heat: any) => {
              const lane = heat.lanes.find((l: any) => l.athleteId === athlete.id);
              if (lane) {
                const time = heatTimes[`${heat.id}-${athlete.id}`];
                if (time || lane.position !== undefined) {
                  heatTime = time;
                  heatPosition = lane.position;
                  heatNumber = heat.heatNumber;
                }
              }
            });

            if (position !== undefined || finalTime || heatTime || heatPosition !== undefined) {
              athleteResults.push({
                eventName: `${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} ${event.name}`,
                position: position,
                time: finalTime,
                eventId: event.id,
                heatPosition: heatPosition,
                heatTime: heatTime,
                heatNumber: heatNumber
              });
            }
          });

          results.push({
            type: 'athlete',
            id: athlete.id,
            name: athlete.name,
            details: `${school?.name || 'Unknown School'} • ${athlete.gender === 'M' ? 'Boys' : 'Girls'} ${athlete.ageCategory}`,
            results: athleteResults
          });
        }
      });
    }

    // Search teams/schools
    if (selectedFilter === 'all' || selectedFilter === 'team') {
      schools.forEach((school: any) => {
        if (school.name.toLowerCase().includes(term)) {
          // Find all results for this team
          const teamResults: Array<{
            eventName: string;
            position?: number;
            time?: string;
            eventId: string;
            heatPosition?: number;
            heatTime?: string;
            heatNumber?: number;
          }> = [];

          // Check relay events
          trackEvents.filter((e: any) => e.type === 'relay').forEach((event: any) => {
            const position = finalPositions[`${event.id}-${school.id}`];
            const finalTime = finalTimes[`${event.id}-${school.id}`];

            // Get heat results for this team in this relay event
            const eventHeats = heats.filter((h: any) => h.eventId === event.id);
            let heatPosition: number | undefined;
            let heatTime: string | undefined;
            let heatNumber: number | undefined;

            eventHeats.forEach((heat: any) => {
              const lane = heat.lanes.find((l: any) => l.athleteId === school.id);
              if (lane) {
                const time = heatTimes[`${heat.id}-${school.id}`];
                if (time || lane.position !== undefined) {
                  heatTime = time;
                  heatPosition = lane.position;
                  heatNumber = heat.heatNumber;
                }
              }
            });

            if (position !== undefined || finalTime || heatTime || heatPosition !== undefined) {
              teamResults.push({
                eventName: `${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} ${event.name}`,
                position: position,
                time: finalTime,
                eventId: event.id,
                heatPosition: heatPosition,
                heatTime: heatTime,
                heatNumber: heatNumber
              });
            }
          });

          // Also add individual event results from team athletes
          const teamAthletes = athletes.filter((a: any) => a.schoolId === school.id);
          trackEvents.filter((e: any) => e.type !== 'relay').forEach((event: any) => {
            const athletesInEvent = teamAthletes.filter((athlete: any) => {
              const position = finalPositions[`${event.id}-${athlete.id}`];
              const heatPosition = heats
                .filter((h: any) => h.eventId === event.id)
                .some((heat: any) => {
                  const lane = heat.lanes.find((l: any) => l.athleteId === athlete.id);
                  return lane && (lane.position !== undefined || heatTimes[`${heat.id}-${athlete.id}`]);
                });
              return position !== undefined || heatPosition;
            });

            if (athletesInEvent.length > 0) {
              athletesInEvent.forEach((athlete: any) => {
                const position = finalPositions[`${event.id}-${athlete.id}`];
                const finalTime = finalTimes[`${event.id}-${athlete.id}`];

                // Get heat results
                const athleteHeats = heats.filter((h: any) => h.eventId === event.id);
                let heatPosition: number | undefined;
                let heatTime: string | undefined;
                let heatNumber: number | undefined;

                athleteHeats.forEach((heat: any) => {
                  const lane = heat.lanes.find((l: any) => l.athleteId === athlete.id);
                  if (lane) {
                    const time = heatTimes[`${heat.id}-${athlete.id}`];
                    if (time || lane.position !== undefined) {
                      heatTime = time;
                      heatPosition = lane.position;
                      heatNumber = heat.heatNumber;
                    }
                  }
                });

                teamResults.push({
                  eventName: `${athlete.name} - ${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} ${event.name}`,
                  position: position,
                  time: finalTime,
                  eventId: event.id,
                  heatPosition: heatPosition,
                  heatTime: heatTime,
                  heatNumber: heatNumber
                });
              });
            }
          });

          results.push({
            type: 'team',
            id: school.id,
            name: school.name,
            details: `${teamAthletes.length} athlete${teamAthletes.length !== 1 ? 's' : ''}`,
            results: teamResults
          });
        }
      });
    }

    // Search events
    if (selectedFilter === 'all' || selectedFilter === 'event') {
      trackEvents.forEach((event: any) => {
        const eventFullName = `${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} ${event.name}`;
        if (eventFullName.toLowerCase().includes(term) || event.name.toLowerCase().includes(term)) {
          // Count results for this event
          const resultsCount = Object.keys(finalPositions).filter(key =>
            key.startsWith(`${event.id}-`)
          ).length;

          // Count entries
          const entriesCount = event.type === 'relay'
            ? heats.filter((h: any) => h.eventId === event.id).flatMap((h: any) => h.lanes).length
            : athletes.filter((a: any) =>
                a.events.includes(event.name) &&
                a.gender === event.gender &&
                a.ageCategory === event.ageGroup
              ).length;

          results.push({
            type: 'event',
            id: event.id,
            name: eventFullName,
            details: resultsCount > 0
              ? `${resultsCount} result${resultsCount !== 1 ? 's' : ''} • ${event.type === 'relay' ? 'Relay' : 'Individual'}`
              : `${entriesCount} ${entriesCount === 1 ? 'entry' : 'entries'} • ${event.type === 'relay' ? 'Relay' : 'Individual'}`,
            results: []
          });
        }
      });
    }

    return results;
  }, [searchTerm, selectedFilter, athletes, schools, trackEvents, heats, finalPositions, finalTimes, heatTimes]);

  const getMedalColor = (position: number) => {
    switch (position) {
      case 1: return 'text-yellow-500';
      case 2: return 'text-gray-400';
      case 3: return 'text-orange-500';
      default: return 'text-blue-600 dark:text-blue-400';
    }
  };

  const getMedalText = (position: number) => {
    switch (position) {
      case 1: return '1st';
      case 2: return '2nd';
      case 3: return '3rd';
      default: return `${position}th`;
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-6 max-w-2xl mx-auto">
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search input */}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              const value = e.target.value;
              setSearchTerm(value);
              const hasSearch = value.trim().length > 0;
              setIsExpanded(hasSearch);
              onSearchStateChange?.(hasSearch);
            }}
            placeholder="Search athletes, teams, or events..."
            className="w-full pl-10 pr-10 py-1 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          />
          {searchTerm && (
            <button
              onClick={() => {
                setSearchTerm('');
                setIsExpanded(false);
                onSearchStateChange?.(false);
              }}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Filter buttons */}
        <div className="flex gap-2">
          <button
            onClick={() => setSelectedFilter('all')}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedFilter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setSelectedFilter('athlete')}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedFilter === 'athlete'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            Athlete
          </button>
          <button
            onClick={() => setSelectedFilter('team')}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedFilter === 'team'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            Team
          </button>
          <button
            onClick={() => setSelectedFilter('event')}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedFilter === 'event'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            Event
          </button>
        </div>
      </div>

      {/* Search results */}
      {isExpanded && searchResults.length > 0 && (
        <div className="mt-4 max-h-96 overflow-y-auto">
          <div className="space-y-3">
            {searchResults.map((result) => (
              <div
                key={`${result.type}-${result.id}`}
                className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {result.type === 'athlete' && <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
                      {result.type === 'team' && <Users className="w-4 h-4 text-green-600 dark:text-green-400" />}
                      {result.type === 'event' && <Medal className="w-4 h-4 text-orange-600 dark:text-orange-400" />}
                      <h3 className="font-semibold text-gray-900 dark:text-white">{result.name}</h3>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{result.details}</p>
                  </div>
                  {result.type === 'event' && (
                    <button
                      onClick={() => {
                        onEventSelect(result.id);
                        setIsExpanded(false);
                        setSearchTerm('');
                        onSearchStateChange?.(false);
                      }}
                      className="ml-2 px-3 py-1 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                    >
                      View
                    </button>
                  )}
                </div>

                {/* Show results for athletes and teams */}
                {result.results && result.results.length > 0 && (
                  <div className="mt-2 space-y-2 pl-6">
                    {result.results.map((eventResult, index) => (
                      <div
                        key={index}
                        className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded px-2 py-1"
                        onClick={() => {
                          onEventSelect(eventResult.eventId);
                          setIsExpanded(false);
                          setSearchTerm('');
                          onSearchStateChange?.(false);
                        }}
                      >
                        <div className="font-medium text-gray-700 dark:text-gray-300 text-sm mb-1">
                          {eventResult.eventName}
                        </div>

                        {/* Heat Results */}
                        {(eventResult.heatPosition !== undefined || eventResult.heatTime) && (
                          <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 ml-2">
                            <span className="font-medium text-blue-600 dark:text-blue-400">
                              Heat {eventResult.heatNumber || '?'}:
                            </span>
                            {eventResult.heatPosition !== undefined && (
                              <span className="flex items-center">
                                <Medal className="w-3 h-3 mr-1" />
                                {getMedalText(eventResult.heatPosition)}
                              </span>
                            )}
                            {eventResult.heatTime && (
                              <span className="flex items-center">
                                <Clock className="w-3 h-3 mr-1" />
                                {eventResult.heatTime}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Final Results */}
                        {(eventResult.position !== undefined || eventResult.time) && (
                          <div className="flex items-center gap-2 text-xs ml-2">
                            <span className="font-medium text-yellow-600 dark:text-yellow-400">
                              Final:
                            </span>
                            {eventResult.position !== undefined && (
                              <span className={`flex items-center font-medium ${getMedalColor(eventResult.position)}`}>
                                <Medal className="w-3 h-3 mr-1" />
                                {getMedalText(eventResult.position)}
                              </span>
                            )}
                            {eventResult.time && (
                              <span className="text-gray-600 dark:text-gray-400 flex items-center">
                                <Clock className="w-3 h-3 mr-1" />
                                {eventResult.time}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Show message if no results yet */}
                {result.type !== 'event' && result.results && result.results.length === 0 && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 italic mt-2 pl-6">
                    No results recorded yet
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No results message */}
      {isExpanded && searchTerm.trim() && searchResults.length === 0 && (
        <div className="mt-4 text-center py-6 text-gray-500 dark:text-gray-400">
          <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p>No results found for "{searchTerm}"</p>
        </div>
      )}
    </div>
  );
}
