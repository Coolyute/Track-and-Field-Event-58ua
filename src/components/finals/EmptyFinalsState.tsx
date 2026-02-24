import { Trophy } from 'lucide-react';

export function EmptyFinalsState() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-gray-500">
      <Trophy className="w-12 h-12 mb-4" />
      <p>Select an event to view finals</p>
    </div>
  );
}