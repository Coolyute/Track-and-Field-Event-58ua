import { BackupData } from '../types/backup';

// Get all data from localStorage
const getAllLocalStorageData = (): Record<string, any> => {
  const data: Record<string, any> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key) {
      try {
        data[key] = JSON.parse(localStorage.getItem(key) || '');
      } catch {
        // If JSON.parse fails, store the raw value
        data[key] = localStorage.getItem(key);
      }
    }
  }
  return data;
};

// Restore all data to localStorage
export const restoreLocalStorageData = (data: Record<string, any>) => {
  // Clear existing localStorage
  localStorage.clear();
  
  // Restore all items
  Object.entries(data).forEach(([key, value]) => {
    try {
      // Handle both JSON and string values
      if (typeof value === 'string') {
        localStorage.setItem(key, value);
      } else {
        localStorage.setItem(key, JSON.stringify(value));
      }
    } catch (error) {
      console.error(`Error restoring ${key}:`, error);
    }
  });
};

const createBackup = (): string => {
  const backupData = {
    localStorage: getAllLocalStorageData(),
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  };
  return JSON.stringify(backupData, null, 2);
};

export const validateBackup = (data: any): boolean => {
  return (
    data &&
    typeof data.localStorage === 'object' &&
    typeof data.timestamp === 'string' &&
    typeof data.version === 'string'
  );
};

export const downloadBackup = () => {
  const backup = createBackup();
  const blob = new Blob([backup], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `trackmaster-backup-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};