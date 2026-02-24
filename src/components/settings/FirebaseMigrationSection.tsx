import React, { useState } from 'react';
import { Cloud, Upload, CheckCircle, AlertCircle, Database } from 'lucide-react';
import { migrateLocalStorageToFirebase, testFirebaseConnection, MigrationResult } from '../../utils/firebaseMigration';

export function FirebaseMigrationSection() {
  const [isLoading, setIsLoading] = useState(false);
  const [migrationResult, setMigrationResult] = useState<MigrationResult | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');

  const handleTestConnection = async () => {
    setConnectionStatus('testing');
    try {
      const isConnected = await testFirebaseConnection();
      setConnectionStatus(isConnected ? 'success' : 'failed');
    } catch (error) {
      setConnectionStatus('failed');
    }
  };

  const handleMigration = async () => {
    if (!window.confirm(
      'This will upload all your local data to Firebase Cloud Firestore. ' +
      'This operation will overwrite any existing data in the cloud. ' +
      'Are you sure you want to continue?'
    )) {
      return;
    }

    setIsLoading(true);
    setMigrationResult(null);

    try {
      const result = await migrateLocalStorageToFirebase();
      setMigrationResult(result);
    } catch (error) {
      setMigrationResult({
        success: false,
        message: `Migration failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: {
          schools: 0,
          athletes: 0,
          events: 0,
          heats: 0,
          settings: 0,
          results: 0
        }
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getConnectionStatusColor = () => {
    switch (connectionStatus) {
      case 'testing': return 'text-blue-600';
      case 'success': return 'text-green-600';
      case 'failed': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getConnectionStatusIcon = () => {
    switch (connectionStatus) {
      case 'testing': return <Database className="w-4 h-4 animate-spin" />;
      case 'success': return <CheckCircle className="w-4 h-4" />;
      case 'failed': return <AlertCircle className="w-4 h-4" />;
      default: return <Cloud className="w-4 h-4" />;
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Firebase Cloud Sync</h3>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
        Upload your local data to Firebase Cloud Firestore to enable public access from other devices.
      </p>

      {/* Connection Test */}
      <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className={`mr-3 ${getConnectionStatusColor()}`}>
              {getConnectionStatusIcon()}
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                Firebase Connection
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                {connectionStatus === 'idle' && 'Test your connection to Firebase'}
                {connectionStatus === 'testing' && 'Testing connection...'}
                {connectionStatus === 'success' && 'Connected successfully'}
                {connectionStatus === 'failed' && 'Connection failed'}
              </p>
            </div>
          </div>
          <button
            onClick={handleTestConnection}
            disabled={connectionStatus === 'testing'}
            className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            Test Connection
          </button>
        </div>
      </div>

      {/* Migration Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-lg font-medium text-gray-900 dark:text-white">
              Upload Data to Cloud
            </h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              This will upload all your local data to Firebase Firestore
            </p>
          </div>
          <button
            onClick={handleMigration}
            disabled={isLoading || connectionStatus !== 'success'}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Database className="w-5 h-5 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="w-5 h-5 mr-2" />
                Upload to Firebase
              </>
            )}
          </button>
        </div>

        {connectionStatus !== 'success' && (
          <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              Please test your Firebase connection before uploading data.
            </p>
          </div>
        )}

        {/* Migration Results */}
        {migrationResult && (
          <div className={`p-4 rounded-lg border ${
            migrationResult.success 
              ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' 
              : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
          }`}>
            <div className="flex items-start">
              {migrationResult.success ? (
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mr-3 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mr-3 flex-shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <h5 className={`font-medium ${
                  migrationResult.success 
                    ? 'text-green-800 dark:text-green-200' 
                    : 'text-red-800 dark:text-red-200'
                }`}>
                  {migrationResult.success ? 'Migration Successful!' : 'Migration Failed'}
                </h5>
                <p className={`text-sm mt-1 ${
                  migrationResult.success 
                    ? 'text-green-700 dark:text-green-300' 
                    : 'text-red-700 dark:text-red-300'
                }`}>
                  {migrationResult.message}
                </p>
                
                {migrationResult.success && (
                  <div className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                    <div className="bg-white dark:bg-gray-800 p-2 rounded">
                      <span className="font-medium">Schools:</span> {migrationResult.details.schools}
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-2 rounded">
                      <span className="font-medium">Athletes:</span> {migrationResult.details.athletes}
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-2 rounded">
                      <span className="font-medium">Events:</span> {migrationResult.details.events}
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-2 rounded">
                      <span className="font-medium">Heats:</span> {migrationResult.details.heats}
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-2 rounded">
                      <span className="font-medium">Settings:</span> {migrationResult.details.settings}
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-2 rounded">
                      <span className="font-medium">Results:</span> {migrationResult.details.results}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}