interface EventTypeToggleProps {
  reportType: 'individual' | 'relay';
  onTypeChange: (type: 'individual' | 'relay') => void;
}

export function EventTypeToggle({ reportType, onTypeChange }: EventTypeToggleProps) {
  return (
    <div className="mb-3">
      <div className="flex space-x-2">
        <button
          onClick={() => onTypeChange('individual')}
          className={`flex-1 px-3 py-1.5 text-sm font-medium rounded-lg ${
            reportType === 'individual'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
          }`}
        >
          Individual Events
        </button>
        <button
          onClick={() => onTypeChange('relay')}
          className={`flex-1 px-3 py-1.5 text-sm font-medium rounded-lg ${
            reportType === 'relay'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
          }`}
        >
          Relay Events
        </button>
      </div>
    </div>
  );
}