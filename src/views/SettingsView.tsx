import React from 'react';
import { AlertTriangle, Trash2, RefreshCw, Sun, Moon } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useTheme } from '../context/ThemeContext';
import { BackupRestoreSection } from '../components/settings/BackupRestoreSection';
import { FirebaseMigrationSection } from '../components/settings/FirebaseMigrationSection';
import { Heat, Athlete } from '../types';

export function SettingsView() {
  const { 
    schools, 
    setSchools, 
    athletes, 
    setAthletes, 
    meets, 
    setMeets, 
    trackEvents, 
    setTrackEvents,
    heats,
    setHeats,
    relayEntries,
    setRelayEntries
  } = useData();
  const { theme, toggleTheme } = useTheme();

  const handleClearAllData = () => {
    if (window.confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
      setSchools([]);
      setAthletes([]);
      setMeets([]);
      setTrackEvents([]);
      setHeats([]);
      setRelayEntries({} as Record<string, string[]>);
      localStorage.clear();
      localStorage.setItem('meetName', '');
      window.location.reload();
    }
  };

  const handleClearTeams = () => {
    if (window.confirm('Are you sure you want to clear all teams? This will also remove related athletes and entries.')) {
      setSchools([]);
      setAthletes([]);
      setRelayEntries({} as Record<string, string[]>);
      alert('All teams and related data have been cleared successfully.');
    }
  };

  const handleClearAthletes = () => {
    if (window.confirm('Are you sure you want to clear all athletes and their entries?')) {
      setAthletes([]);
      alert('All athletes and their entries have been cleared successfully.');
    }
  };

  const handleClearEvents = () => {
    if (window.confirm('Are you sure you want to clear all events? This will also clear related meets and heats.')) {
      setTrackEvents([]);
      setMeets([]);
      setHeats([]);
      setRelayEntries({} as Record<string, string[]>);
      alert('All events and related data have been cleared successfully.');
    }
  };

  const handleClearHeatsResults = () => {
    if (window.confirm('Are you sure you want to clear all heats results? This will remove all heat positions and times but keep the lane assignments.')) {
      // Create a new array of heats with positions cleared
      const updatedHeats = heats.map((heat) => ({
        ...heat,
        lanes: heat.lanes.map(lane => ({
          ...lane,
          position: undefined
        }))
      }));
      
      setHeats(updatedHeats);
      
      // Clear heat times
      localStorage.removeItem('heatTimes');
      
      alert('All heats results have been cleared successfully.');
    }
  };

  const handleClearFinalsResults = () => {
    if (window.confirm('Are you sure you want to clear all finals results? This will remove all final positions and times but keep the lane assignments.')) {
      localStorage.removeItem('finalPositions');
      localStorage.removeItem('finalTimes');
      alert('All finals results have been cleared successfully.');
    }
  };

  const handleResetGeneratedHeats = () => {
    if (window.confirm('Are you sure you want to reset all generated heats? This will remove all heats and their lane assignments but keep the entries.')) {
      setHeats([]);
      localStorage.removeItem('straightFinals');
      localStorage.removeItem('heatTimes');
      localStorage.removeItem('finalTimes');
      alert('All generated heats have been reset successfully.');
    }
  };

  const handleClearEntries = () => {
    if (window.confirm('Are you sure you want to clear all event entries? Athletes will remain but their event registrations will be removed.')) {
      // Create a new array of athletes with events cleared
      const updatedAthletes = athletes.map((athlete) => ({
        ...athlete,
        events: []
      }));
      
      setAthletes(updatedAthletes);
      setRelayEntries({} as Record<string, string[]>);
      alert('All event entries have been cleared successfully.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b px-4 py-2">
        <h2 className="text-lg font-bold text-gray-900">Settings</h2>
        <p className="text-xs text-gray-600">Manage application data and preferences</p>
      </div>

      <div className="max-w-4xl mx-auto p-3 space-y-3">
        {/* Theme Settings */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-3">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Appearance</h3>
          <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="flex items-center">
              {theme === 'dark' ? (
                <Moon className="w-5 h-5 text-gray-500 dark:text-gray-400 mr-3" />
              ) : (
                <Sun className="w-5 h-5 text-yellow-500 mr-3" />
              )}
              <div>
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">Theme</h4>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Switch between light and dark mode
                </p>
              </div>
            </div>
            <button
              onClick={toggleTheme}
              className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
            </button>
          </div>
        </div>

        <BackupRestoreSection />

        <FirebaseMigrationSection />

        {/* Data Management */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-3">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Data Management</h3>

          <div className="space-y-3">
            <div className="bg-red-50 dark:bg-red-900/50 border border-red-200 dark:border-red-800 rounded-lg p-3">
              <div className="flex items-start">
                <AlertTriangle className="w-5 h-5 text-red-500 dark:text-red-400 mr-3 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-red-800 dark:text-red-200">Danger Zone</h4>
                  <p className="text-xs text-red-600 dark:text-red-300 mt-0.5">
                    These actions cannot be undone. Please be certain before proceeding.
                  </p>
                </div>
              </div>

              <div className="mt-3 space-y-2">
                <button
                  onClick={handleClearAllData}
                  className="w-full flex items-center justify-center px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear All Data
                </button>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <button
                    onClick={handleClearTeams}
                    className="flex items-center justify-center px-3 py-2 bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-200 rounded-lg hover:bg-red-200 dark:hover:bg-red-700 text-sm"
                  >
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Clear Teams
                  </button>

                  <button
                    onClick={handleClearAthletes}
                    className="flex items-center justify-center px-3 py-2 bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-200 rounded-lg hover:bg-red-200 dark:hover:bg-red-700 text-sm"
                  >
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Clear Athletes
                  </button>

                  <button
                    onClick={handleClearEvents}
                    className="flex items-center justify-center px-3 py-2 bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-200 rounded-lg hover:bg-red-200 dark:hover:bg-red-700 text-sm"
                  >
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Clear Events
                  </button>

                  <button
                    onClick={handleResetGeneratedHeats}
                    className="flex items-center justify-center px-3 py-2 bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-200 rounded-lg hover:bg-red-200 dark:hover:bg-red-700 text-sm"
                  >
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Reset Generated Heats
                  </button>

                  <button
                    onClick={handleClearHeatsResults}
                    className="flex items-center justify-center px-3 py-2 bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-200 rounded-lg hover:bg-red-200 dark:hover:bg-red-700 text-sm"
                  >
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Clear Heats Results
                  </button>

                  <button
                    onClick={handleClearFinalsResults}
                    className="flex items-center justify-center px-3 py-2 bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-200 rounded-lg hover:bg-red-200 dark:hover:bg-red-700 text-sm"
                  >
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Clear Finals Results
                  </button>

                  <button
                    onClick={handleClearEntries}
                    className="flex items-center justify-center px-3 py-2 bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-200 rounded-lg hover:bg-red-200 dark:hover:bg-red-700 text-sm"
                  >
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Clear Entries
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}