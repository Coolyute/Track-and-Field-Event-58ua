import React, { useState, useEffect } from 'react';
import { Users, Download, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { importRegistrationSubmissions, checkPendingSubmissions, ImportResult } from '../../utils/registrationSubmissionImporter';
import { useData } from '../../context/DataContext';

export function RegistrationSubmissionSection() {
  const { 
    schools, 
    setSchools, 
    athletes, 
    setAthletes, 
    trackEvents, 
    setTrackEvents, 
    relayEntries, 
    setRelayEntries 
  } = useData();
  
  const [isLoading, setIsLoading] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [pendingSubmissions, setPendingSubmissions] = useState({
    hasPendingSubmissions: false,
    athleteCount: 0,
    entryCount: 0,
    relayEntryCount: 0
  });
  const [checkingSubmissions, setCheckingSubmissions] = useState(false);

  // Check for pending submissions on component mount
  useEffect(() => {
    checkForPendingSubmissions();
  }, []);

  const checkForPendingSubmissions = async () => {
    setCheckingSubmissions(true);
    try {
      const pending = await checkPendingSubmissions();
      setPendingSubmissions(pending);
    } catch (error) {
      console.error('Error checking pending submissions:', error);
    } finally {
      setCheckingSubmissions(false);
    }
  };

  const handleImportSubmissions = async () => {
    if (!window.confirm(
      'This will import all pending registration submissions into your local data. ' +
      'The submissions will be processed and then removed from the pending queue. ' +
      'Are you sure you want to continue?'
    )) {
      return;
    }

    setIsLoading(true);
    setImportResult(null);

    try {
      const {
        updatedSchools,
        updatedAthletes,
        updatedTrackEvents,
        updatedRelayEntries,
        result
      } = await importRegistrationSubmissions(
        schools,
        athletes,
        trackEvents,
        relayEntries
      );

      // Update local storage with imported data
      setSchools(updatedSchools);
      setAthletes(updatedAthletes);
      setTrackEvents(updatedTrackEvents);
      setRelayEntries(updatedRelayEntries);

      setImportResult(result);

      // Refresh pending submissions count
      await checkForPendingSubmissions();

    } catch (error) {
      setImportResult({
        success: false,
        message: `Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: {
          athletesProcessed: 0,
          entriesProcessed: 0,
          entriesRejected: 0,
          newSchools: 0,
          newEvents: 0,
          newAthletes: 0,
          updatedAthletes: 0,
          skippedAlreadyImported: 0,
          reImportedWithChanges: 0
        }
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
      <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Registration Submissions</h3>
      
      {/* Pending Submissions Status */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/50 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-start">
            <Users className="w-6 h-6 text-blue-500 dark:text-blue-400 mr-4 flex-shrink-0 mt-1" />
            <div>
              <h4 className="text-lg font-medium text-blue-800 dark:text-blue-200">
                Pending Registration Submissions
              </h4>
              <p className="text-sm text-blue-600 dark:text-blue-300 mt-1">
                {checkingSubmissions ? (
                  'Checking for new submissions...'
                ) : (pendingSubmissions.hasPendingSubmissions) ? (
                  <>
                    {pendingSubmissions.athleteCount > 0 && (
                      <span>{pendingSubmissions.athleteCount} athletes with {pendingSubmissions.entryCount} individual entries</span>
                    )}
                    {pendingSubmissions.athleteCount > 0 && pendingSubmissions.relayEntryCount > 0 && <span> and </span>}
                    {pendingSubmissions.relayEntryCount > 0 && (
                      <span>{pendingSubmissions.relayEntryCount} relay entries</span>
                    )}
                    <span> waiting to be imported</span>
                  </>
                ) : (
                  'No pending submissions found'
                )}
              </p>
            </div>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={checkForPendingSubmissions}
              disabled={checkingSubmissions}
              className="flex items-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${checkingSubmissions ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={handleImportSubmissions}
              disabled={isLoading || !pendingSubmissions.hasPendingSubmissions}
              className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Download className="w-5 h-5 mr-2" />
                  Import Submissions
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Import Results */}
      {importResult && (
        <div className={`p-4 rounded-lg border ${
          importResult.success 
            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' 
            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
        }`}>
          <div className="flex items-start">
            {importResult.success ? (
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mr-3 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mr-3 flex-shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <h5 className={`font-medium ${
                importResult.success 
                  ? 'text-green-800 dark:text-green-200' 
                  : 'text-red-800 dark:text-red-200'
              }`}>
                {importResult.success ? 'Import Successful!' : 'Import Failed'}
              </h5>
              <p className={`text-sm mt-1 ${
                importResult.success 
                  ? 'text-green-700 dark:text-green-300' 
                  : 'text-red-700 dark:text-red-300'
              }`}>
                {importResult.message}
              </p>
              
              {importResult.success && (
                <div className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                  <div className="bg-white dark:bg-gray-800 p-2 rounded">
                    <span className="font-medium">Athletes Processed:</span> {importResult.details.athletesProcessed}
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-2 rounded">
                    <span className="font-medium">Entries Processed:</span> {importResult.details.entriesProcessed}
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-2 rounded">
                    <span className="font-medium">New Athletes:</span> {importResult.details.newAthletes}
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-2 rounded">
                    <span className="font-medium">Updated Athletes:</span> {importResult.details.updatedAthletes}
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-2 rounded">
                    <span className="font-medium">New Schools:</span> {importResult.details.newSchools}
                  </div>
                  <div className="bg-white dark:bg-gray-800 p-2 rounded">
                    <span className="font-medium">New Events:</span> {importResult.details.newEvents}
                  </div>
                  {importResult.details.skippedAlreadyImported > 0 && (
                    <div className="bg-white dark:bg-gray-800 p-2 rounded">
                      <span className="font-medium">Skipped (Already Imported):</span> {importResult.details.skippedAlreadyImported}
                    </div>
                  )}
                  {importResult.details.reImportedWithChanges > 0 && (
                    <div className="bg-white dark:bg-gray-800 p-2 rounded">
                      <span className="font-medium">Re-Imported with Changes:</span> {importResult.details.reImportedWithChanges}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Information Box */}
      <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          <strong>How it works:</strong> Coaches and teams submit athlete entries through a separate registration form. 
          Those submissions are stored in Firebase and can be imported here. After importing, 
          the submissions are automatically removed from the queue to prevent duplicate imports.
        </p>
      </div>
    </div>
  );
}