import { useState } from 'react';
import { X, Search } from 'lucide-react';
import { Athlete, School } from '../types';
import { BibNumberDisplay } from './BibNumberDisplay';

interface AddAthleteModalProps {
  athletes: Athlete[];
  schools: School[];
  onClose: () => void;
  onAddAthlete: (athleteId: string) => void;
  isRelay?: boolean;
  heatId: string;
}

export function AddAthleteModal({
  athletes,
  schools,
  onClose,
  onAddAthlete,
  isRelay = false
}: AddAthleteModalProps) {
  const [searchTerm, setSearchTerm] = useState('');

  // Filter participants based on search term only
  const filteredItems = isRelay ? 
    schools.filter(school => 
      school.name.toLowerCase().includes(searchTerm.toLowerCase())
    ) :
    athletes.filter(athlete => 
      athlete.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md">
        <div className="flex justify-between items-center p-4 border-b dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Add {isRelay ? 'School' : 'Athlete'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4">
          <div className="relative mb-4">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={`Search ${isRelay ? 'schools' : 'athletes'}...`}
              className="w-full pl-10 pr-4 py-2 border dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              autoFocus
            />
            <Search className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" />
          </div>

          <div className="max-h-96 overflow-y-auto">
            {filteredItems.length > 0 ? (
              filteredItems.map((item) => {
                if (isRelay) {
                  const school = item as School;
                  return (
                    <div
                      key={school.id}
                      className="flex justify-between items-center p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg cursor-pointer"
                      onClick={() => {
                        onAddAthlete(school.id);
                        onClose();
                      }}
                    >
                      <div className="font-medium text-gray-900 dark:text-white">{school.name}</div>
                    </div>
                  );
                } else {
                  const athlete = item as Athlete;
                  const school = schools.find(s => s.id === athlete.schoolId);
                  return (
                    <div
                      key={athlete.id}
                      className="flex justify-between items-center p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg cursor-pointer"
                      onClick={() => {
                        onAddAthlete(athlete.id);
                        onClose();
                      }}
                    >
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white">{athlete.name}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {school?.name} • {athlete.gender} {athlete.ageCategory}
                        </div>
                      </div>
                      <div>
                        <BibNumberDisplay bibNumber={athlete.bibNumber} />
                      </div>
                    </div>
                  );
                }
              })
            ) : (
              <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                No {isRelay ? 'schools' : 'athletes'} found
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}