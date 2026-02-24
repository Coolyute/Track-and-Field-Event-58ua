import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { isEligibleForEvent, isDistanceEvent } from '../../utils/eventValidation';
import { ensureBibNumberConsistency } from '../../utils/athleteUtils';
import { Athlete } from '../../types';

interface EntryFormProps {
  entry?: { athleteId: string; eventName: string } | null;
  onSubmit: (entry: { athleteId: string; eventId: string }) => void;
  onClose: () => void;
  activeTab: 'individual' | 'relay';
}

export function EntryForm({ entry, onSubmit, onClose, activeTab }: EntryFormProps) {
  const { athletes, schools, trackEvents, setAthletes } = useData();
  const [selectedSchool, setSelectedSchool] = useState('');
  const [formData, setFormData] = useState({
    athleteId: entry?.athleteId || '',
    eventId: trackEvents.find(e => e.name === entry?.eventName)?.id || ''
  });

  // Filter events based on the active tab
  const filteredEvents = trackEvents.filter(event => 
    activeTab === 'relay' ? event.type === 'relay' : event.type !== 'relay'
  );

  const selectedEvent = trackEvents.find(e => e.id === formData.eventId);

  // Filter athletes based on selected school, event requirements, and age eligibility
  const eligibleAthletes = athletes.filter(athlete => {
    if (!selectedEvent || athlete.schoolId !== selectedSchool) return false;
    
    // Check gender match
    if (athlete.gender !== selectedEvent.gender) return false;

    // For distance events, show athletes regardless of age category
    if (isDistanceEvent(selectedEvent.name)) {
      // For distance events, prefer showing Open category athletes if they exist
      if (athlete.ageCategory === 'Open') return true;
      
      // Only show non-Open athletes if there's no Open version of this athlete
      const hasOpenVersion = athletes.some(a => 
        a.name === athlete.name && 
        a.schoolId === athlete.schoolId && 
        a.gender === athlete.gender && 
        a.ageCategory === 'Open'
      );
      
      return !hasOpenVersion;
    }

    // Check age eligibility for regular events
    return isEligibleForEvent(
      athlete.ageCategory,
      selectedEvent.ageGroup,
      selectedEvent.name
    );
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (activeTab === 'relay') {
      onSubmit({
        athleteId: selectedSchool,
        eventId: formData.eventId
      });
      return;
    }

    // Validate athlete eligibility before submitting
    const athlete = athletes.find(a => a.id === formData.athleteId);
    const event = trackEvents.find(e => e.id === formData.eventId);
    
    if (!athlete || !event) return;

    // For distance events, we need to handle the Open category specially
    if (isDistanceEvent(event.name)) {
      // Check if there's already an Open category version of this athlete
      let openAthlete = athletes.find(a => 
        a.name === athlete.name && 
        a.schoolId === athlete.schoolId && 
        a.gender === athlete.gender && 
        a.ageCategory === 'Open'
      );

      if (openAthlete) {
        // Use the existing Open athlete
        onSubmit({
          athleteId: openAthlete.id,
          eventId: formData.eventId
        });
      } else {
        // Create a new Open category athlete
        const newOpenAthlete: Athlete = {
          ...athlete,
          id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}-open`,
          ageCategory: 'Open',
          events: []
        };
        
        // Add the new athlete to the state
        const updatedAthletes = [...athletes, newOpenAthlete];
        const consistentAthletes = ensureBibNumberConsistency(updatedAthletes);
        setAthletes(consistentAthletes);
        
        // Submit with the new athlete ID
        onSubmit({
          athleteId: newOpenAthlete.id,
          eventId: formData.eventId
        });
      }
      return;
    }

    // For regular events, check eligibility
    if (!isEligibleForEvent(athlete.ageCategory, event.ageGroup, event.name)) {
      alert(`This athlete is not eligible for the ${event.name} event based on their age category.`);
      return;
    }

    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">
            {entry ? 'Edit Event Entry' : `Add ${activeTab === 'relay' ? 'Relay' : 'Individual'} Entry`}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Event</label>
            <select
              value={formData.eventId}
              onChange={(e) => {
                setFormData({ ...formData, eventId: e.target.value, athleteId: '' });
                setSelectedSchool('');
              }}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              required
            >
              <option value="">Select an event</option>
              {filteredEvents.map((event) => (
                <option key={event.id} value={event.id}>
                  {`${event.gender === 'M' ? 'Boys' : 'Girls'} ${event.ageGroup} - ${event.name}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">School</label>
            <select
              value={selectedSchool}
              onChange={(e) => {
                setSelectedSchool(e.target.value);
                if (activeTab === 'relay') {
                  setFormData(prev => ({ ...prev, athleteId: e.target.value }));
                } else {
                  setFormData(prev => ({ ...prev, athleteId: '' }));
                }
              }}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              required
            >
              <option value="">Select a school</option>
              {schools.map((school) => (
                <option key={school.id} value={school.id}>
                  {school.name}
                </option>
              ))}
            </select>
          </div>

          {activeTab === 'individual' && selectedSchool && (
            <div>
              <label className="block text-sm font-medium text-gray-700">Athlete</label>
              <select
                value={formData.athleteId}
                onChange={(e) => setFormData(prev => ({ ...prev, athleteId: e.target.value }))}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                required
              >
                <option value="">Select an athlete</option>
                {eligibleAthletes.map((athlete) => (
                  <option key={athlete.id} value={athlete.id}>
                    {athlete.name} ({athlete.ageCategory})
                  </option>
                ))}
              </select>
              {eligibleAthletes.length === 0 && selectedSchool && (
                <p className="mt-2 text-sm text-red-600">
                  No eligible athletes found for this event
                </p>
              )}
            </div>
          )}

          <div className="pt-4 flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              disabled={!selectedSchool || (activeTab === 'individual' && !formData.athleteId)}
            >
              {entry ? 'Save Changes' : 'Add Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}