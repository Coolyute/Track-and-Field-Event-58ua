import { collection, getDocs, writeBatch, query, where, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { School, Athlete, TrackEvent, RelayEntriesMap, AgeCategory } from '../types';
import { assignBibNumber } from './bibNumberUtils';
import { calculateAgeCategory } from './categoryUtils';
import { isDistanceEvent, isEligibleForEvent } from './eventValidation';
import { ensureBibNumberConsistency } from './athleteUtils';

interface SubmittedAthlete {
  id: string; // Firestore document ID
  coachName: string;
  schoolId: string;
  name: string;
  dateOfBirth: string;
  gender: 'M' | 'F';
  submittedAt: any; // Firebase timestamp
  imported?: boolean;
  importedAt?: any;
  lastModifiedAt?: any;
  originalImportId?: string; // Links to the athlete ID in main interface
}

interface SubmittedEntry {
  id: string; // Firestore document ID
  athleteId: string; // Refers to CoachSubmittedAthlete.id
  eventId: string;
  gender?: string; // For relay entries
  ageGroup?: string; // For relay entries
  isRelay?: boolean; // Flag to identify relay entries
  submittedAt: any; // Firebase timestamp
  imported?: boolean;
  importedAt?: any;
  lastModifiedAt?: any;
}

export interface ImportResult {
  success: boolean;
  message: string;
  details: {
    athletesProcessed: number;
    entriesProcessed: number;
    entriesRejected: number;
    newSchools: number;
    newEvents: number;
    newAthletes: number;
    updatedAthletes: number;
    skippedAlreadyImported: number;
    reImportedWithChanges: number;
  };
}

export async function importRegistrationSubmissions(
  currentSchools: School[],
  currentAthletes: Athlete[],
  currentTrackEvents: TrackEvent[],
  currentRelayEntries: RelayEntriesMap
): Promise<{
  updatedSchools: School[];
  updatedAthletes: Athlete[];
  updatedTrackEvents: TrackEvent[];
  updatedRelayEntries: RelayEntriesMap;
  result: ImportResult;
}> {
  const updatedSchools = [...currentSchools];
  const updatedAthletes = [...currentAthletes];
  const updatedTrackEvents = [...currentTrackEvents];
  const updatedRelayEntries = { ...currentRelayEntries };

  const result: ImportResult = {
    success: false,
    message: '',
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
  };

  try {
    // 1. Fetch all registration submissions
    const submittedAthletesSnapshot = await getDocs(collection(db, 'coachSubmissions_athletes'));
    const submittedEntriesSnapshot = await getDocs(collection(db, 'coachSubmissions_entries'));

    const submittedAthletes: SubmittedAthlete[] = submittedAthletesSnapshot.docs.map(d => ({
      id: d.id,
      ...d.data()
    } as SubmittedAthlete));
    
    const submittedEntries: SubmittedEntry[] = submittedEntriesSnapshot.docs.map(d => ({
      id: d.id,
      ...d.data()
    } as SubmittedEntry));

    // Separate individual and relay entries
    const individualEntries = submittedEntries.filter(entry => !entry.isRelay);
    const relayEntries = submittedEntries.filter(entry => entry.isRelay);

    // If no submissions, return early
    if (submittedAthletes.length === 0 && submittedEntries.length === 0) {
      result.success = true;
      result.message = 'No new registration submissions found.';
      return {
        updatedSchools,
        updatedAthletes,
        updatedTrackEvents,
        updatedRelayEntries,
        result
      };
    }

    // 2. Create lookup maps for existing local data
    const localSchoolsMap = new Map(updatedSchools.map(s => [s.name.toLowerCase(), s]));
    const localAthletesMap = new Map(updatedAthletes.map(a => [
      `${a.name.toLowerCase()}-${a.dateOfBirth}-${a.gender}-${a.schoolId}`, a
    ]));

    // Create lookup map for submitted entries by athlete ID
    const submittedEntriesByAthleteId = individualEntries.reduce((acc, entry) => {
      if (!acc[entry.athleteId]) {
        acc[entry.athleteId] = [];
      }
      acc[entry.athleteId].push(entry);
      return acc;
    }, {} as Record<string, SubmittedEntry[]>);

    // Create a map to track entries per school per event (for 2-athlete limit)
    const entriesPerSchoolPerEvent = new Map<string, number>();

    // Pre-populate the map with existing entries from local athletes
    for (const athlete of updatedAthletes) {
      for (const eventName of athlete.events) {
        const key = `${athlete.schoolId}|${athlete.gender}|${athlete.ageCategory}|${eventName}`;
        entriesPerSchoolPerEvent.set(key, (entriesPerSchoolPerEvent.get(key) || 0) + 1);
      }
    }

    const batch = writeBatch(db);

    // 3. Process each submitted athlete
    for (const submittedAthlete of submittedAthletes) {
      // Check if this athlete was already imported and hasn't been modified
      const wasImported = submittedAthlete.imported === true;
      const importedAt = submittedAthlete.importedAt;
      const lastModified = submittedAthlete.lastModifiedAt;

      // Determine if this is a re-import with changes
      let hasChanges = false;
      if (wasImported && importedAt && lastModified) {
        const importTime = importedAt.toDate ? importedAt.toDate().getTime() : new Date(importedAt).getTime();
        const modifiedTime = lastModified.toDate ? lastModified.toDate().getTime() : new Date(lastModified).getTime();
        hasChanges = modifiedTime > importTime;
      }

      // Skip if already imported and no changes
      if (wasImported && !hasChanges) {
        result.details.skippedAlreadyImported++;
        continue;
      }

      result.details.athletesProcessed++;
      if (wasImported && hasChanges) {
        result.details.reImportedWithChanges++;
      }

      // Find or create school (schoolId is actually the school name from the form)
      const schoolName = submittedAthlete.schoolId; // This is actually the school name
      let school = localSchoolsMap.get(schoolName.toLowerCase());

      if (!school) {
        // Create new school
        school = {
          id: `school-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
          name: schoolName
        };
        updatedSchools.push(school);
        localSchoolsMap.set(schoolName.toLowerCase(), school);
        result.details.newSchools++;
      }

      // Calculate age category from date of birth
      const ageCategory = calculateAgeCategory(submittedAthlete.dateOfBirth) as AgeCategory;

      // Check if athlete already exists in local data (either by link or by matching fields)
      let existingAthleteInLocal: Athlete | undefined;

      // First try to find by originalImportId if this is a re-import
      if (submittedAthlete.originalImportId) {
        existingAthleteInLocal = updatedAthletes.find(a => a.id === submittedAthlete.originalImportId);
      }

      // Fallback to matching by name, DOB, gender, and school
      if (!existingAthleteInLocal) {
        const athleteKey = `${submittedAthlete.name.toLowerCase()}-${submittedAthlete.dateOfBirth}-${submittedAthlete.gender}-${school.id}`;
        existingAthleteInLocal = localAthletesMap.get(athleteKey);
      }

      let athleteToUpdate: Athlete;

      if (existingAthleteInLocal) {
        // Update existing athlete with only changed fields
        if (hasChanges) {
          // Update basic info if changed
          if (existingAthleteInLocal.name !== submittedAthlete.name) {
            existingAthleteInLocal.name = submittedAthlete.name;
          }
          if (existingAthleteInLocal.dateOfBirth !== submittedAthlete.dateOfBirth) {
            existingAthleteInLocal.dateOfBirth = submittedAthlete.dateOfBirth;
            existingAthleteInLocal.ageCategory = ageCategory;
          }
          if (existingAthleteInLocal.gender !== submittedAthlete.gender) {
            existingAthleteInLocal.gender = submittedAthlete.gender;
          }
        }
        athleteToUpdate = existingAthleteInLocal;
        result.details.updatedAthletes++;
      } else {
        // Create new athlete
        const newAthlete: Athlete = {
          id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
          name: submittedAthlete.name,
          dateOfBirth: submittedAthlete.dateOfBirth,
          gender: submittedAthlete.gender,
          ageCategory: ageCategory,
          schoolId: school.id,
          events: [],
          personalBests: {},
        };

        // Assign bib number
        const assignedBib = assignBibNumber(newAthlete, school, updatedAthletes);
        if (assignedBib) {
          newAthlete.bibNumber = assignedBib;
        }

        updatedAthletes.push(newAthlete);
        athleteToUpdate = newAthlete;
        const newAthleteKey = `${newAthlete.name.toLowerCase()}-${newAthlete.dateOfBirth}-${newAthlete.gender}-${school.id}`;
        localAthletesMap.set(newAthleteKey, newAthlete);
        result.details.newAthletes++;
      }

      // 4. Process entries for this athlete with smart merging
      const entriesForThisAthlete = submittedEntriesByAthleteId[submittedAthlete.id] || [];

      // For re-imports with changes, we need to intelligently merge events
      // Get current submitted event names for this athlete
      const submittedEventNames = entriesForThisAthlete.map(e => e.eventId);

      // If this is a re-import, we need to sync the event list
      if (hasChanges && existingAthleteInLocal) {
        // Remove events that are no longer in the submission
        athleteToUpdate.events = athleteToUpdate.events.filter(eventName => {
          // Keep the event if it's still in the submission or was manually added by admin
          return submittedEventNames.includes(eventName);
        });
      }

      for (const entry of entriesForThisAthlete) {
        // Find or create event (eventId is actually the event name from the form)
        const eventName = entry.eventId; // This is actually the event name like "200m"

        // Determine the correct age group for the event - distance events are always Open
        const eventAgeGroup = isDistanceEvent(eventName) ||
                             eventName.includes('Jump') ||
                             eventName.includes('Shot') ||
                             eventName.includes('CBT') ? 'Open' : ageCategory;

        // Check if this school already has 2 athletes for this event
        const entryKey = `${school.id}|${submittedAthlete.gender}|${eventAgeGroup}|${eventName}`;
        const currentCount = entriesPerSchoolPerEvent.get(entryKey) || 0;

        console.log(`[IMPORT] ${submittedAthlete.name} (${ageCategory}/${submittedAthlete.gender}): ${eventName} -> eventAgeGroup=${eventAgeGroup}, key=${entryKey}, count=${currentCount}`);

        if (currentCount >= 2) {
          // Skip this entry - reject it
          console.log(`[REJECT] ${submittedAthlete.name} in ${eventName} - limit reached`);
          result.details.entriesRejected++;
          continue;
        }

        result.details.entriesProcessed++;
        
        let event = updatedTrackEvents.find(e => 
          e.name === eventName &&
          e.gender === submittedAthlete.gender &&
          e.ageGroup === eventAgeGroup
        );
        
        if (!event) {
          // Create new event
          event = {
            id: `event-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
            name: eventName,
            type: isDistanceEvent(eventName) ? 'track' : 
                  eventName.includes('Jump') || eventName.includes('Shot') || eventName.includes('CBT') ? 'field' : 
                  eventName.includes('Relay') ? 'relay' : 'track',
            gender: submittedAthlete.gender,
            ageGroup: eventAgeGroup
          };
          updatedTrackEvents.push(event);
          result.details.newEvents++;
        }

        // Skip processing if this is a relay event (handled separately)
        if (event.type === 'relay') {
          if (!updatedRelayEntries[event.id]) {
            updatedRelayEntries[event.id] = [];
          }
          if (!updatedRelayEntries[event.id].includes(school.id)) {
            updatedRelayEntries[event.id].push(school.id);
          }
          continue; // Skip to next entry
        }

        // Handle individual events
        // For distance/field events, we need to work with Open category athletes
        if (isDistanceEvent(eventName) ||
            eventName.includes('Jump') ||
            eventName.includes('Shot') ||
            eventName.includes('CBT')) {

          // Find or create an Open category version of this athlete
          let openAthleteVersion = updatedAthletes.find(a =>
            a.name === athleteToUpdate.name &&
            a.schoolId === athleteToUpdate.schoolId &&
            a.gender === athleteToUpdate.gender &&
            a.ageCategory === 'Open'
          );

          if (!openAthleteVersion) {
            const newOpenAthlete: Athlete = {
              ...athleteToUpdate,
              id: `${athleteToUpdate.id}-open`,
              ageCategory: 'Open',
              events: [event.name],
            };

            // Assign same bib number as the original athlete
            newOpenAthlete.bibNumber = athleteToUpdate.bibNumber;

            updatedAthletes.push(newOpenAthlete);
            result.details.newAthletes++;
          } else {
            if (!openAthleteVersion.events.includes(event.name)) {
              openAthleteVersion.events.push(event.name);
            }
          }
        } else {
          // For regular events, add to the original athlete
          if (!athleteToUpdate.events.includes(event.name)) {
            athleteToUpdate.events.push(event.name);
          }
        }

        // Increment the counter for this school-event combination
        entriesPerSchoolPerEvent.set(entryKey, currentCount + 1);
      }

      // Mark athlete as imported instead of deleting
      batch.update(doc(db, 'coachSubmissions_athletes', submittedAthlete.id), {
        imported: true,
        importedAt: serverTimestamp(),
        originalImportId: athleteToUpdate.id
      });
    }

    // Process relay entries
    for (const relayEntry of relayEntries) {
      result.details.entriesProcessed++;

      // Find or create school (athleteId contains the school name for relay entries)
      const schoolName = relayEntry.athleteId; // For relay entries, athleteId is the school name
      let school = localSchoolsMap.get(schoolName.toLowerCase());
      
      if (!school) {
        // Create new school
        school = {
          id: `school-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
          name: schoolName
        };
        updatedSchools.push(school);
        localSchoolsMap.set(schoolName.toLowerCase(), school);
        result.details.newSchools++;
      }

      // Find or create relay event
      const eventName = relayEntry.eventId; // This is the event name like "4x100m Relay"
      const gender = relayEntry.gender || 'M';
      const ageGroup = relayEntry.ageGroup || 'U9';
      
      let event = updatedTrackEvents.find(e => 
        e.name === eventName &&
        e.gender === gender &&
        e.ageGroup === ageGroup &&
        e.type === 'relay'
      );
      
      if (!event) {
        // Create new relay event
        event = {
          id: `event-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
          name: eventName,
          type: 'relay',
          gender: gender as 'M' | 'F',
          ageGroup: ageGroup as AgeCategory
        };
        updatedTrackEvents.push(event);
        result.details.newEvents++;
      }

      // Add school to relay entries
      if (!updatedRelayEntries[event.id]) {
        updatedRelayEntries[event.id] = [];
      }
      if (!updatedRelayEntries[event.id].includes(school.id)) {
        updatedRelayEntries[event.id].push(school.id);
      }
    }

    // Mark all submitted entry documents as imported instead of deleting
    for (const entry of submittedEntries) {
      batch.update(doc(db, 'coachSubmissions_entries', entry.id), {
        imported: true,
        importedAt: serverTimestamp()
      });
    }

    // 5. Ensure bib number consistency across all athlete variants
    const finalAthletes = ensureBibNumberConsistency(updatedAthletes);

    // 6. Commit the batch to clear processed submissions from Firebase
    if (submittedAthletes.length > 0 || submittedEntries.length > 0) {
      await batch.commit();
    }

    result.success = true;
    let message = `Successfully processed ${result.details.athletesProcessed} athletes with ${individualEntries.length} individual entries and ${relayEntries.length} relay entries. `;
    message += `Added ${result.details.newAthletes} new athletes and updated ${result.details.updatedAthletes} existing athletes.`;

    if (result.details.skippedAlreadyImported > 0) {
      message += ` Skipped ${result.details.skippedAlreadyImported} already imported without changes.`;
    }
    if (result.details.reImportedWithChanges > 0) {
      message += ` Re-imported ${result.details.reImportedWithChanges} with coach updates.`;
    }

    result.message = message;

    return {
      updatedSchools,
      updatedAthletes: finalAthletes,
      updatedTrackEvents,
      updatedRelayEntries,
      result
    };

  } catch (error) {
    console.error('Error importing registration submissions:', error);
    result.success = false;
    result.message = `Failed to import registration submissions: ${error instanceof Error ? error.message : 'Unknown error'}`;
    
    return {
      updatedSchools,
      updatedAthletes,
      updatedTrackEvents,
      updatedRelayEntries,
      result
    };
  }
}

// Function to check if there are pending coach submissions
export async function checkPendingSubmissions(): Promise<{
  hasPendingSubmissions: boolean;
  athleteCount: number;
  entryCount: number;
  relayEntryCount: number;
}> {
  try {
    const submittedAthletesSnapshot = await getDocs(collection(db, 'coachSubmissions_athletes'));
    const submittedEntriesSnapshot = await getDocs(collection(db, 'coachSubmissions_entries'));

    // Count relay entries (entries with isRelay: true)
    const relayEntries = submittedEntriesSnapshot.docs.filter(doc => doc.data().isRelay === true);
    const individualEntries = submittedEntriesSnapshot.docs.filter(doc => doc.data().isRelay !== true);

    return {
      hasPendingSubmissions: submittedAthletesSnapshot.size > 0 || submittedEntriesSnapshot.size > 0,
      athleteCount: submittedAthletesSnapshot.size,
      entryCount: individualEntries.length,
      relayEntryCount: relayEntries.length
    };
  } catch (error) {
    console.error('Error checking pending submissions:', error);
    return {
      hasPendingSubmissions: false,
      athleteCount: 0,
      entryCount: 0,
      relayEntryCount: 0
    };
  }
}