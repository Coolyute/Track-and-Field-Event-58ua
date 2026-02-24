import React from 'react';
import { Filter } from 'lucide-react';
import { School, TrackEvent } from '../../types';

interface Filters {
  ageGroup: string;
  gender: string;
  school: string;
  event: string;
}

interface ReportFiltersProps {
  filters: Filters;
  onFilterChange: (filters: Filters) => void;
  schools: School[];
  trackEvents: TrackEvent[];
}

export function ReportFilters({ filters, onFilterChange, schools, trackEvents }: ReportFiltersProps) {
  return (
    <div className="mb-4">
      <div className="flex items-center mb-2">
        <Filter className="w-4 h-4 mr-1 text-gray-500" />
        <h3 className="text-sm font-medium text-gray-700">Filters</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
        <div>
          <select
            value={filters.ageGroup}
            onChange={(e) => onFilterChange({ ...filters, ageGroup: e.target.value })}
            className="w-full px-3 py-1.5 text-sm rounded-md border-gray-300 bg-white text-gray-900 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          >
            <option value="all">All Age Groups</option>
            <option value="U9">Under 9</option>
            <option value="U11">Under 11</option>
            <option value="U13">Under 13</option>
            <option value="U15">Under 15</option>
            <option value="Open">Open</option>
          </select>
        </div>
        <div>
          <select
            value={filters.gender}
            onChange={(e) => onFilterChange({ ...filters, gender: e.target.value })}
            className="w-full px-3 py-1.5 text-sm rounded-md border-gray-300 bg-white text-gray-900 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          >
            <option value="all">All Genders</option>
            <option value="M">Boys</option>
            <option value="F">Girls</option>
          </select>
        </div>
        <div>
          <select
            value={filters.school}
            onChange={(e) => onFilterChange({ ...filters, school: e.target.value })}
            className="w-full px-3 py-1.5 text-sm rounded-md border-gray-300 bg-white text-gray-900 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          >
            <option value="all">All Schools</option>
            {schools.map(school => (
              <option key={school.id} value={school.id}>{school.name}</option>
            ))}
          </select>
        </div>
        <div>
          <select
            value={filters.event}
            onChange={(e) => onFilterChange({ ...filters, event: e.target.value })}
            className="w-full px-3 py-1.5 text-sm rounded-md border-gray-300 bg-white text-gray-900 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          >
            <option value="all">All Events</option>
            {trackEvents.map(event => (
              <option key={event.id} value={event.name}>{event.name}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}