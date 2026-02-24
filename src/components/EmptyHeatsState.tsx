import { Users, AlertCircle, UserPlus } from 'lucide-react';

interface EmptyHeatsStateProps {
  isStraightFinal?: boolean;
  eventName?: string;
  hasNoEntries?: boolean;
  onAddAthlete?: () => void;
}

export function EmptyHeatsState({ 
  isStraightFinal, 
  eventName,
  hasNoEntries,
  onAddAthlete 
}: EmptyHeatsStateProps) {
  if (isStraightFinal && eventName) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400 p-8">
        <AlertCircle className="w-12 h-12 mb-4 text-orange-500" />
        <div className="text-center space-y-2">
          <p className="font-semibold text-lg text-gray-700 dark:text-gray-300">
            {eventName} - Straight Final
          </p>
          <p>
            {eventName.includes('1200m') || eventName.includes('800m')
              ? 'This is a distance event and will be run as a straight final.'
              : 'This is a field event and will be conducted as a straight final.'}
            <br />
            Please check the Finals tab to view all entries.
          </p>
        </div>
      </div>
    );
  }

  if (hasNoEntries && onAddAthlete) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400 p-8">
        <Users className="w-12 h-12 mb-4" />
        <p className="text-center mb-6">No entries available for this event</p>
        <button
          onClick={onAddAthlete}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <UserPlus className="w-4 h-4 mr-2" />
          Add Athletes
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400">
      <Users className="w-12 h-12 mb-4" />
      <p>Select an event and generate heats to get started</p>
    </div>
  );
}