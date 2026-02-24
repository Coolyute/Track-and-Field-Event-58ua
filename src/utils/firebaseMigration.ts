import { 
  collection, 
  doc, 
  setDoc, 
  writeBatch, 
  deleteDoc,
  getDocs,
  query
} from 'firebase/firestore';
import { db } from '../firebase';

export interface MigrationResult {
  success: boolean;
  message: string;
  details: {
    schools: number;
    athletes: number;
    events: number;
    heats: number;
    settings: number;
    results: number;
  };
}

// Helper function to get data from localStorage
const getLocalStorageData = (key: string): any => {
  try {
    const data = localStorage.getItem(key);
    if (!data) return null;
    
    // Try to parse as JSON first
    try {
      return JSON.parse(data);
    } catch {
      // If JSON parsing fails, return the raw string value
      return data;
    }
  } catch (error) {
    console.error(`Error parsing localStorage data for ${key}:`, error);
    return null;
  }
};

// Helper function to clear a Firestore collection
const clearCollection = async (collectionName: string): Promise<void> => {
  const q = query(collection(db, collectionName));
  const querySnapshot = await getDocs(q);
  const batch = writeBatch(db);
  
  querySnapshot.forEach((doc) => {
    batch.delete(doc.ref);
  });
  
  if (!querySnapshot.empty) {
    await batch.commit();
  }
};

// Helper function to clear all documents in a specific collection path
const clearDocuments = async (collectionPath: string, documentIds: string[]): Promise<void> => {
  const batch = writeBatch(db);
  
  documentIds.forEach(docId => {
    const docRef = doc(db, collectionPath, docId);
    batch.delete(docRef);
  });
  
  if (documentIds.length > 0) {
    await batch.commit();
  }
};
// Upload array data to a Firestore collection
const uploadArrayToCollection = async (
  collectionName: string, 
  data: any[]
): Promise<number> => {
  if (!data || !Array.isArray(data) || data.length === 0) {
    return 0;
  }

  // Clear existing collection first
  await clearCollection(collectionName);

  // Use batch writes for efficiency
  const batch = writeBatch(db);
  
  data.forEach((item) => {
    if (item.id) {
      const docRef = doc(collection(db, collectionName), item.id);
      batch.set(docRef, item);
    }
  });
  
  await batch.commit();
  return data.length;
};

// Upload object data (like finalPositions, relayEntries) to Firestore
const uploadObjectToDocument = async (
  collectionName: string,
  documentId: string,
  data: any
): Promise<number> => {
  const docRef = doc(collection(db, collectionName), documentId);
  
  if (!data || typeof data !== 'object' || Object.keys(data).length === 0) {
    // If data is empty, delete the document instead of creating an empty one
    try {
      await deleteDoc(docRef);
    } catch (error) {
      // Document might not exist, which is fine
      console.log(`Document ${documentId} doesn't exist, skipping deletion`);
    }
    return 0;
  }

  await setDoc(docRef, { data, lastUpdated: new Date().toISOString() });
  return 1;
};

// Main migration function
export const migrateLocalStorageToFirebase = async (): Promise<MigrationResult> => {
  try {
    const result: MigrationResult = {
      success: false,
      message: '',
      details: {
        schools: 0,
        athletes: 0,
        events: 0,
        heats: 0,
        settings: 0,
        results: 0
      }
    };

    console.log('Starting migration to Firebase...');

    // First, clear all existing data in Firebase
    console.log('Clearing existing Firebase data...');
    
    // Clear collections
    await clearCollection('schools');
    await clearCollection('athletes');
    await clearCollection('events');
    await clearCollection('heats');
    
    // Clear settings documents
    await clearDocuments('settings', ['meetName', 'straightFinals', 'schoolEventLaneHistory']);
    
    // Clear results documents
    await clearDocuments('results', ['finalPositions', 'finalTimes', 'heatTimes', 'measurements', 'relayEntries']);
    
    console.log('Existing data cleared, uploading new data...');
    // 1. Migrate Schools
    const schools = getLocalStorageData('schools');
    result.details.schools = await uploadArrayToCollection('schools', schools);

    // 2. Migrate Athletes
    const athletes = getLocalStorageData('athletes');
    result.details.athletes = await uploadArrayToCollection('athletes', athletes);

    // 3. Migrate Track Events
    const trackEvents = getLocalStorageData('trackEvents');
    result.details.events = await uploadArrayToCollection('events', trackEvents);

    // 4. Migrate Heats
    const heats = getLocalStorageData('heats');
    result.details.heats = await uploadArrayToCollection('heats', heats);

    // 5. Migrate Settings and Configuration
    let settingsCount = 0;
    
    // Meet name
    const meetName = getLocalStorageData('meetName');
    if (meetName) {
      await uploadObjectToDocument('settings', 'meetName', { value: meetName });
      settingsCount++;
    }

    // Straight finals configuration
    const straightFinals = getLocalStorageData('straightFinals');
    if (straightFinals) {
      await uploadObjectToDocument('settings', 'straightFinals', straightFinals);
      settingsCount++;
    }

    // School event lane history
    const schoolEventLaneHistory = getLocalStorageData('schoolEventLaneHistory');
    if (schoolEventLaneHistory) {
      await uploadObjectToDocument('settings', 'schoolEventLaneHistory', schoolEventLaneHistory);
      settingsCount++;
    }

    result.details.settings = settingsCount;

    // 6. Migrate Results Data
    let resultsCount = 0;

    // Final positions
    const finalPositions = getLocalStorageData('finalPositions');
    if (finalPositions) {
      await uploadObjectToDocument('results', 'finalPositions', finalPositions);
      resultsCount++;
    }

    // Final times
    const finalTimes = getLocalStorageData('finalTimes');
    if (finalTimes) {
      await uploadObjectToDocument('results', 'finalTimes', finalTimes);
      resultsCount++;
    }

    // Heat times
    const heatTimes = getLocalStorageData('heatTimes');
    if (heatTimes) {
      await uploadObjectToDocument('results', 'heatTimes', heatTimes);
      resultsCount++;
    }

    // Measurements (for field events)
    const measurements = getLocalStorageData('measurements');
    if (measurements) {
      await uploadObjectToDocument('results', 'measurements', measurements);
      resultsCount++;
    }

    // Relay entries
    const relayEntries = getLocalStorageData('relayEntries');
    if (relayEntries) {
      await uploadObjectToDocument('results', 'relayEntries', relayEntries);
      resultsCount++;
    }

    result.details.results = resultsCount;

    result.success = true;
    result.message = 'Migration completed successfully! All existing Firebase data was cleared and replaced with your local data.';
    
    console.log('Migration completed:', result);
    return result;

  } catch (error) {
    console.error('Migration failed:', error);
    return {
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
    };
  }
};

// Function to test Firebase connection
export const testFirebaseConnection = async (): Promise<boolean> => {
  try {
    // Try to read from any existing collection to test connection
    // This is a read-only test that won't require write permissions
    const testCollection = collection(db, 'schools');
    await getDocs(query(testCollection));
    
    return true;
  } catch (error) {
    console.error('Firebase connection test failed:', error);
    return false;
  }
};