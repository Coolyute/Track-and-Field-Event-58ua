import { laneAssignmentOrder } from './laneUtils';

export function formatFinalists(
  selectedEvent: string,
  heats: any[],
  trackEvents: any[],
  athletes: any[],
  schools: any[],
  finalPositions: Record<string, number>
) {
  const selectedEventDetails = trackEvents.find(e => e.id === selectedEvent);
  if (!selectedEventDetails) return [];

  const eventHeats = heats.filter(heat => heat.eventId === selectedEvent);
  const allLanes = eventHeats.flatMap(heat => heat.lanes);

  const isDirectFinals = eventHeats.length === 1 && eventHeats[0]?.isFinals;
  const topEntries = isDirectFinals
    ? allLanes
    : allLanes
        .filter(lane => {
          // Filter out lanes without positions
          if (lane.position === undefined) return false;
          
          // Filter out DNS, DNF, DQ statuses
          if (typeof lane.position === 'string' && ['DNS', 'DNF', 'DQ'].includes(lane.position)) {
            return false;
          }
          
          return true;
        })
        .sort((a, b) => (a.position || 0) - (b.position || 0))
        .slice(0, 8);

  const formattedFinalists = topEntries.map((lane, index) => {
    // Get the final position from finalPositions state
    const finalPosition = finalPositions[`${selectedEvent}-${lane.athleteId}`];

    if (selectedEventDetails.type === 'relay') {
      const school = schools.find(s => s.id === lane.athleteId);
      return {
        ...lane,
        athleteId: lane.athleteId,
        finalLane: isDirectFinals ? lane.lane : laneAssignmentOrder[index],
        finalPosition,
        name: school?.name || '',
        school: school?.name || ''
      };
    } else {
      const athlete = athletes.find(a => a.id === lane.athleteId);
      const school = schools.find(s => s.id === athlete?.schoolId);
      return {
        ...lane,
        athleteId: lane.athleteId,
        finalLane: isDirectFinals ? lane.lane : laneAssignmentOrder[index],
        finalPosition,
        name: athlete?.name || '',
        school: school?.name || '',
        bibNumber: athlete?.bibNumber
      };
    }
  });

  // Sort finalists by position first, then by lane number
  return formattedFinalists.sort((a, b) => {
    // If both have positions, sort by position
    if (a.finalPosition && b.finalPosition) {
      // If either is a special status (DNS, DNF, DQ), put at the end
      const isASpecial = typeof a.finalPosition === 'string';
      const isBSpecial = typeof b.finalPosition === 'string';
      
      if (isASpecial && !isBSpecial) return 1;
      if (!isASpecial && isBSpecial) return -1;
      if (isASpecial && isBSpecial) {
        // Sort DNS, DNF, DQ alphabetically if both are special statuses
        return (a.finalPosition as string).localeCompare(b.finalPosition as string);
      }

      return (a.finalPosition as number) - (b.finalPosition as number);
    }
    // If only one has position, put the one with position first
    if (a.finalPosition) return -1;
    if (b.finalPosition) return 1;
    // If neither has position, sort by lane number
    return a.finalLane - b.finalLane;
  });
}