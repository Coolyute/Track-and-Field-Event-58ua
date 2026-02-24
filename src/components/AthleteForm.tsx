import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { Athlete } from '../types';
import { useData } from '../context/DataContext';
import { calculateAgeCategory } from '../utils/categoryUtils';
import { BibNumberDisplay } from './BibNumberDisplay';
import { assignBibNumber } from '../utils/bibNumberUtils';

interface AthleteFormProps {
  athlete?: Athlete;
  onSubmit: (athlete: Omit<Athlete, 'id'>) => void;
  onClose: () => void;
}

export function AthleteForm({ athlete, onSubmit, onClose }: AthleteFormProps) {
  const { schools, athletes } = useData();
  const [formData, setFormData] = useState({
    name: athlete?.name || '',
    dateOfBirth: athlete?.dateOfBirth || '',
    gender: athlete?.gender || 'M',
    schoolId: athlete?.schoolId || '',
    events: athlete?.events || [],
    ageCategory: athlete?.ageCategory || 'U13',
    personalBests: athlete?.personalBests || {},
    bibNumber: athlete?.bibNumber
  });

  const [manualAgeCategory, setManualAgeCategory] = useState(false);

  // Update age category when date of birth changes, unless manual override is active
  useEffect(() => {
    if (formData.dateOfBirth && !manualAgeCategory) {
      const calculatedCategory = calculateAgeCategory(formData.dateOfBirth);
      setFormData(prev => ({ ...prev, ageCategory: calculatedCategory }));
    }
  }, [formData.dateOfBirth, manualAgeCategory]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Find the school
    const school = schools.find(s => s.id === formData.schoolId);
    if (!school) {
      alert('Please select a school');
      return;
    }

    // If no bib number is set, assign one
    if (!formData.bibNumber) {
      const newBibNumber = assignBibNumber(formData as Athlete, school, athletes);
      if (!newBibNumber) {
        alert('No available bib numbers for this school');
        return;
      }
      formData.bibNumber = newBibNumber;
    }

    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div className="flex justify-between items-center p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {athlete ? 'Edit Athlete' : 'Add New Athlete'}
            </h2>
            {athlete?.bibNumber && (
              <div className="mt-2">
                <BibNumberDisplay bibNumber={athlete.bibNumber} />
              </div>
            )}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">School</label>
            <select
              value={formData.schoolId}
              onChange={(e) => setFormData({ ...formData, schoolId: e.target.value })}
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

          <div>
            <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
            <input
              type="date"
              value={formData.dateOfBirth}
              onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Gender</label>
            <select
              value={formData.gender}
              onChange={(e) => setFormData({ ...formData, gender: e.target.value as 'M' | 'F' })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              required
            >
              <option value="M">Male</option>
              <option value="F">Female</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">Age Category</label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={manualAgeCategory}
                  onChange={(e) => setManualAgeCategory(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 mr-2"
                />
                <span className="text-sm text-gray-600">Manual Override</span>
              </label>
            </div>
            {manualAgeCategory ? (
              <select
                value={formData.ageCategory}
                onChange={(e) => setFormData({ ...formData, ageCategory: e.target.value as 'U9' | 'U11' | 'U13' | 'U15' | 'Open' })}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              >
                <option value="U9">Under 9</option>
                <option value="U11">Under 11</option>
                <option value="U13">Under 13</option>
                <option value="U15">Under 15</option>
                <option value="Open">Open</option>
              </select>
            ) : (
              <div className="relative">
                <input
                  type="text"
                  value={formData.ageCategory}
                  className="mt-1 block w-full rounded-md border-gray-300 bg-gray-50 shadow-sm text-gray-500"
                  disabled
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                  <AlertCircle className="h-5 w-5 text-gray-400" />
                </div>
              </div>
            )}
            {!manualAgeCategory && (
              <p className="mt-1 text-sm text-gray-500">
                Age category is automatically calculated from date of birth
              </p>
            )}
          </div>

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
            >
              {athlete ? 'Save Changes' : 'Add Athlete'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}