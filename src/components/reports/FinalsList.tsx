import { Medal } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { generateFinalsReport } from '../../utils/reportGenerators';
import { BibNumberDisplay } from '../BibNumberDisplay';

interface FinalsListProps {
  reportType: 'individual' | 'relay';
  filters: {
    ageGroup: string;
    gender: string;
    school: string;
    event: string;
  };
}

export function FinalsList({ reportType, filters }: FinalsListProps) {
  const { schools, athletes, trackEvents } = useData();
  const [heats] = useLocalStorage('heats', []);
  const [finalPositions] = useLocalStorage('finalPositions', {});

  const finalsData = generateFinalsReport(
    heats,
    trackEvents,
    athletes,
    schools,
    finalPositions,
    reportType
  );

  // Apply filters to the finals data
  const filteredFinalsData = finalsData.filter(event => {
    const parts = event.eventName.split(' - ');
    const gender = parts[0]; // 'Boys' or 'Girls'
    const ageGroup = parts.length > 1 ? parts[0].split(' ')[1] : ''; // Extract the age group

    if (filters.gender !== 'all' && 
        ((filters.gender === 'M' && gender !== 'Boys') || 
         (filters.gender === 'F' && gender !== 'Girls'))) {
      return false;
    }
    
    if (filters.ageGroup !== 'all' && !event.eventName.includes(filters.ageGroup)) {
      return false;
    }
    
    if (filters.event !== 'all' && !event.eventName.includes(filters.event)) {
      return false;
    }
    
    if (filters.school !== 'all') {
      return event.finalists.some(finalist => 
        finalist.school && 
        schools.find(s => s.id === filters.school)?.name === finalist.school
      );
    }
    
    return true;
  });

  if (filteredFinalsData.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No finals data available for the selected filters
      </div>
    );
  }

  const getMedalColor = (position: number) => {
    switch (position) {
      case 1: return 'text-yellow-500';
      case 2: return 'text-gray-400';
      case 3: return 'text-orange-500';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="space-y-6">
      {filteredFinalsData.map((event, index) => {
        const isDistanceEvent = event.eventName.includes('1200m') || event.eventName.includes('800m');
        
        return (
          <div key={`${event.eventName}-${index}`} className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold mb-4">{event.eventName}</h3>
            <table className="min-w-full">
              <thead>
                <tr>
                  {!isDistanceEvent && (
                    <th className="px-4 py-2 text-left">Lane</th>
                  )}
                  {reportType !== 'relay' && (
                    <th className="px-4 py-2 text-left">Bib #</th>
                  )}
                  <th className="px-4 py-2 text-left">{reportType === 'relay' ? 'School' : 'Name'}</th>
                  {reportType !== 'relay' && (
                    <th className="px-4 py-2 text-left">School</th>
                  )}
                  <th className="px-4 py-2 text-left">Position</th>
                </tr>
              </thead>
              <tbody>
                {event.finalists.map((finalist, i) => (
                  <tr key={`${event.eventName}-${i}`} className="border-t">
                    {!isDistanceEvent && (
                      <td className="px-4 py-2">{finalist.lane}</td>
                    )}
                    {reportType !== 'relay' && (
                      <td className="px-4 py-2">
                        <BibNumberDisplay bibNumber={finalist?.bibNumber} />
                      </td>
                    )}
                    <td className="px-4 py-2">{finalist?.name || '-'}</td>
                    {reportType !== 'relay' && (
                      <td className="px-4 py-2">{finalist?.school || '-'}</td>
                    )}
                    <td className="px-4 py-2">
                      {finalist?.position ? (
                        <span className="inline-flex items-center">
                          <span>{finalist.position}</span>
                          {typeof finalist.position === 'number' && finalist.position <= 3 && (
                            <Medal className={`w-4 h-4 ml-1 ${getMedalColor(finalist.position)}`} />
                          )}
                        </span>
                      ) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}