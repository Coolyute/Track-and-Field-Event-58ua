import React, { useState } from 'react';
import { ReportHeader } from '../components/reports/ReportHeader';
import { EventTypeToggle } from '../components/reports/EventTypeToggle';
import { ReportFilters } from '../components/reports/ReportFilters';
import { HeatsReport } from '../components/reports/HeatsReport';
import { FinalsList } from '../components/reports/FinalsList';
import { SchoolFinalistsReport } from '../components/reports/SchoolFinalistsReport';
import { TeamPointsReport } from '../components/reports/TeamPointsReport';
import { SchoolEntriesReport } from '../components/reports/SchoolEntriesReport';
import { SchoolAthletesReport } from '../components/reports/SchoolAthletesReport';
import { FinalsReport } from '../components/reports/FinalsReport';
import { TopAthletesReport } from '../components/reports/TopAthletesReport';
import { useData } from '../context/DataContext';
import { printReport } from '../utils/printUtils';

type ReportType = 'heats' | 'finals' | 'finalsReport' | 'schoolFinalists' | 'teamPoints' | 'schoolEntries' | 'schoolAthletes' | 'topAthletes';

export function ReportsView() {
  const { schools, trackEvents } = useData();
  const [selectedReport, setSelectedReport] = useState<ReportType>('heats');
  const [reportType, setReportType] = useState<'individual' | 'relay'>('individual');
  const [filters, setFilters] = useState({
    ageGroup: 'all',
    gender: 'all',
    school: 'all',
    event: 'all'
  });

  const handlePrint = () => {
    const reportContent = document.getElementById('report-content');
    if (reportContent) {
      // Print the content directly without adding a title
      printReport(reportContent.innerHTML);
    }
  };

  const renderReport = () => {
    switch (selectedReport) {
      case 'heats':
        return <HeatsReport reportType={reportType} filters={filters} />;
      case 'finals':
        return <FinalsList reportType={reportType} filters={filters} />;
      case 'finalsReport':
        return <FinalsReport />;
      case 'schoolFinalists':
        return <SchoolFinalistsReport />;
      case 'teamPoints':
        return <TeamPointsReport />;
      case 'schoolEntries':
        return <SchoolEntriesReport />;
      case 'schoolAthletes':
        return <SchoolAthletesReport />;
      case 'topAthletes':
        return <TopAthletesReport />;
      default:
        return null;
    }
  };

  return (
    <div className="p-6">
      <ReportHeader 
        selectedReport={selectedReport}
        onReportChange={(report) => {
          setSelectedReport(report as ReportType);
          // Reset filters when switching to a new report
          if (report !== selectedReport) {
            setFilters({
              ageGroup: 'all',
              gender: 'all',
              school: 'all',
              event: 'all'
            });
          }
        }}
        onPrint={handlePrint}
        reportOptions={[
          { value: 'heats', label: 'Heats Report' },
          { value: 'finalsReport', label: 'Finals Report' },
          { value: 'finals', label: 'Finals List' },
          { value: 'topAthletes', label: 'Top Athletes' },
          { value: 'schoolFinalists', label: 'Team Finalists' },
          { value: 'schoolEntries', label: 'Team Entries' },
          { value: 'schoolAthletes', label: 'Team Athletes' },
          { value: 'teamPoints', label: 'Team Points' },
        ]}
      />

      {(selectedReport === 'heats' || selectedReport === 'finals') && (
        <>
          <EventTypeToggle reportType={reportType} onTypeChange={setReportType} />
          <ReportFilters
            filters={filters}
            onFilterChange={setFilters}
            schools={schools}
            trackEvents={trackEvents}
          />
        </>
      )}

      <div id="report-content" className="mt-8">
        {renderReport()}
      </div>
    </div>
  );
}