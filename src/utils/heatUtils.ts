import { TrackEvent, Athlete, School, Heat } from '../types';
import { shuffleArray } from './arrayUtils';
import { laneAssignmentOrder } from './laneUtils';
import { shouldBeStraightFinal } from './eventValidation';

const LANES_PER_HEAT = 8;
const MAX_LANE_HISTORY = 4; // Keep track of last 4 lane assignments per school-event

// Extract base event name (e.g., "100m" from "U9 Boys 100m")
const getBaseEventName = (eventName: string): string => {
  // Remove age group and gender prefixes to get the core event name
  return eventName.replace(/^(U\d+\s+)?(Boys\s+|Girls\s+)?/, '').trim();
};

// Get preferred lanes for a school based on history
const getPreferredLanes = (
  schoolId: string,
  baseEventName: string,
  schoolEventLaneHistory: Record<string, Record<string, number[]>>,
  availableLanes: number[]
): number[] => {
  const schoolHistory = schoolEventLaneHistory[schoolId];
  if (!schoolHistory || !schoolHistory[baseEventName]) {
    // No history, all lanes are equally preferred
    return [...availableLanes];
  }

  const recentLanes = schoolHistory[baseEventName];
  
  // Separate lanes into preferred (not recently used) and non-preferred (recently used)
  const preferredLanes = availableLanes.filter(lane => !recentLanes.includes(lane));
  const nonPreferredLanes = availableLanes.filter(lane => recentLanes.includes(lane));
  
  // Return preferred lanes first, then non-preferred as fallback
  return [...preferredLanes, ...nonPreferredLanes];
};

// Update lane history for a school-event combination
const updateLaneHistory = (
  schoolId: string,
  baseEventName: string,
  lane: number,
  schoolEventLaneHistory: Record<string, Record<string, number[]>>
): Record<string, Record<string, number[]>> => {
  const updatedHistory = { ...schoolEventLaneHistory };
  
  if (!updatedHistory[schoolId]) {
    updatedHistory[schoolId] = {};
  }
  
  if (!updatedHistory[schoolId][baseEventName]) {
    updatedHistory[schoolId][baseEventName] = [];
  }
  
  // Add the new lane to the front of the history
  const eventHistory = [lane, ...updatedHistory[schoolId][baseEventName]];
  
  // Keep only the most recent entries
  updatedHistory[schoolId][baseEventName] = eventHistory.slice(0, MAX_LANE_HISTORY);
  
  return updatedHistory;
};

// Define a type for entries
interface EventEntry {
  id: string;
  name: string;
  schoolId: string;
}

// Get all entries for an event
const getEventEntries = (
  event: TrackEvent,
  entries: string[] | Athlete[],
  schools: School[],
  athletes: Athlete[]
): EventEntry[] => {
  if (event.type === 'relay') {
    // For relay events, use the provided entries (school IDs)
    return shuffleArray((entries as string[]).map(schoolId => {
      const school = schools.find(s => s.id === schoolId);
      return {
        id: schoolId,
        name: school?.name || '',
        schoolId: schoolId
      };
    }));
  } else {
    // For individual events, filter athletes by event criteria
    const filteredAthletes = athletes.filter(athlete => 
      athlete.events.includes(event.name) &&
      athlete.gender === event.gender &&
      athlete.ageCategory === event.ageGroup
    );

    // For field events, use enhanced team separation algorithm
    if (event.type === 'field') {
      // Group athletes by school
      const athletesBySchool = filteredAthletes.reduce((acc, athlete) => {
        if (!acc[athlete.schoolId]) {
          acc[athlete.schoolId] = [];
        }
        acc[athlete.schoolId].push(athlete);
        return acc;
      }, {} as Record<string, Athlete[]>);

      // Shuffle schools and athletes within schools
      const shuffledSchools = shuffleArray(Object.keys(athletesBySchool));
      shuffledSchools.forEach(schoolId => {
        athletesBySchool[schoolId] = shuffleArray(athletesBySchool[schoolId]);
      });

      // Distribute athletes with maximum team separation
      const result: Athlete[] = [];
      let currentSchoolIndex = 0;

      // Keep going until all athletes are assigned
      while (Object.values(athletesBySchool).some(athletes => athletes.length > 0)) {
        // Get next school with remaining athletes
        let attemptsCount = 0;
        while (attemptsCount < shuffledSchools.length) {
          const schoolId = shuffledSchools[currentSchoolIndex];
          if (athletesBySchool[schoolId].length > 0) {
            // Add athlete from this school
            const athlete = athletesBySchool[schoolId].pop()!;
            result.push(athlete);
            
            // Move to next school
            currentSchoolIndex = (currentSchoolIndex + Math.floor(shuffledSchools.length / 2)) % shuffledSchools.length;
            break;
          }
          // Try next school
          currentSchoolIndex = (currentSchoolIndex + 1) % shuffledSchools.length;
          attemptsCount++;
        }
        
        // If we couldn't find a school with remaining athletes, break
        if (attemptsCount === shuffledSchools.length) break;
        
        // Additional randomization: occasionally skip schools
        if (Math.random() < 0.3) {
          currentSchoolIndex = (currentSchoolIndex + Math.floor(Math.random() * shuffledSchools.length)) % shuffledSchools.length;
        }
      }

      // Map to required format
      return result.map(athlete => ({
        id: athlete.id,
        name: athlete.name,
        schoolId: athlete.schoolId
      }));
    }

    // For non-field events, use regular shuffling
    return shuffleArray(filteredAthletes.map(athlete => ({
      id: athlete.id,
      name: athlete.name,
      schoolId: athlete.schoolId
    })));
  }
};

