import React, { createContext, useContext, ReactNode } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { School, Athlete, Meet, TrackEvent, Heat, RelayEntriesMap } from '../types';

interface DataContextType {
  schools: School[];
  setSchools: (schools: School[]) => void;
  athletes: Athlete[];
  setAthletes: (athletes: Athlete[]) => void;
  meets: Meet[];
  setMeets: (meets: Meet[]) => void;
  trackEvents: TrackEvent[];
  setTrackEvents: (events: TrackEvent[]) => void;
  heats: Heat[];
  setHeats: (heats: Heat[]) => void;
  relayEntries: RelayEntriesMap;
  setRelayEntries: (entries: RelayEntriesMap) => void;
  meetName: string;
  setMeetName: (name: string) => void;
  schoolEventLaneHistory: Record<string, Record<string, number[]>>;
  setSchoolEventLaneHistory: (history: Record<string, Record<string, number[]>>) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

interface DataProviderProps {
  children: ReactNode;
}

export const DataProvider: React.FC<DataProviderProps> = ({ children }) => {
  const [schools, setSchools] = useLocalStorage<School[]>('schools', []);
  const [athletes, setAthletes] = useLocalStorage<Athlete[]>('athletes', []);
  const [meets, setMeets] = useLocalStorage<Meet[]>('meets', []);
  const [trackEvents, setTrackEvents] = useLocalStorage<TrackEvent[]>('trackEvents', []);
  const [heats, setHeats] = useLocalStorage<Heat[]>('heats', []);
  const [relayEntries, setRelayEntries] = useLocalStorage<RelayEntriesMap>('relayEntries', {});
  const [meetName, setMeetName] = useLocalStorage<string>('meetName', 'Track & Field Meet');
  const [schoolEventLaneHistory, setSchoolEventLaneHistory] = useLocalStorage<Record<string, Record<string, number[]>>>('schoolEventLaneHistory', {});

  const value: DataContextType = {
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
    setRelayEntries,
    meetName,
    setMeetName,
    schoolEventLaneHistory,
    setSchoolEventLaneHistory,
  };

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = (): DataContextType => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};