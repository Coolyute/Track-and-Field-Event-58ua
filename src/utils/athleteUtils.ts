import { Athlete, TrackEvent } from '../types';

export function replaceAthleteInEvent(
  athletes: Athlete[],
  oldAthleteId: string, 
  newAthleteId: string,
  event: TrackEvent
): Athlete[] {
  return athletes.map(athlete => {
    if (athlete.id === oldAthleteId) {
      // Remove event from old athlete
      return {
        ...athlete,
        events: athlete.events.filter(e => e !== event.name)
      };
    }
    if (athlete.id === newAthleteId) {
      // Add event to new athlete
      return {
        ...athlete,
        events: [...athlete.events, event.name]
      };
    }
    return athlete;
  });
}

// Function to ensure bib number consistency across athlete variants
export function ensureBibNumberConsistency(athletes: Athlete[]): Athlete[] {
  // Group athletes by name and school
  const athleteGroups: Record<string, Athlete[]> = {};
  
  athletes.forEach(athlete => {
    const key = `${athlete.name.toLowerCase()}-${athlete.schoolId}`;
    if (!athleteGroups[key]) {
      athleteGroups[key] = [];
    }
    athleteGroups[key].push(athlete);
  });
  
  // For each group, ensure all athletes have the same bib number
  return athletes.map(athlete => {
    const key = `${athlete.name.toLowerCase()}-${athlete.schoolId}`;
    const group = athleteGroups[key];
    
    // If there's only one athlete in the group, no need to update
    if (group.length <= 1) return athlete;
    
    // Find the first non-undefined bib number in the group
    const firstBibNumber = group.find(a => a.bibNumber !== undefined)?.bibNumber;
    
    // If this athlete doesn't have a bib number but others in the group do, use that
    if (athlete.bibNumber === undefined && firstBibNumber !== undefined) {
      return { ...athlete, bibNumber: firstBibNumber };
    }
    
    return athlete;
  });
}