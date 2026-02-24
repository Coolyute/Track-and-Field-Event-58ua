import React, { useState, useEffect } from "react";
import { useData } from "../context/DataContext";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { FinalsHeader } from "../components/finals/FinalsHeader";
import { FinalsTable } from "../components/finals/FinalsTable";
import { EmptyFinalsState } from "../components/finals/EmptyFinalsState";
import { EventList } from "../components/finals/EventList";
import { formatFinalists } from "../utils/finalsUtils";
import { replaceAthleteInEvent } from "../utils/athleteUtils";
import { isDistanceEvent, isFieldEvent } from "../utils/eventValidation";
import { ensureBibNumberConsistency } from "../utils/athleteUtils";
import { Clock } from "lucide-react";
import { Heat, TrackEvent, Athlete, AgeCategory } from "../types";

interface EditingPosition {
  athleteId: string;
  position?: number;
}

export function FinalsView() {
  const { athletes, setAthletes, schools, trackEvents } = useData();
  const [heats, setHeats] = useLocalStorage<Heat[]>('heats', []);
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const [editingPosition, setEditingPosition] = useState<EditingPosition | null>(null);
  const [finalPositions, setFinalPositions] = useLocalStorage<Record<string, any>>('finalPositions', {});
  const [finalTimes, setFinalTimes] = useLocalStorage<Record<string, string>>('finalTimes', {});
  const [finalists, setFinalists] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'individual' | 'relay'>('individual');
  const [eventsWithFinalists, setEventsWithFinalists] = useState<Set<string>>(new Set());
  const [straightFinals, setStraightFinals] = useLocalStorage<Record<string, boolean>>('straightFinals', {});
  const [measurements, setMeasurements] = useLocalStorage<Record<string, string>>('measurements', {});
  const [positionBuffer, setPositionBuffer] = useState('');
  const [timeMode, setTimeMode] = useState(false);

  // Update events with finalists
  useEffect(() => {
    const eventsWithFinalistsSet = new Set<string>();
    
    trackEvents.forEach(event => {
      const eventHeats = heats.filter((heat: any) => heat.eventId === event.id);
      const allLanes = eventHeats.flatMap((heat: any) => heat.lanes);
      const hasFinalists = allLanes.some((lane: any) => 
        lane.position !== undefined || (eventHeats[0]?.isFinals && lane.lane)
      );
      
      if (hasFinalists) {
        eventsWithFinalistsSet.add(event.id);
      }
    });

    setEventsWithFinalists(eventsWithFinalistsSet);
  }, [heats, trackEvents, athletes]);

  // Update finalists when event is selected or athletes change
  useEffect(() => {
    if (!selectedEvent) {
      setFinalists([]);
      return;
    }

    const formattedFinalists = formatFinalists(
      selectedEvent,
      heats,
      trackEvents,
      athletes,
      schools,
      finalPositions
    ).map(finalist => ({
      ...finalist,
      measurement: measurements[`${selectedEvent}-${finalist.athleteId}`],
      time: finalTimes[`${selectedEvent}-${finalist.athleteId}`]
    }));

    setFinalists(formattedFinalists);
  }, [selectedEvent, heats, trackEvents, athletes, schools, finalPositions, measurements, finalTimes]);

  // Update positions based on times when in time mode
  useEffect(() => {
    if (timeMode && selectedEvent) {
      updatePositionsFromTimes();
    }
  }, [timeMode, finalTimes]);

  // Helper function to convert time string (mm:ss.ms) to seconds for comparison
  const convertTimeToSeconds = (timeStr: string): number => {
    if (!timeStr) return Infinity;
    
    let minutes = 0;
    let seconds = 0;
    let milliseconds = 0;
    
    // Handle different formats
    if (timeStr.includes(':')) {
      // Format: mm:ss.ms
      const parts = timeStr.split(':');
      minutes = parseFloat(parts[0]) || 0;
      const secondParts = parts[1].split('.');
      seconds = parseFloat(secondParts[0]) || 0;
      milliseconds = parseFloat(secondParts[1] || '0') || 0;
    } else if (timeStr.includes('.')) {
      // Format: ss.ms
      const parts = timeStr.split('.');
      seconds = parseFloat(parts[0]) || 0;
      milliseconds = parseFloat(parts[1] || '0') || 0;
    } else {
      // Format: plain seconds
      seconds = parseFloat(timeStr) || 0;
    }
    
    return (minutes * 60) + seconds + (milliseconds / 1000);
  };

  // Function to update positions based on times
  const updatePositionsFromTimes = () => {
    if (!selectedEvent) return;
    
    // Get all finalists with times
    const finalistsWithTimes = finalists
      .map(finalist => ({
        ...finalist,
        time: finalTimes[`${selectedEvent}-${finalist.athleteId}`] || ''
      }))
      .filter(finalist => {
        // Skip finalists with special status codes
        if (typeof finalist.finalPosition === 'string' && 
            ['DNS', 'DNF', 'DQ'].includes(finalist.finalPosition)) {
          return false;
        }
        // Only include finalists with valid times
        return finalist.time && finalist.time !== '';
      });
    
    // Convert time strings to comparable values (seconds)
    const finalistsWithTimeValues = finalistsWithTimes.map(finalist => {
      const timeValue = convertTimeToSeconds(finalist.time);
      return {
        ...finalist,
        timeValue
      };
    });

    // Sort by time (ascending)
    finalistsWithTimeValues.sort((a, b) => a.timeValue - b.timeValue);

    // Update positions based on sorted times
    const newPositions = {...finalPositions};
    
    // First, clear existing numeric positions for this event (keep status codes)
    Object.keys(newPositions).forEach(key => {
      if (key.startsWith(`${selectedEvent}-`)) {
        const value = newPositions[key];
        if (typeof value === 'number') {
          delete newPositions[key];
        }
      }
    });
    
    // Set new positions based on times
    finalistsWithTimeValues.forEach((finalist, index) => {
      const position = index + 1;
      newPositions[`${selectedEvent}-${finalist.athleteId}`] = position;
    });
    
    setFinalPositions(newPositions);
  };

  const recalculatePositions = (eventId: string, newMeasurements: Record<string, string>) => {
    // Get all finalists with valid measurements
    const validFinalists = finalists
      .map(finalist => ({
        ...finalist,
        measurement: newMeasurements[`${eventId}-${finalist.athleteId}`]
      }))
      .filter(finalist => finalist.measurement && finalist.measurement !== '')
      .sort((a, b) => parseFloat(b.measurement!) - parseFloat(a.measurement!));

    // Create new positions object
    const newPositions: Record<string, number> = {};
    validFinalists.forEach((finalist, index) => {
      newPositions[`${eventId}-${finalist.athleteId}`] = index + 1;
    });

    return newPositions;
  };

  const handlePositionChange = (athleteId: string, position?: number | 'DNS' | 'DNF' | 'DQ', measurement?: string) => {
    if (!selectedEvent) return;
    
    // In time mode, only allow DNS/DNF/DQ status changes
    if (timeMode) {
      if (position === undefined || typeof position === 'string') {
        const key = `${selectedEvent}-${athleteId}`;
        
        // Update position with status code
        setFinalPositions(prev => {
          const newPositions = { ...prev };
          if (position === undefined) {
            delete newPositions[key];
          } else {
            newPositions[key] = position;
          }
          return newPositions;
        });
        
        // If status is DNS, also clear the time
        if (position === 'DNS') {
          setFinalTimes(prev => {
            const newTimes = { ...prev };
            delete newTimes[key];
            return newTimes;
          });
        }
      }
      
      setEditingPosition(null);
      setPositionBuffer('');
      return;
    }

    const event = trackEvents.find(e => e.id === selectedEvent);
    if (!event) return;

    const key = `${selectedEvent}-${athleteId}`;

    // For field events
    if (isFieldEvent(event.type)) {
      if (measurement !== undefined) {
        // Update measurements
        setMeasurements(prev => {
          const newMeasurements = { ...prev };
          if (measurement === '') {
            delete newMeasurements[key];
          } else {
            newMeasurements[key] = measurement;
          }
          
          // Recalculate positions based on new measurements
          const newPositions = recalculatePositions(selectedEvent, newMeasurements);
          setFinalPositions(newPositions);
          
          return newMeasurements;
        });
      } else if (position === undefined) {
        // If clearing position, also clear measurement
        setMeasurements(prev => {
          const newMeasurements = { ...prev };
          delete newMeasurements[key];
          
          // Recalculate positions without this athlete
          const newPositions = recalculatePositions(selectedEvent, newMeasurements);
          setFinalPositions(newPositions);
          
          return newMeasurements;
        });
      }
    } else {
      // For non-field events, handle positions directly
      setFinalPositions(prev => {
        const newPositions = { ...prev };
        if (position === undefined) {
          delete newPositions[key];
        } else {
          newPositions[key] = position;
        }
        return newPositions;
      });
    }
    
    setEditingPosition(null);
    setPositionBuffer('');
  };

  const handleTimeChange = (athleteId: string, time: string) => {
    if (!selectedEvent) return;
    
    const key = `${selectedEvent}-${athleteId}`;
    
    // Update the time in state
    setFinalTimes(prev => {
      // If time is empty, remove the entry
      if (!time.trim()) {
        const newTimes = { ...prev };
        delete newTimes[key];
        return newTimes;
      }
      
      // Otherwise, update or add the time
      return {
        ...prev,
        [key]: time
      };
    });
    
    // When in time mode, position updates are handled by the effect
  };

  // Handle athlete substitution
  const handleAthleteChange = (oldAthleteId: string, newAthleteId: string) => {
    if (!selectedEvent) return;

    const event = trackEvents.find(e => e.id === selectedEvent);
    if (!event) return;

    // Update athletes' events
    const updatedAthletes = replaceAthleteInEvent(athletes, oldAthleteId, newAthleteId, event);
    setAthletes(updatedAthletes);

    // For distance events, ensure the new athlete is in the Open category
    if (isDistanceEvent(event.name)) {
      const newAthlete = updatedAthletes.find(a => a.id === newAthleteId);
      if (newAthlete && newAthlete.ageCategory !== 'Open') {
        // Look for an existing Open category version of this athlete
        const openAthlete = updatedAthletes.find(a => 
          a.name === newAthlete.name && 
          a.schoolId === newAthlete.schoolId && 
          a.ageCategory === 'Open'
        );

        if (openAthlete) {
          // Update the Open athlete's events
          const updated = updatedAthletes.map((a) => {
            if (a.id === openAthlete.id) {
              return {
                ...a,
                events: [...a.events.filter((e) => e !== event.name), event.name],
                bibNumber: a.bibNumber || newAthlete.bibNumber
              };
            }
            if (a.id === newAthleteId) {
              return {
                ...a,
                events: a.events.filter((e) => e !== event.name)
              };
            }
            return a;
          });
          setAthletes(ensureBibNumberConsistency(updated));

          // Update the heats with the Open athlete ID
          const updatedHeats = heats.map((heat) => {
            if (heat.eventId === selectedEvent) {
              return {
                ...heat,
                lanes: heat.lanes.map((lane) => 
                  lane.athleteId === newAthleteId 
                    ? { ...lane, athleteId: openAthlete.id }
                    : lane
                )
              };
            }
            return heat;
          });
          setHeats(updatedHeats);

          // Update final positions
          const oldKey = `${selectedEvent}-${newAthleteId}`;
          const newKey = `${selectedEvent}-${openAthlete.id}`;
          const position = finalPositions[oldKey];

          setFinalPositions(prev => {
            const newPositions = { ...prev };
            delete newPositions[oldKey];
            if (position !== undefined) {
              newPositions[newKey] = position;
            }
            return newPositions;
          });

          // Update measurements
          const measurement = measurements[oldKey];
          if (measurement) {
            setMeasurements(prev => {
              const newMeasurements = { ...prev };
              delete newMeasurements[oldKey];
              newMeasurements[newKey] = measurement;
              return newMeasurements;
            });
          }

          // Update times
          const time = finalTimes[oldKey];
          if (time) {
            setFinalTimes(prev => {
              const newTimes = { ...prev };
              delete newTimes[oldKey];
              newTimes[newKey] = time;
              return newTimes;
            });
          }

          // Use the Open athlete ID for the rest of the function
          newAthleteId = openAthlete.id;
        } else {
          // Create a new Open athlete
          const openAthlete: Athlete = {
            ...newAthlete,
            id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}-open`,
            ageCategory: 'Open',
            events: [event.name]
          };

          // Add the Open athlete to the athletes list
          const updatedAthletesWithOpen = [
            ...updatedAthletes.map(a => {
              if (a.id === newAthleteId) {
                return {
                  ...a,
                  events: a.events.filter(e => e !== event.name)
                };
              }
              return a;
            }),
            openAthlete
          ];
          setAthletes(ensureBibNumberConsistency(updatedAthletesWithOpen));

          // Update the heats with the Open athlete ID
          const updatedHeats = heats.map(heat => {
            if (heat.eventId === selectedEvent) {
              return {
                ...heat,
                lanes: heat.lanes.map(lane => 
                  lane.athleteId === newAthleteId 
                    ? { ...lane, athleteId: openAthlete.id }
                    : lane
                )
              };
            }
            return heat;
          });
          setHeats(updatedHeats);

          // Update final positions
          const oldKey = `${selectedEvent}-${newAthleteId}`;
          const newKey = `${selectedEvent}-${openAthlete.id}`;
          const position = finalPositions[oldKey];

          setFinalPositions(prev => {
            const newPositions = { ...prev };
            delete newPositions[oldKey];
            if (position !== undefined) {
              newPositions[newKey] = position;
            }
            return newPositions;
          });

          // Update measurements
          const measurement = measurements[oldKey];
          if (measurement) {
            setMeasurements(prev => {
              const newMeasurements = { ...prev };
              delete newMeasurements[oldKey];
              newMeasurements[newKey] = measurement;
              return newMeasurements;
            });
          }

          // Update times
          const time = finalTimes[oldKey];
          if (time) {
            setFinalTimes(prev => {
              const newTimes = { ...prev };
              delete newTimes[oldKey];
              newTimes[newKey] = time;
              return newTimes;
            });
          }

          // Use the Open athlete ID for the rest of the function
          newAthleteId = openAthlete.id;
        }
      }
    }

    // Update heats with the new athlete
    const updatedHeats = heats.map(heat => {
      if (heat.eventId === selectedEvent) {
        return {
          ...heat,
          lanes: heat.lanes.map(lane => 
            lane.athleteId === oldAthleteId 
              ? { ...lane, athleteId: newAthleteId }
              : lane
          )
        };
      }
      return heat;
    });
    setHeats(updatedHeats);

    // Update final positions
    const oldKey = `${selectedEvent}-${oldAthleteId}`;
    const newKey = `${selectedEvent}-${newAthleteId}`;
    const position = finalPositions[oldKey];

    setFinalPositions(prev => {
      const newPositions = { ...prev };
      delete newPositions[oldKey];
      if (position !== undefined) {
        newPositions[newKey] = position;
      }
      return newPositions;
    });

    // Update measurements if any
    const measurement = measurements[oldKey];
    if (measurement) {
      setMeasurements(prev => {
        const newMeasurements = { ...prev };
        delete newMeasurements[oldKey];
        newMeasurements[newKey] = measurement;
        return newMeasurements;
      });
    }

    // Update times if any
    const time = finalTimes[oldKey];
    if (time) {
      setFinalTimes(prev => {
        const newTimes = { ...prev };
        delete newTimes[oldKey];
        newTimes[newKey] = time;
        return newTimes;
      });
    }

    // Immediately update finalists list
    const updatedFinalists = formatFinalists(
      selectedEvent,
      updatedHeats,
      trackEvents,
      updatedAthletes,
      schools,
      finalPositions
    ).map(finalist => ({
      ...finalist,
      measurement: measurements[`${selectedEvent}-${finalist.athleteId}`],
      time: finalTimes[`${selectedEvent}-${finalist.athleteId}`]
    }));
    setFinalists(updatedFinalists);
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTableRowElement>, athleteId: string, currentIndex: number) => {
    if (!selectedEvent) return;

    const event = trackEvents.find(e => e.id === selectedEvent);
    if (!event) return;

    // For field events or time mode, don't handle position key inputs
    if (isFieldEvent(event.type) || timeMode) {
      return;
    }

    const maxPosition = (isDistanceEvent(event.name) || isFieldEvent(event.type)) ? 12 : 8;

    // Handle number keys for positions
    if (e.key >= '0' && e.key <= '9') {
      e.preventDefault();

      const newBuffer = positionBuffer + e.key;
      const numValue = parseInt(newBuffer, 10);

      // Special handling for first place in distance events
      if (isDistanceEvent(event.name) && newBuffer === '01') {
        handlePositionChange(athleteId, 1);
        setPositionBuffer('');
        return;
      }

      if (numValue > maxPosition) {
        // Buffer no longer valid, ignore
        return;
      }

      setPositionBuffer(newBuffer);

      // Determine if it's safe to auto-submit now
      const couldStillAddDigit = (numValue * 10) <= maxPosition;
      if (!couldStillAddDigit) {
        // No valid continuation possible — commit now
        handlePositionChange(athleteId, numValue);
        setPositionBuffer('');
      }

      return;
    }

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        if (currentIndex > 0) {
          const prevAthlete = finalists[currentIndex - 1];
          setEditingPosition({
            athleteId: prevAthlete.athleteId,
            position: prevAthlete.finalPosition
          });
          // Focus the previous row
          const prevRow = e.currentTarget.parentElement?.querySelector(`tr:nth-child(${currentIndex})`) as HTMLElement;
          if (prevRow) {
            prevRow.focus();
          }
        }
        break;
      case 'ArrowDown':
        e.preventDefault();
        if (currentIndex < finalists.length - 1) {
          const nextAthlete = finalists[currentIndex + 1];
          setEditingPosition({
            athleteId: nextAthlete.athleteId,
            position: nextAthlete.finalPosition
          });
          // Focus the next row
          const nextRow = e.currentTarget.parentElement?.querySelector(`tr:nth-child(${currentIndex + 2})`) as HTMLElement;
          if (nextRow) {
            nextRow.focus();
          }
        }
        break;
      case 'Backspace':
        e.preventDefault();
        if (positionBuffer) {
          setPositionBuffer(prev => prev.slice(0, -1));
        } else {
          handlePositionChange(athleteId, undefined);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setPositionBuffer('');
        break;
    }
  };

  const selectedEventDetails = trackEvents.find(e => e.id === selectedEvent);
  const isStraightFinal = selectedEvent ? straightFinals[selectedEvent] || false : false;

  return (
    <div className="flex h-full">
      <div className="w-1/4 border-r">
        <EventList
          events={trackEvents}
          selectedEvent={selectedEvent}
          onEventSelect={setSelectedEvent}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          eventsWithFinalists={eventsWithFinalists}
        />
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-6">
          {selectedEvent && finalists.length > 0 ? (
            <div className="space-y-6">
              <FinalsHeader eventName={selectedEventDetails?.name} />
              
              {/* Time Mode Toggle */}
              <div className="flex justify-between items-center">
                <div 
                  onClick={() => setTimeMode(!timeMode)}
                  className="flex items-center space-x-2 cursor-pointer"
                >
                  <div className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors ${timeMode ? 'bg-blue-600' : 'bg-gray-200'}`}>
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        timeMode ? 'translate-x-7' : 'translate-x-1'
                      }`}
                    />
                  </div>
                  <div className="flex items-center text-sm font-medium">
                    <Clock className={`w-4 h-4 mr-1 ${timeMode ? 'text-blue-600' : 'text-gray-500'}`} />
                    {timeMode ? 'Time Mode' : 'Position Mode'}
                  </div>
                </div>
                
                {timeMode && (
                  <p className="text-sm text-gray-500 italic">
                    Enter times for athletes to automatically calculate positions
                  </p>
                )}
              </div>
              
              <FinalsTable 
                finalists={finalists}
                isRelay={activeTab === 'relay'}
                editingPosition={editingPosition}
                onPositionChange={handlePositionChange}
                onLaneClick={(athleteId, position) => {
                  if (!selectedEventDetails?.type || selectedEventDetails.type !== 'field') {
                    setEditingPosition({
                      athleteId,
                      position: position as number | undefined
                    });
                  }
                }}
                onKeyDown={handleKeyDown} 
                onAthleteChange={handleAthleteChange}
                eventId={selectedEvent}
                isStraightFinal={isStraightFinal}
                isFieldEvent={selectedEventDetails?.type === 'field'}
                eventName={selectedEventDetails?.name}
                timeMode={timeMode}
                onTimeChange={handleTimeChange}
              />
            </div>
          ) : (
            <EmptyFinalsState />
          )}
        </div>
      </div>
    </div>
  );
}