// Distribute athletes across heats while ensuring team separation
const distributeAthletes = (entries: EventEntry[], numHeats: number): EventEntry[][] => {
  // Create empty heats
  const heats: EventEntry[][] = Array.from({ length: numHeats }, () => []);
  
  // Shuffle entries multiple times for better randomization
  const shuffledEntries = shuffleArray(shuffleArray(entries));
  
  // Group entries by school
  const entriesBySchool = shuffledEntries.reduce((acc, entry) => {
    if (!acc[entry.schoolId]) {
      acc[entry.schoolId] = [];
    }
    acc[entry.schoolId].push(entry);
    return acc;
  }, {} as Record<string, EventEntry[]>);

  // Shuffle schools
  const shuffledSchools = shuffleArray(Object.entries(entriesBySchool));

  // First pass: Try to distribute athletes from each school evenly
  for (const [, schoolEntries] of shuffledSchools) {
    const shuffledSchoolEntries = shuffleArray(schoolEntries);
    
    for (const entry of shuffledSchoolEntries) {
      // Find heats with no athletes from this school
      const availableHeats = heats
        .map((heat, index) => ({ heat, index }))
        .filter(({ heat }) => 
          heat.length < LANES_PER_HEAT &&
          !heat.some(athlete => athlete.schoolId === entry.schoolId)
        );

      if (availableHeats.length > 0) {
        // Randomly select one of the available heats
        const randomHeatIndex = Math.floor(Math.random() * availableHeats.length);
        heats[availableHeats[randomHeatIndex].index].push(entry);
      } else {
        // If no ideal heat found, find heat with fewest athletes from this school
        let bestHeat = 0;
        let minSchoolAthletes = Infinity;
        
        for (let i = 0; i < heats.length; i++) {
          if (heats[i].length >= LANES_PER_HEAT) continue;
          
          const schoolAthletes = heats[i].filter((a) => a.schoolId === entry.schoolId).length;
          if (schoolAthletes < minSchoolAthletes) {
            minSchoolAthletes = schoolAthletes;
            bestHeat = i;
          }
        }
        
        heats[bestHeat].push(entry);
      }
    }
  }

  // Second pass: Balance heat sizes
  let maxHeatSize = Math.max(...heats.map(heat => heat.length));
  while (maxHeatSize > Math.min(...heats.map(heat => heat.length)) + 1) {
    const fullestHeat = heats.findIndex(heat => heat.length === maxHeatSize);
    const emptiest = heats.findIndex(heat => heat.length < maxHeatSize - 1);
    
    if (fullestHeat !== -1 && emptiest !== -1) {
      // Try to move an athlete that doesn't conflict with the target heat
      const athleteToMove = shuffleArray(heats[fullestHeat]).find((athlete) =>
        !heats[emptiest].some((a) => a.schoolId === athlete.schoolId)
      );
      
      if (athleteToMove) {
        heats[fullestHeat] = heats[fullestHeat].filter(a => a !== athleteToMove);
        heats[emptiest].push(athleteToMove);
      }
    }
    
    maxHeatSize = Math.max(...heats.map(heat => heat.length));
  }

  // Final shuffle of lane assignments within each heat
  return heats.map(heat => shuffleArray(heat));
};

export const shouldSkipHeats = (
  event: TrackEvent,
  entries: any[]
): boolean => {
  if (shouldBeStraightFinal(event.name, event.type)) {
    return true;
  }
  return entries.length <= LANES_PER_HEAT;
};

