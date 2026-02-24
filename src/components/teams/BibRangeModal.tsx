import React, { useState } from 'react';
import { School } from '../../types';

interface BibRangeModalProps {
  school: School;
  onSave: (school: School) => void;
  onClose: () => void;
}

export function BibRangeModal({ school, onSave, onClose }: BibRangeModalProps) {
  const [useRange, setUseRange] = useState(!!school.bibNumberRange);
  const [range, setRange] = useState({
    start: school.bibNumberRange?.start || '',
    end: school.bibNumberRange?.end || ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (useRange) {
      const start = parseInt(range.start.toString());
      const end = parseInt(range.end.toString());

      if (isNaN(start) || isNaN(end)) {
        alert('Please enter valid numbers');
        return;
      }

      if (start > end) {
        alert('Start number must be less than end number');
        return;
      }

      onSave({
        ...school,
        bibNumberRange: { start, end }
      });
    } else {
      // Clear the bib number range
      const { bibNumberRange, ...schoolWithoutRange } = school;
      onSave(schoolWithoutRange);
    }
  };

  const handleChange = (field: 'start' | 'end', value: string) => {
    // Only allow numbers and empty string
    if (value === '' || /^\d+$/.test(value)) {
      setRange(prev => ({ ...prev, [field]: value }));
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h3 className="text-xl font-semibold mb-4">Bib Number Settings</h3>
        <p className="text-sm text-gray-600 mb-4">
          Configure bib number assignment for {school.name}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center space-x-2 mb-4">
            <input
              type="checkbox"
              id="useRange"
              checked={useRange}
              onChange={(e) => setUseRange(e.target.checked)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="useRange" className="text-sm font-medium text-gray-700">
              Use team-specific bib number range
            </label>
          </div>

          {useRange && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700">Start Number</label>
                <input
                  type="text"
                  value={range.start}
                  onChange={(e) => handleChange('start', e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  required
                  pattern="\d*"
                  inputMode="numeric"
                  placeholder="Enter start number"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">End Number</label>
                <input
                  type="text"
                  value={range.end}
                  onChange={(e) => handleChange('end', e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  required
                  pattern="\d*"
                  inputMode="numeric"
                  placeholder="Enter end number"
                />
              </div>
            </>
          )}

          {!useRange && (
            <p className="text-sm text-gray-600 bg-blue-50 p-4 rounded-lg">
              Athletes from this team will be assigned the next available bib number from the global sequence.
            </p>
          )}

          <div className="flex justify-end space-x-3 mt-6">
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
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}