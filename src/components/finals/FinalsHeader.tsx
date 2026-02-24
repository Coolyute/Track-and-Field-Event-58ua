import { useData } from '../../context/DataContext';
import { isDistanceEvent } from '../../utils/eventValidation';

interface FinalsHeaderProps {
  eventName?: string;
}

export function FinalsHeader({ eventName }: FinalsHeaderProps) {
  const { trackEvents } = useData();
  const event = trackEvents.find(e => e.name === eventName);
  const isDistance = eventName ? isDistanceEvent(eventName) : false;
  const isField = event?.type === 'field';
  const maxPosition = (isDistance || isField) ? 12 : 8;

  const displayName = event 
    ? `${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} - ${event.name}`
    : eventName;

  return (
    <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white px-4 py-3 rounded-lg shadow-lg">
      <h2 className="text-xl font-bold">{displayName}</h2>
      <p className="text-blue-100 mt-1 text-xs">
        {isField ? (
          'Use number keys to set measurements, arrow keys to navigate, Delete/Backspace to clear'
        ) : (
          `Use number keys (1-${maxPosition}) to set positions, arrow keys to navigate, Delete/Backspace to clear`
        )}
      </p>
    </div>
  );
}