export const generateHeats = (
  event: TrackEvent,
  entries: any[],
  schools: School[],
  athletes: Athlete[],
  numHeats: number,
  schoolEventLaneHistory: Record<string, Record<string, number[]>>,
  setSchoolEventLaneHistory: (history: Record<string, Record<string, number[]>>) => void
): Heat[] => {
  const eventEntries = getEventEntries(event, entries, schools, athletes);
  const distributedAthletes = distributeAthletes(eventEntries, numHeats);
  const baseEventName = getBaseEventName(event.name);
  let updatedHistory = { ...schoolEventLaneHistory };

  const newHeats = distributedAthletes.map((heatAthletes, index) => {
    // Create a shuffled version of lane assignment order for this heat
    const shuffledLanes = shuffleArray([...laneAssignmentOrder]);
    const availableLanes = [...shuffledLanes];
    const laneAssignments: Array<{ lane: number; athleteId: string }> = [];

    // Assign lanes with history-based preferences
    heatAthletes.forEach((athlete) => {
      const schoolId = athlete.schoolId;
      const preferredLanes = getPreferredLanes(
        schoolId,
        baseEventName,
        updatedHistory,
        availableLanes
      );
      
      // Choose the first available preferred lane
      const assignedLane = preferredLanes[0] || availableLanes[0];
      
      // Remove the assigned lane from available lanes
      const laneIndex = availableLanes.indexOf(assignedLane);
      if (laneIndex > -1) {
        availableLanes.splice(laneIndex, 1);
      }
      
      laneAssignments.push({
        lane: assignedLane,
        athleteId: athlete.id
      });
      
      // Update history for this assignment
      updatedHistory = updateLaneHistory(
        schoolId,
        baseEventName,
        assignedLane,
        updatedHistory
      );
    });

    // Sort lane assignments by lane number for consistent display
    laneAssignments.sort((a, b) => a.lane - b.lane);

    return {
      id: `${event.id}-heat-${index + 1}-${Date.now()}`,
      eventId: event.id,
      heatNumber: index + 1,
      lanes: laneAssignments.map((assignment) => ({
        lane: assignment.lane,
        athleteId: assignment.athleteId,
        position: undefined
      })),
      status: 'pending'
    };
  });

  // Update the lane history state
  setSchoolEventLaneHistory(updatedHistory);

  return newHeats;
};

export const generateDirectFinals = (
  event: TrackEvent,
  entries: any[],
  schools: School[],
  athletes: Athlete[],
  schoolEventLaneHistory: Record<string, Record<string, number[]>>,
  setSchoolEventLaneHistory: (history: Record<string, Record<string, number[]>>) => void
): Heat => {
  const eventEntries = getEventEntries(event, entries, schools, athletes);
  const baseEventName = getBaseEventName(event.name);
  let updatedHistory = { ...schoolEventLaneHistory };

  // For direct finals, use intelligent lane assignment as well
  const shuffledLanes = shuffleArray([...laneAssignmentOrder]);
  const availableLanes = [...shuffledLanes];
  const laneAssignments: Array<{ lane: number; athleteId: string }> = [];

  eventEntries.forEach((entry) => {
    const schoolId = entry.schoolId;
    const preferredLanes = getPreferredLanes(
      schoolId,
      baseEventName,
      updatedHistory,
      availableLanes
    );
    
    // Choose the first available preferred lane
    const assignedLane = preferredLanes[0] || availableLanes[0] || (availableLanes.length + 1);
    
    // Remove the assigned lane from available lanes if it exists
    const laneIndex = availableLanes.indexOf(assignedLane);
    if (laneIndex > -1) {
      availableLanes.splice(laneIndex, 1);
    }
    
    laneAssignments.push({
      lane: assignedLane,
      athleteId: entry.id
    });
    
    // Update history for this assignment
    updatedHistory = updateLaneHistory(
      schoolId,
      baseEventName,
      assignedLane,
      updatedHistory
    );
  });

  // Sort lane assignments by lane number for consistent display
  laneAssignments.sort((a, b) => a.lane - b.lane);

  // Update the lane history state
  setSchoolEventLaneHistory(updatedHistory);

  return {
    id: `${event.id}-finals-${Date.now()}`,
    eventId: event.id,
    heatNumber: 1,
    lanes: laneAssignments.map((assignment) => ({
      lane: assignment.lane,
      athleteId: assignment.athleteId,
      position: undefined
    })),
    isFinals: true,
    isDistanceEvent: shouldBeStraightFinal(event.name, event.type)
  };
};

export const redistributeHeats = (eventId: string, existingHeats: Heat[], newHeatCount: number): Heat[] => {
  // Get all athletes from existing heats for this event
  const eventHeats = existingHeats.filter(heat => heat.eventId === eventId && !heat.isFinals);
  const allAthletes = eventHeats.flatMap(heat => 
    heat.lanes.map(lane => ({
      id: lane.athleteId,
      position: lane.position,
      // Add a default schoolId and name to satisfy the required type
      schoolId: '', 
      name: ''
    }))
  );
  
  // Remove existing heats for this event
  const otherHeats = existingHeats.filter(heat => heat.eventId !== eventId || heat.isFinals);
  
  // Distribute athletes across new heats randomly
  const distributedAthletes = distributeAthletes(allAthletes as EventEntry[], newHeatCount);
  
  // Create new heats with distributed athletes
  const newHeats = distributedAthletes.map((heatAthletes, index) => ({
    id: `${eventId}-heat-${index + 1}-${Date.now()}`,
    eventId,
    heatNumber: index + 1,
    lanes: heatAthletes.map((athlete, laneIndex) => ({
      lane: laneIndex + 1,
      athleteId: athlete.id,
      position: undefined
    })),
    status: 'pending'
  }));
  
  return [...otherHeats, ...newHeats];
};