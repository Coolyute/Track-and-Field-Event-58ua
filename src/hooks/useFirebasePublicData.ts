import { useState, useEffect } from 'react';
import { collection, doc, onSnapshot, query } from 'firebase/firestore';
import { db } from '../firebase';

interface FirebasePublicData {
  schools: any[];
  athletes: any[];
  trackEvents: any[];
  heats: any[];
  finalPositions: Record<string, any>;
  finalTimes: Record<string, string>;
  heatTimes: Record<string, string>;
  measurements: Record<string, string>;
  relayEntries: Record<string, string[]>;
  meetName: string;
  straightFinals: Record<string, boolean>;
  schoolEventLaneHistory: Record<string, Record<string, number[]>>;
  loading: boolean;
  error: string | null;
}

export function useFirebasePublicData(): FirebasePublicData {
  const [data, setData] = useState<FirebasePublicData>({
    schools: [],
    athletes: [],
    trackEvents: [],
    heats: [],
    finalPositions: {},
    finalTimes: {},
    heatTimes: {},
    measurements: {},
    relayEntries: {},
    meetName: 'Track Meet',
    straightFinals: {},
    schoolEventLaneHistory: {},
    loading: true,
    error: null
  });

  useEffect(() => {
    const unsubscribers: (() => void)[] = [];
    let loadingCount = 0;
    const totalCollections = 12; // Number of data sources we're loading

    const updateLoadingState = () => {
      loadingCount++;
      if (loadingCount >= totalCollections) {
        setData(prev => ({ ...prev, loading: false }));
      }
    };

    const handleError = (error: Error, source: string) => {
      console.error(`Error fetching ${source} from Firebase:`, error);
      setData(prev => ({ 
        ...prev, 
        error: `Failed to load ${source}: ${error.message}`,
        loading: false 
      }));
    };

    try {
      // Listen to schools collection
      const schoolsQuery = query(collection(db, 'schools'));
      const unsubscribeSchools = onSnapshot(
        schoolsQuery,
        (snapshot) => {
          const schools = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setData(prev => ({ ...prev, schools }));
          updateLoadingState();
        },
        (error) => handleError(error, 'schools')
      );
      unsubscribers.push(unsubscribeSchools);

      // Listen to athletes collection
      const athletesQuery = query(collection(db, 'athletes'));
      const unsubscribeAthletes = onSnapshot(
        athletesQuery,
        (snapshot) => {
          const athletes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setData(prev => ({ ...prev, athletes }));
          updateLoadingState();
        },
        (error) => handleError(error, 'athletes')
      );
      unsubscribers.push(unsubscribeAthletes);

      // Listen to events collection
      const eventsQuery = query(collection(db, 'events'));
      const unsubscribeEvents = onSnapshot(
        eventsQuery,
        (snapshot) => {
          const trackEvents = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setData(prev => ({ ...prev, trackEvents }));
          updateLoadingState();
        },
        (error) => handleError(error, 'events')
      );
      unsubscribers.push(unsubscribeEvents);

      // Listen to heats collection
      const heatsQuery = query(collection(db, 'heats'));
      const unsubscribeHeats = onSnapshot(
        heatsQuery,
        (snapshot) => {
          const heats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setData(prev => ({ ...prev, heats }));
          updateLoadingState();
        },
        (error) => handleError(error, 'heats')
      );
      unsubscribers.push(unsubscribeHeats);

      // Listen to settings documents
      const unsubscribeMeetName = onSnapshot(
        doc(db, 'settings', 'meetName'),
        (doc) => {
          const meetName = doc.exists() ? doc.data()?.data?.value || doc.data()?.value || 'Track Meet' : 'Track Meet';
          setData(prev => ({ ...prev, meetName }));
          updateLoadingState();
        },
        (error) => handleError(error, 'meet name')
      );
      unsubscribers.push(unsubscribeMeetName);

      const unsubscribeStraightFinals = onSnapshot(
        doc(db, 'settings', 'straightFinals'),
        (doc) => {
          const straightFinals = doc.exists() ? doc.data()?.data || doc.data() || {} : {};
          setData(prev => ({ ...prev, straightFinals }));
          updateLoadingState();
        },
        (error) => handleError(error, 'straight finals')
      );
      unsubscribers.push(unsubscribeStraightFinals);

      const unsubscribeSchoolEventLaneHistory = onSnapshot(
        doc(db, 'settings', 'schoolEventLaneHistory'),
        (doc) => {
          const schoolEventLaneHistory = doc.exists() ? doc.data()?.data || doc.data() || {} : {};
          setData(prev => ({ ...prev, schoolEventLaneHistory }));
          updateLoadingState();
        },
        (error) => handleError(error, 'school event lane history')
      );
      unsubscribers.push(unsubscribeSchoolEventLaneHistory);

      // Listen to results documents
      const unsubscribeFinalPositions = onSnapshot(
        doc(db, 'results', 'finalPositions'),
        (doc) => {
          const finalPositions = doc.exists() ? doc.data()?.data || {} : {};
          setData(prev => ({ ...prev, finalPositions }));
          updateLoadingState();
        },
        (error) => handleError(error, 'final positions')
      );
      unsubscribers.push(unsubscribeFinalPositions);

      const unsubscribeFinalTimes = onSnapshot(
        doc(db, 'results', 'finalTimes'),
        (doc) => {
          const finalTimes = doc.exists() ? doc.data()?.data || {} : {};
          setData(prev => ({ ...prev, finalTimes }));
          updateLoadingState();
        },
        (error) => handleError(error, 'final times')
      );
      unsubscribers.push(unsubscribeFinalTimes);

      const unsubscribeHeatTimes = onSnapshot(
        doc(db, 'results', 'heatTimes'),
        (doc) => {
          const heatTimes = doc.exists() ? doc.data()?.data || {} : {};
          setData(prev => ({ ...prev, heatTimes }));
          updateLoadingState();
        },
        (error) => handleError(error, 'heat times')
      );
      unsubscribers.push(unsubscribeHeatTimes);

      const unsubscribeMeasurements = onSnapshot(
        doc(db, 'results', 'measurements'),
        (doc) => {
          const measurements = doc.exists() ? doc.data()?.data || {} : {};
          setData(prev => ({ ...prev, measurements }));
          updateLoadingState();
        },
        (error) => handleError(error, 'measurements')
      );
      unsubscribers.push(unsubscribeMeasurements);

      const unsubscribeRelayEntries = onSnapshot(
        doc(db, 'results', 'relayEntries'),
        (doc) => {
          const relayEntries = doc.exists() ? doc.data()?.data || {} : {};
          setData(prev => ({ ...prev, relayEntries }));
          updateLoadingState();
        },
        (error) => handleError(error, 'relay entries')
      );
      unsubscribers.push(unsubscribeRelayEntries);

    } catch (error) {
      handleError(error as Error, 'Firebase connection');
    }

    // Cleanup function
    return () => {
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, []);

  return data;
}