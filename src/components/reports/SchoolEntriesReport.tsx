import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { SchoolEntryCard } from './SchoolEntryCard';
import { sortEntries } from '../../utils/sortUtils';

export function SchoolEntriesReport() {
  const { schools, athletes, trackEvents, relayEntries } = useData();
  const [searchTerm, setSearchTerm] = useState('');

  // Get all entries grouped by school
  const schoolEntries = schools.map(school => {
    // Get individual entries
    const individualEntries = athletes
      .filter(athlete => athlete.schoolId === school.id)
      .flatMap(athlete => 
        athlete.events
          .filter(eventName => {
            const event = trackEvents.find(e => e.name === eventName);
            return event && event.type !== 'relay';
          })
          .map(eventName => ({
            type: 'individual' as const,
            athleteName: athlete.name,
            bibNumber: athlete.bibNumber,
            gender: athlete.gender,
            ageCategory: athlete.ageCategory,
            eventName
          }))
      );

    // Get relay entries
    const relayEntryList = trackEvents
      .filter(event => event.type === 'relay')
      .flatMap(event => {
        const hasEntry = (relayEntries as Record<string, string[]>)[event.id]?.includes(school.id);
        if (!hasEntry) return [];
        
        return [{
          type: 'relay' as const,
          gender: event.gender,
          ageGroup: event.ageGroup,
          eventName: event.name
        }];
      });

    return {
      schoolId: school.id,
      schoolName: school.name,
      entries: sortEntries([...individualEntries, ...relayEntryList])
    };
  });

  // Filter schools based on search term
  const filteredSchools = schoolEntries.filter(school => {
    const searchLower = searchTerm.toLowerCase();
    
    // Search in school name
    if (school.schoolName.toLowerCase().includes(searchLower)) return true;
    
    // Search in athlete names and events
    return school.entries.some(entry => 
      // Search in athlete name (for individual entries)
      ('athleteName' in entry && entry.athleteName.toLowerCase().includes(searchLower)) ||
      // Search in event name
      entry.eventName.toLowerCase().includes(searchLower)
    );
  });

  if (filteredSchools.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        {searchTerm ? 'No matches found for your search' : 'No entries found for any school'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="relative">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search schools, athletes, or events..."
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <Search className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" />
      </div>

      {/* School Entry Cards */}
      {filteredSchools.map(school => (
        <SchoolEntryCard
          key={school.schoolId}
          schoolName={school.schoolName}
          entries={school.entries}
        />
      ))}
    </div>
  );
}