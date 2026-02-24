import React, { useState } from 'react';
import { Search, ChevronDown, ChevronUp, School } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { BibNumberDisplay } from '../BibNumberDisplay';

export function SchoolAthletesReport() {
  const { schools, athletes } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedSchool, setExpandedSchool] = useState<string | null>(null);
  const [sortField, setSortField] = useState<'name' | 'ageCategory' | 'gender'>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Group athletes by school
  const athletesBySchool = schools.map(school => {
    const schoolAthletes = athletes
      .filter(athlete => athlete.schoolId === school.id)
      .sort((a, b) => {
        const direction = sortDirection === 'asc' ? 1 : -1;
        
        if (sortField === 'name') {
          return a.name.localeCompare(b.name) * direction;
        } else if (sortField === 'ageCategory') {
          const ageCategoryOrder = { 'U9': 1, 'U11': 2, 'U13': 3, 'U15': 4, 'Open': 5 };
          return (ageCategoryOrder[a.ageCategory as keyof typeof ageCategoryOrder] - 
                 ageCategoryOrder[b.ageCategory as keyof typeof ageCategoryOrder]) * direction;
        } else if (sortField === 'gender') {
          return a.gender.localeCompare(b.gender) * direction;
        }
        return 0;
      });

    return {
      school,
      athletes: schoolAthletes
    };
  }).filter(group => {
    // Filter by search term
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    return (
      group.school.name.toLowerCase().includes(searchLower) ||
      group.athletes.some(athlete => 
        athlete.name.toLowerCase().includes(searchLower) ||
        athlete.ageCategory.toLowerCase().includes(searchLower)
      )
    );
  }).sort((a, b) => {
    // Sort schools by name
    return a.school.name.localeCompare(b.school.name);
  });

  const handleSort = (field: 'name' | 'ageCategory' | 'gender') => {
    if (field === sortField) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (field: typeof sortField) => {
    if (field !== sortField) return null;
    return sortDirection === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />;
  };

  if (athletesBySchool.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No schools or athletes found
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">Athletes by School</h3>
        <div className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search schools or athletes..."
            className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <Search className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {athletesBySchool.map(({ school, athletes }) => (
        <div key={school.id} className="bg-white rounded-lg shadow-md overflow-hidden">
          <div 
            className="bg-gray-50 p-4 flex justify-between items-center cursor-pointer"
            onClick={() => setExpandedSchool(expandedSchool === school.id ? null : school.id)}
          >
            <div className="flex items-center">
              <School className="w-5 h-5 text-blue-600 mr-2" />
              <h4 className="font-semibold text-gray-900">{school.name}</h4>
              <span className="ml-3 text-sm text-gray-500">({athletes.length} athletes)</span>
            </div>
            {expandedSchool === school.id ? (
              <ChevronUp className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            )}
          </div>

          {expandedSchool === school.id && (
            <div className="p-4">
              {athletes.length > 0 ? (
                <table className="min-w-full">
                  <thead>
                    <tr className="text-xs text-gray-500 uppercase border-b">
                      <th 
                        className="px-4 py-2 text-left cursor-pointer"
                        onClick={() => handleSort('name')}
                      >
                        <div className="flex items-center">
                          Name
                          {getSortIcon('name')}
                        </div>
                      </th>
                      <th className="px-4 py-2 text-left">Bib #</th>
                      <th 
                        className="px-4 py-2 text-left cursor-pointer"
                        onClick={() => handleSort('gender')}
                      >
                        <div className="flex items-center">
                          Gender
                          {getSortIcon('gender')}
                        </div>
                      </th>
                      <th 
                        className="px-4 py-2 text-left cursor-pointer"
                        onClick={() => handleSort('ageCategory')}
                      >
                        <div className="flex items-center">
                          Age Category
                          {getSortIcon('ageCategory')}
                        </div>
                      </th>
                      <th className="px-4 py-2 text-left">Events</th>
                    </tr>
                  </thead>
                  <tbody>
                    {athletes.map(athlete => (
                      <tr key={athlete.id} className="border-b last:border-b-0 hover:bg-gray-50">
                        <td className="px-4 py-3">{athlete.name}</td>
                        <td className="px-4 py-3">
                          <BibNumberDisplay bibNumber={athlete.bibNumber} />
                        </td>
                        <td className="px-4 py-3">{athlete.gender === 'M' ? 'Male' : 'Female'}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                            {athlete.ageCategory}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {athlete.events.map((event, idx) => (
                              <span 
                                key={idx} 
                                className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-800"
                              >
                                {event}
                              </span>
                            ))}
                            {athlete.events.length === 0 && (
                              <span className="text-gray-400 italic">No events</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center py-4 text-gray-500">
                  No athletes found for this school
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}