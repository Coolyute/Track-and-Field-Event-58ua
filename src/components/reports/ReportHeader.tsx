import React from 'react';
import { Printer } from 'lucide-react';

interface ReportOption {
  value: string;
  label: string;
}

interface ReportHeaderProps {
  selectedReport: string;
  onReportChange: (report: string) => void;
  onPrint: () => void;
  reportOptions: ReportOption[];
}

export function ReportHeader({ selectedReport, onReportChange, onPrint, reportOptions }: ReportHeaderProps) {
  return (
    <div className="flex justify-between items-center mb-4 screen-only">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Reports</h2>
        <p className="text-sm text-gray-600">Generate and print event reports</p>
      </div>

      <div className="flex space-x-2">
        <select
          value={selectedReport}
          onChange={(e) => onReportChange(e.target.value)}
          className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {reportOptions.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <button
          onClick={onPrint}
          className="flex items-center px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Printer className="w-4 h-4 mr-1" />
          Print Report
        </button>
      </div>
    </div>
  );
}