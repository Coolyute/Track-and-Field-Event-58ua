import { useState, useEffect } from "react";
import { useData } from "../context/DataContext";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { EventsList } from "../components/EventsList";
import { HeatCard } from "../components/HeatCard";
import { AddAthleteModal } from "../components/AddAthleteModal";
import { EmptyHeatsState } from "../components/EmptyHeatsState";
import { HeatControls } from "../components/heats/HeatControls";
import { Clock } from "lucide-react";
import { sortEvents } from "../utils/sortUtils";
import { 
  shouldSkipHeats, 
  generateDirectFinals, 
  generateHeats,
  redistributeHeats
} from "../utils/heatUtils";
import { updateHeatPositions, updateAthleteInHeat, addAthleteToHeat } from "../utils/heatPositionUtils";
import { hasEventEntries } from "../utils/entryUtils";
import { ensureBibNumberConsistency } from "../utils/athleteUtils";
import { Heat, TrackEvent, Athlete } from "../types";

interface EditingPosition {
  heatId: string;
  athleteId: string;
  position?: number;
}

export function HeatsView() {
  const { 
    athletes, 
    setAthletes, 
    schools, 
    trackEvents, 
    relayEntries, 
    setRelayEntries,
    schoolEventLaneHistory,
    setSchoolEventLaneHistory
  } = useData();
  const [heats, setHeats] = useLocalStorage<Heat[]>('heats', []);
  const [heatTimes, setHeatTimes] = useLocalStorage<Record<string, string>>('heatTimes', {});
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const [editingPosition, setEditingPosition] = useState<EditingPosition | null>(null);
  const [activeHeats, setActiveHeats] = useState<string | null>(null);
  const [showAddAthleteModal, setShowAddAthleteModal] = useState(false);
  const [selectedHeatId, setSelectedHeatId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'individual' | 'relay'>('individual');
  const [straightFinals, setStraightFinals] = useLocalStorage<Record<string, boolean>>('straightFinals', {});
  const [targetHeatCount, setTargetHeatCount] = useState<number | null>(null);
  const [timeMode, setTimeMode] = useState(false);

  // Get heats for selected event
  const selectedEventHeats = activeHeats ? heats.filter((heat: Heat) => heat.eventId === activeHeats && !heat.isFinals) : [];
  
  // Update positions based on times when in time mode
  useEffect(() => {
    if (timeMode && selectedEvent) {
      updatePositionsFromTimes();
    }
  }, [timeMode, heatTimes]); // Update positions when heat times change and we're in time mode

  // Function to update positions based on times 
  const updatePositionsFromTimes = () => {
    if (!selectedEvent) return;
    
    const eventHeats = heats.filter(heat => heat.eventId === selectedEvent);
    if (eventHeats.length === 0) return;

    // Get all lanes with times from all heats for this event
    const lanesWithTimes = eventHeats.flatMap(heat => 
      heat.lanes.map(lane => ({
        heatId: heat.id,
        athleteId: lane.athleteId,
        time: heatTimes[`${heat.id}-${lane.athleteId}`] || '',
        lane: lane.lane,
        position: lane.position
      }))
    ).filter(lane => {
      // Only include lanes that have times and don't have special status codes
      if (typeof lane.position === 'string' && ['DNS', 'DNF', 'DQ'].includes(lane.position)) {
        return false; // Don't include lanes with special status codes in time-based ranking
      }
      return lane.time && lane.time !== '';
    });

    // Convert time strings to comparable values (seconds)
    const lanesWithTimeValues = lanesWithTimes.map(lane => {
      const timeValue = convertTimeToSeconds(lane.time);
      return {
        ...lane,
        timeValue
      };
    });

    // Sort by time (ascending)
    lanesWithTimeValues.sort((a, b) => a.timeValue - b.timeValue);

    // Update positions based on sorted times
    const updatedHeats = [...heats];
    
    // First, clear existing numeric positions (keep status codes like DNS/DNF/DQ)
    updatedHeats.forEach(heat => {
      if (heat.eventId === selectedEvent) {
        heat.lanes.forEach(lane => {
          if (typeof lane.position === 'number') {
            lane.position = undefined;
          }
        });
      }
    });

    // Then, set new positions
    lanesWithTimeValues.forEach((lane, index) => {
      const position = index + 1;
      
      // Find the heat and lane to update
      const heatIndex = updatedHeats.findIndex(h => h.id === lane.heatId);
      if (heatIndex !== -1) {
        const laneIndex = updatedHeats[heatIndex].lanes.findIndex(l => l.athleteId === lane.athleteId);
        if (laneIndex !== -1) {
          updatedHeats[heatIndex].lanes[laneIndex].position = position;
        }
      }
    });

    setHeats(updatedHeats);
  };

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

  const handleGenerateHeats = (eventId: string) => {
    const selectedEvent = trackEvents.find(e => e.id === eventId);
    if (!selectedEvent) return;

    const currentEntries = activeTab === 'relay' ? 
      (relayEntries[eventId] || []) : 
      athletes.filter(a => 
        a.events.includes(selectedEvent.name) &&
        a.gender === selectedEvent.gender &&
        a.ageCategory === selectedEvent.ageGroup
      );

    if (shouldSkipHeats(selectedEvent, currentEntries)) {
      const finals = generateDirectFinals(
        selectedEvent, 
        currentEntries, 
        schools, 
        athletes,
        schoolEventLaneHistory,
        setSchoolEventLaneHistory
      );
      const existingHeats = heats.filter(heat => heat.eventId !== eventId);
      setHeats([...existingHeats, finals]);
      setStraightFinals({ ...straightFinals, [eventId]: true });
      setActiveHeats(eventId);
      alert(`${selectedEvent.name} has 8 or fewer entries. A finals list has been generated directly.`);
      return;
    }

    if (straightFinals[eventId]) {
      const { [eventId]: _, ...rest } = straightFinals;
      setStraightFinals(rest);
    }

    // Use the target heat count if it's set, otherwise calculate based on entries
    const numHeats = targetHeatCount || Math.ceil(currentEntries.length / 8);
    
    // Generate heats with the specified number
    const newHeats = generateHeats(
      selectedEvent, 
      currentEntries, 
      schools, 
      athletes, 
      numHeats,
      schoolEventLaneHistory,
      setSchoolEventLaneHistory
    );
    
    const existingHeats = heats.filter(heat => heat.eventId !== eventId);
    setHeats([...existingHeats, ...newHeats]);
    setActiveHeats(eventId);
    
    // Reset target heat count after generation
    setTargetHeatCount(null);
  };

  const handleAdjustHeats = (eventId: string, newHeatCount: number): void => {
    // Get existing heats for this event
    const eventHeats = heats.filter(heat => heat.eventId === eventId && !heat.isFinals);
    
    if (eventHeats.length === 0) return;
    
    // If the target heat count is the same as current, do nothing
    if (eventHeats.length === newHeatCount) return;
    
    // Store the target heat count for regeneration
    setTargetHeatCount(newHeatCount);
    
    // Redistribute athletes across the new number of heats
    const updatedHeats = redistributeHeats(eventId, heats, newHeatCount);
    
    // Update heats state
    setHeats(updatedHeats);
  };

  const handlePositionChange = (heatId: string, athleteId: string, position?: number | 'DNS' | 'DNF' | 'DQ'): void => {
    // If in time mode, only allow DNS/DNF/DQ status changes, not numeric positions
    if (timeMode) {
      if (position === undefined || typeof position === 'string') {
        // Allow clearing position or setting status codes
        setHeats(prevHeats => updateHeatPositions(prevHeats, heatId, athleteId, position));
        
        // If setting to DNS, also clear the time
        if (position === 'DNS') {
          const key = `${heatId}-${athleteId}`;
          setHeatTimes(prev => {
            const newTimes = { ...prev };
            delete newTimes[key];
            return newTimes;
          });
        }
        
        setEditingPosition(null);
      }
      return;
    }
    
    // In position mode, allow all changes
    setHeats(prevHeats => updateHeatPositions(prevHeats, heatId, athleteId, position));
    setEditingPosition(null);
  };

  const handleTimeChange = (heatId: string, athleteId: string, time: string): void => {
    const key = `${heatId}-${athleteId}`;
    
    // Update the time in state
    setHeatTimes(prev => {
      const newTimes = { ...prev };
      // If time is empty, remove the entry
      if (!time.trim()) {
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

  const handleAthleteChange = (heatId: string, oldAthleteId: string, newAthleteId: string): void => {
    // Update the heats
    setHeats((prevHeats: Heat[]) => updateAthleteInHeat(prevHeats, heatId, oldAthleteId, newAthleteId));
    
    // Ensure bib number consistency
    setAthletes(ensureBibNumberConsistency(athletes));
    
    // Copy time if it exists
    const oldTimeKey = `${heatId}-${oldAthleteId}`;
    if (heatTimes[oldTimeKey]) {
      const newTimeKey = `${heatId}-${newAthleteId}`;
      setHeatTimes(prev => {
        const newTimes = { ...prev };
        newTimes[newTimeKey] = prev[oldTimeKey];
        return newTimes;
      });
    }
  };

  const handleAddAthlete = (heatId: string, athleteId: string) => {
    const heat = heats.find(h => h.id === heatId);
    if (!heat) return;

    if (activeTab === 'relay') {
      // Create a new object for the relay entries
      const updatedRelayEntries = { ...relayEntries };
      // Initialize the array if it doesn't exist yet
      if (!updatedRelayEntries[heat.eventId]) {
        updatedRelayEntries[heat.eventId] = [];
      }
      // Add the new athlete ID
      updatedRelayEntries[heat.eventId] = [...updatedRelayEntries[heat.eventId], athleteId];
      // Update state with the new object
      setRelayEntries(updatedRelayEntries);
    }

    setHeats(prevHeats => addAthleteToHeat(prevHeats, heatId, athleteId));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTableRowElement>, athleteId: string, currentIndex: number): void => {
    const heat = heats.find(h => h.id === selectedHeatId);
    if (!heat) return;

    if (!timeMode && e.key >= '1' && e.key <= '8') {
      e.preventDefault();
      handlePositionChange(heat.id, athleteId, parseInt(e.key));
      return;
    }

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        if (currentIndex > 0) {
          const prevAthlete = heat.lanes[currentIndex - 1];
          setEditingPosition({
            heatId: heat.id,
            athleteId: prevAthlete.athleteId,
            position: prevAthlete.position as number | undefined
          });
          // Focus the previous row
          const prevRow = e.currentTarget.querySelector(`tr:nth-child(${currentIndex})`) as HTMLElement;
          if (prevRow) {
            prevRow.focus();
          }
        }
        break;
      case 'ArrowDown':
        e.preventDefault();
        if (currentIndex < heat.lanes.length - 1) {
          const nextAthlete = heat.lanes[currentIndex + 1];
          setEditingPosition({
            heatId: heat.id,
            athleteId: nextAthlete.athleteId,
            position: nextAthlete.position as number | undefined
          });
          // Focus the next row
          const nextRow = e.currentTarget.querySelector(`tr:nth-child(${currentIndex + 2})`) as HTMLElement;
          if (nextRow) {
            nextRow.focus();
          }
        }
        break;
      case 'Delete':
      case 'Backspace':
        if (!timeMode) {
          e.preventDefault();
          handlePositionChange(heat.id, athleteId, undefined);
        }
        break;
    }
  };

  const handleRemoveAthlete = (heatId: string, athleteId: string): void => {
    if (window.confirm('Are you sure you want to remove this participant from the heat?')) {
      const heat = heats.find(h => h.id === heatId);
      if (!heat) return;

      const event = trackEvents.find(e => e.id === heat.eventId);
      if (!event) return;

      if (activeTab === 'relay') {
        // Create a new object for the relay entries
        const updatedRelayEntries: Record<string, string[]> = {};
        
        // Copy all existing entries
        for (const key in relayEntries) {
          if (key === heat.eventId) {
            // Filter out the removed athlete ID for this event
            updatedRelayEntries[key] = (relayEntries as Record<string, string[]>)[key].filter((id: string) => id !== athleteId);
          } else {
            // Copy other events as is
            updatedRelayEntries[key] = [...(relayEntries as Record<string, string[]>)[key]];
          }
        }
        
        // Update state with the new object
        setRelayEntries(updatedRelayEntries);
      } else {
        // Update athletes directly
        const updatedAthletes = athletes.map(athlete => {
          if (athlete.id === athleteId) {
            return {
              ...athlete,
              events: athlete.events.filter(e => e !== event.name)
            };
          }
          return athlete;
        });
        setAthletes(updatedAthletes);
      }

      // Remove time if exists
      setHeatTimes(prev => {
        const newTimes = { ...prev };
        delete newTimes[`${heatId}-${athleteId}`];
        return newTimes;
      });

      // Update heats
      const updatedHeats = heats.map(heat => {
        if (heat.id === heatId) {
          return {
            ...heat,
            lanes: heat.lanes.filter(lane => lane.athleteId !== athleteId)
          };
        }
        return heat;
      });
      setHeats(updatedHeats);
    }
  };

  const event = trackEvents.find(e => e.id === selectedEvent);

  return (
    <div className="flex h-full">
      <div className="w-1/4 border-r dark:border-gray-700">
        <EventsList
          events={sortEvents(trackEvents.filter((event: TrackEvent) => 
            activeTab === 'relay' ? event.type === 'relay' : event.type !== 'relay'
          ))}
          selectedEvent={selectedEvent}
          onEventSelect={(eventId) => {
            setSelectedEvent(eventId);
            setActiveHeats(eventId);
            setTargetHeatCount(null); // Reset target heat count when selecting a new event
          }}
          onGenerateHeats={handleGenerateHeats}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />
      </div>

      <div className="flex-1 overflow-y-auto dark:bg-gray-900">
        <div className="p-6">
          {selectedEvent ? (
            straightFinals[selectedEvent] ? (
              <EmptyHeatsState 
                isStraightFinal={true} 
                eventName={event?.name}
              />
            ) : selectedEventHeats.length > 0 ? (
              <div className="space-y-6">
                <HeatControls 
                  eventId={selectedEvent}
                  currentHeats={selectedEventHeats.length}
                  onAdjustHeats={handleAdjustHeats}
                  onRegenerateHeats={handleGenerateHeats}
                />
                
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
                
                {selectedEventHeats.map((heat) => (
                  <HeatCard
                    key={heat.id}
                    heat={{
                      ...heat,
                      lanes: heat.lanes.map(lane => ({
                        ...lane,
                        time: heatTimes[`${heat.id}-${lane.athleteId}`]
                      }))
                    }}
                    athletes={athletes}
                    schools={schools}
                    editingPosition={editingPosition}
                    onPositionChange={handlePositionChange}
                    onRemoveAthlete={(athleteId) => handleRemoveAthlete(heat.id, athleteId)}
                    onAddAthlete={(heatId) => {
                      setSelectedHeatId(heatId);
                      setShowAddAthleteModal(true);
                    }}
                    onLaneClick={(heatId, athleteId, position) => {
                      setEditingPosition({
                        heatId,
                        athleteId,
                        position: position as number | undefined
                      });
                      setSelectedHeatId(heatId);
                    }}
                    onKeyDown={handleKeyDown}
                    isRelay={activeTab === 'relay'}
                    onAthleteChange={handleAthleteChange}
                    timeMode={timeMode}
                    onTimeChange={handleTimeChange}
                  />
                ))}
              </div>
            ) : (
              <EmptyHeatsState 
                hasNoEntries={!hasEventEntries(selectedEvent, event, activeTab, relayEntries, athletes)}
                onAddAthlete={() => {
                  setSelectedHeatId(selectedEvent);
                  setShowAddAthleteModal(true);
                }}
              />
            )
          ) : (
            <EmptyHeatsState />
          )}
        </div>
      </div>

      {showAddAthleteModal && selectedHeatId && (
        <AddAthleteModal
          athletes={athletes}
          schools={schools}
          onClose={() => {setShowAddAthleteModal(false); setSelectedHeatId(null);}}
          onAddAthlete={(athleteId) => {
            handleAddAthlete(selectedHeatId, athleteId);
            setShowAddAthleteModal(false);
          }}
          isRelay={activeTab === 'relay'}
          heatId={selectedHeatId}
        />
      )}
    </div>
  );
}