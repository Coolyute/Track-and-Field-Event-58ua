import React, { useRef } from 'react';
import { Download, Upload, Database } from 'lucide-react';
import { downloadBackup, validateBackup, restoreLocalStorageData } from '../../utils/backupUtils';

export function BackupRestoreSection() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleBackup = () => {
    downloadBackup();
  };

  const handleRestore = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const backupData = JSON.parse(e.target?.result as string);
        
        if (!validateBackup(backupData)) {
          throw new Error('Invalid backup file format');
        }

        // Restore all localStorage data
        restoreLocalStorageData(backupData.localStorage);

        // Reload the page to refresh all data
        window.location.reload();
      } catch (error) {
        alert('Error restoring data. Please check the backup file format.');
        console.error('Restore error:', error);
      }
    };
    reader.readAsText(file);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
      <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Backup & Restore</h3>
      <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-900/50 rounded-lg">
        <div className="flex items-start">
          <Database className="w-6 h-6 text-blue-500 dark:text-blue-400 mr-4 flex-shrink-0 mt-1" />
          <div>
            <h4 className="text-lg font-medium text-blue-800 dark:text-blue-200">Data Management</h4>
            <p className="text-sm text-blue-600 dark:text-blue-300 mt-1">
              Backup your data to a file or restore from a previous backup
            </p>
          </div>
        </div>
        <div className="flex space-x-4">
          <button
            onClick={handleBackup}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Download className="w-5 h-5 mr-2" />
            Backup Data
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleRestore}
            accept=".json"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <Upload className="w-5 h-5 mr-2" />
            Restore Data
          </button>
        </div>
      </div>
    </div>
  );
}