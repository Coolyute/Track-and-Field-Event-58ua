import { School, TrackEvent, Athlete, IndexableRecord } from '../types';
import { laneAssignmentOrder } from './laneUtils';

interface Heat {
  event: string;
  gender: string;
  ageGroup: string;
  heatNumber: number;
  lanes: Array<{
    lane: number;
    name: string;
    school?: string;
    bibNumber?: number;
  }>;
}

interface FinalEvent {
  eventName: string;
  finalists: Array<{
    lane: number;
    name: string;
    school?: string;
    position?: number | 'DNS' | 'DNF' | 'DQ';
    bibNumber?: number;
    athlete?: Athlete;
  }>;
}

const generateHeatsReport = (
  heats: any[],
  trackEvents: TrackEvent[],
  athletes: Athlete[],
  schools: School[],
  filters: {
    ageGroup: string;
    gender: string;
    school: string;
    event: string;
  },
  reportType: 'individual' | 'relay'
): Heat[] => {
  const reportData: Heat[] = [];
  
  for (const heat of heats) {
    const event = trackEvents.find(e => e.id === heat.eventId);
    if (!event) continue;
    
    // Filter by event type
    if (reportType === 'relay' ? event.type !== 'relay' : event.type === 'relay') continue;

    // Apply filters
    if (filters.ageGroup !== 'all' && event.ageGroup !== filters.ageGroup) continue;
    if (filters.gender !== 'all' && event.gender !== filters.gender) continue;
    if (filters.event !== 'all' && event.name !== filters.event) continue;

    const formattedHeat: Heat = {
      event: event.name,
      gender: event.gender === 'M' ? 'Boys' : 'Girls',
      ageGroup: event.ageGroup,
      heatNumber: heat.heatNumber,
      lanes: heat.lanes.map((lane: any) => {
        if (reportType === 'relay') {
          const school = schools.find(s => s.id === lane.athleteId);
          if (filters.school !== 'all' && school?.id !== filters.school) return null;
          return {
            lane: lane.lane,
            name: school?.name || '',
          };
        } else {
          const athlete = athletes.find(a => a.id === lane.athleteId);
          const school = schools.find(s => s.id === athlete?.schoolId);
          if (filters.school !== 'all' && school?.id !== filters.school) return null;
          return {
            lane: lane.lane,
            name: athlete?.name || '',
            school: school?.name || '',
            bibNumber: athlete?.bibNumber
          };
        }
      }).filter(Boolean)
    };

    if (formattedHeat.lanes.length > 0) {
      reportData.push(formattedHeat);
    }
  }

  return reportData;
};

