import { Athlete, TrackEvent } from '../types';

export const hasEventEntries = (
  selectedEvent: string | null,
  event: TrackEvent | undefined,
  activeTab: 'individual' | 'relay',
  relayEntries: Record<string, string[]>,
  athletes: Athlete[]
): boolean => {
  if (!selectedEvent || !event) return false;

  if (activeTab === 'relay') {
    return (relayEntries[selectedEvent] || []).length > 0;
  } else {
    return athletes.some(athlete => 
      athlete.events.includes(event.name) &&
      athlete.gender === event.gender &&
      athlete.ageCategory === event.ageGroup
    );
  }
};