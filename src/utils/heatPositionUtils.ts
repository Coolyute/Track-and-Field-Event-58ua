import { Heat } from '../types';

export const updateHeatPositions = (
  heats: Heat[],
  heatId: string,
  athleteId: string,
  position?: number | 'DNS' | 'DNF' | 'DQ'
): Heat[] => {
  return heats.map(heat => {
    if (heat.id === heatId) {
      const updatedLanes = heat.lanes.map(lane => {
        if (lane.athleteId === athleteId) {
          return { ...lane, position };
        }
        return lane;
      });
      
      // Sort lanes by position
      return { 
        ...heat, 
        lanes: updatedLanes.sort((a, b) => {
          // If either position is undefined, put it at the end
          if (!a.position) return 1;
          if (!b.position) return -1;

          // Put DNS, DNF, DQ at the end
          const isASpecial = typeof a.position === 'string';
          const isBSpecial = typeof b.position === 'string';
          
          if (isASpecial && !isBSpecial) return 1;
          if (!isASpecial && isBSpecial) return -1;
          if (isASpecial && isBSpecial) {
            // Sort DNS, DNF, DQ alphabetically if both are special statuses
            return (a.position as string).localeCompare(b.position as string);
          }

          // Sort numeric positions normally
          return (a.position as number) - (b.position as number);
        })
      };
    }
    return heat;
  });
};

export const updateAthleteInHeat = (
  heats: Heat[],
  heatId: string,
  oldAthleteId: string,
  newAthleteId: string
): Heat[] => {
  return heats.map(heat => {
    if (heat.id === heatId) {
      return {
        ...heat,
        lanes: heat.lanes.map(lane => {
          if (lane.athleteId === oldAthleteId) {
            return { ...lane, athleteId: newAthleteId, position: undefined };
          }
          return lane;
        })
      };
    }
    return heat;
  });
};

export const addAthleteToHeat = (
  heats: Heat[],
  heatId: string,
  athleteId: string
): Heat[] => {
  return heats.map(heat => {
    if (heat.id === heatId) {
      const maxLane = Math.max(...heat.lanes.map(laneItem => laneItem.lane), 0);
      return {
        ...heat,
        lanes: [...heat.lanes, { lane: maxLane + 1, athleteId }]
      };
    }
    return heat;
  });
};