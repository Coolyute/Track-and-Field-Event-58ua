// Add bibNumber to School interface
export interface School {
  id: string;
  name: string;
  bibNumberRange?: {
    start: number;
    end: number;
  };
}

// Define AgeCategory as a union type
export type AgeCategory = 'U9' | 'U11' | 'U13' | 'U15' | 'Open';

// Add bibNumber to Athlete interface
export interface Athlete {
  id: string;
  name: string;
  dateOfBirth: string;
  ageCategory: AgeCategory;
  schoolId: string;
  events: string[];
  personalBests: Record<string, number>;
  gender: 'M' | 'F';
  bibNumber?: number;
}

// Add TrackEvent interface
export interface TrackEvent {
  id: string;
  name: string;
  type: 'track' | 'field' | 'relay';
  gender: 'M' | 'F';
  ageGroup: 'U9' | 'U11' | 'U13' | 'U15' | 'Open';
  relayType?: 'medley' | '4x100';
}

// Add Meet interface
export interface Meet {
  id: string;
  name: string;
  date: string;
  location: string;
}

// Add Heat interface
export interface Heat {
  id: string;
  eventId: string;
  heatNumber: number;
  lanes: Array<{
    lane: number;
    athleteId: string;
    position?: number | 'DNS' | 'DNF' | 'DQ';
    time?: string;
  }>;
  isFinals?: boolean;
  isDistanceEvent?: boolean;
  status?: string;
}

// Add RelayTeam interface
export interface RelayTeam {
  id: string;
  schoolId: string;
  eventId: string;
  athletes: string[]; // IDs of athletes in the relay team
}

// Define RelayEntriesMap type for relay entries
export type RelayEntriesMap = Record<string, string[]>;

// Define TabType
export type TabType = 'dashboard' | 'teams' | 'events' | 'athletes' | 'entries' | 'heats' | 'finals' | 'reports' | 'submissions' | 'settings' | 'public-results';

// Add interfaces for dynamic indexing
export interface IndexableRecord<T> {
  [key: string]: T;
}

export interface PointsMap {
  [key: number]: number;
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
  6: number;
  7: number;
  8: number;
}

export interface ResultParticipant {
  athleteId: string;
  name: string;
  school?: string;
  bibNumber?: number;
  position?: number | 'DNS' | 'DNF' | 'DQ';
  lane?: number;
  time?: string;
  measurement?: string;
}

export interface Finalist extends ResultParticipant {
  finalLane: number;
  finalPosition?: number | 'DNS' | 'DNF' | 'DQ';
}

export interface PublicEventEntry {
  athleteId: string;
  name: string;
  school?: string;
  bibNumber?: number;
}