import { School, Athlete, TrackEvent, Heat } from '../types';

export interface BackupData {
  schools: School[];
  athletes: Athlete[];
  trackEvents: TrackEvent[];
  heats: Heat[];
  relayEntries: Record<string, string[]>;
  finalPositions: Record<string, number>;
  timestamp?: string;
  version?: string;
}