export const generateFinalsReport = (
  heats: any[],
  trackEvents: TrackEvent[],
  athletes: Athlete[],
  schools: School[],
  finalPositions: IndexableRecord<number | 'DNS' | 'DNF' | 'DQ'>,
  reportType: 'individual' | 'relay'
): FinalEvent[] => {
  // Custom sort order for events
  const getEventSortOrder = (event: TrackEvent): number => {
    if (reportType === 'individual') {
      if (event.name === '1200m' && event.ageGroup === 'Open') return 1;
      if (event.name === '800m' && event.ageGroup === 'Open') return 2;
      if (event.name === '400m' && event.ageGroup === 'U13') return 3;
      if (event.name === '400m' && event.ageGroup === 'U15') return 4;
      if (event.name === '80m' && event.ageGroup === 'U9') return 5;
      if (event.name === '100m' && event.ageGroup === 'U11') return 6;
      if (event.name === '100m' && event.ageGroup === 'U13') return 7;
      if (event.name === '100m' && event.ageGroup === 'U15') return 8;
      if (event.name === '150m' && event.ageGroup === 'U9') return 9;
      if (event.name === '200m' && event.ageGroup === 'U11') return 10;
      if (event.name === '200m' && event.ageGroup === 'U13') return 11;
      if (event.name === '200m' && event.ageGroup === 'U15') return 12;
    } else {
      if (event.name === '4x100m Relay' && event.ageGroup === 'U9') return 1;
      if (event.name === '4x100m Relay' && event.ageGroup === 'U11') return 2;
      if (event.name === '4x100m Relay' && event.ageGroup === 'U13') return 3;
      if (event.name === '4x100m Relay' && event.ageGroup === 'U15') return 4;
      if (event.name === 'Medley Relay' && event.ageGroup === 'Open') return 5;
    }
    return 100;
  };

  // Filter and sort events
  const filteredEvents = trackEvents
    .filter(event => reportType === 'relay' ? event.type === 'relay' : event.type !== 'relay')
    .sort((a, b) => {
      const orderA = getEventSortOrder(a);
      const orderB = getEventSortOrder(b);
      
      // First sort by custom order
      if (orderA !== orderB) return orderA - orderB;
      
      // Then sort by gender (Girls before Boys)
      if (a.gender !== b.gender) {
        return a.gender === 'F' ? -1 : 1;
      }
      
      return 0;
    });

  return filteredEvents.map(event => {
    const eventHeats = heats.filter((heat: any) => heat.eventId === event.id);
    const isDistanceEvent = event.name.includes('1200m') || event.name.includes('800m');
    
    // First try to find a finals heat
    const finalsHeat = eventHeats.find((heat: any) => heat.isFinals);
    let finalists: any[] = [];

    if (finalsHeat) {
      // Use the finals heat if it exists
      finalists = finalsHeat.lanes;
    } else if (isDistanceEvent) {
      // For distance events, use all lanes from all heats
      finalists = eventHeats.flatMap((heat: any) => heat.lanes);
    } else {
      // For regular events without a finals heat, get qualifiers from heats
      const allLanes = eventHeats.flatMap((heat: any) => heat.lanes);
      finalists = allLanes
        .filter(lane => {
          const position = finalPositions[`${event.id}-${lane.athleteId}`];
          return position !== undefined;
        })
        .sort((a, b) => {
          const posA = finalPositions[`${event.id}-${a.athleteId}`];
          const posB = finalPositions[`${event.id}-${b.athleteId}`];
          if (typeof posA === 'string' && typeof posB === 'string') return posA.localeCompare(posB);
          if (typeof posA === 'string') return 1;
          if (typeof posB === 'string') return -1;
          return (posA as number) - (posB as number);
        })
        .slice(0, 8);
    }

    const formattedFinalists = finalists.map((lane, index) => {
      const position = finalPositions[`${event.id}-${lane.athleteId}`];
      
      if (event.type === 'relay') {
        const school = schools.find(s => s.id === lane.athleteId);
        return {
          lane: finalsHeat ? lane.lane : laneAssignmentOrder[index],
          position,
          name: school?.name || '',
          school: school?.name || ''
        };
      } else {
        const athlete = athletes.find(a => a.id === lane.athleteId);
        const school = schools.find(s => s.id === athlete?.schoolId);
        return {
          lane: finalsHeat ? lane.lane : laneAssignmentOrder[index],
          position,
          name: athlete?.name || '',
          school: school?.name || '',
          bibNumber: athlete?.bibNumber,
          athlete
        };
      }
    });

    // Sort finalists by position
    const sortedFinalists = formattedFinalists.sort((a, b) => {
      if (a.position && b.position) {
        const isASpecial = typeof a.position === 'string';
        const isBSpecial = typeof b.position === 'string';
        
        if (isASpecial && !isBSpecial) return 1;
        if (!isASpecial && isBSpecial) return -1;
        if (isASpecial && isBSpecial) {
          return (a.position as string).localeCompare(b.position as string);
        }

        return (a.position as number) - (b.position as number);
      }
      if (a.position) return -1;
      if (b.position) return 1;
      return a.lane - b.lane;
    });

    return {
      eventName: `${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} - ${event.name}`,
      finalists: sortedFinalists
    };
  }).filter(event => event.finalists.length > 0);
};