import { forwardRef, ChangeEvent } from 'react';
import { findMatchingSchool } from '../../utils/schoolUtils';
import { parseAgeCategory } from '../../utils/categoryUtils';
import { formatExcelDate } from '../../utils/dateUtils';
import { parseEvents } from '../../utils/eventUtils';
import { parseGender, isValidGender } from '../../utils/genderUtils';
import { readExcelFile } from '../../utils/excelUtils';
import { isDistanceEvent } from '../../utils/eventValidation';
import { ensureBibNumberConsistency } from '../../utils/athleteUtils';

interface EntryImporterProps {
  activeTab: 'individual' | 'relay';
  athletes: any[];
  schools: any[];
  trackEvents: any[];
  relayEntries: Record<string, string[]>;
  onImportComplete: (newAthletes: any[], newRelayEntries: Record<string, string[]>) => void;
}

export const EntryImporter = forwardRef<HTMLInputElement, EntryImporterProps>(({
  activeTab,
  athletes,
  schools,
  trackEvents,
  relayEntries,
  onImportComplete
}, ref) => {
  // Check if an individual entry already exists
  const isIndividualEntryDuplicate = (athleteId: string, eventName: string) => {
    return athletes.some(athlete => 
      athlete.id === athleteId && 
      athlete.events.includes(eventName)
    );
  };

  // Check if a relay entry already exists
  const isRelayEntryDuplicate = (schoolId: string, eventId: string) => {
    return relayEntries[eventId]?.includes(schoolId);
  };

  // Check if school has reached maximum entries for an event
  const getSchoolEventEntryCount = (schoolId: string, eventName: string, gender: string, ageGroup: string) => {
    // Count existing entries in current athletes list
    const existingCount = athletes.filter(athlete => 
      athlete.schoolId === schoolId &&
      athlete.gender === gender &&
      athlete.ageCategory === ageGroup &&
      athlete.events.includes(eventName)
    ).length;

    return existingCount;
  };

  // Check if adding this entry would exceed the school limit
  const wouldExceedSchoolLimit = (
    schoolId: string, 
    eventName: string, 
    gender: string, 
    ageGroup: string, 
    newAthletes: any[]
  ) => {
    // Count entries in the current import batch
    const batchCount = newAthletes.filter(athlete => 
      athlete.schoolId === schoolId &&
      athlete.gender === gender &&
      athlete.ageCategory === ageGroup &&
      athlete.events.includes(eventName)
    ).length;

    // Get existing entries count
    const existingCount = getSchoolEventEntryCount(schoolId, eventName, gender, ageGroup);

    // Check if total would exceed limit
    return (existingCount + batchCount) >= 2;
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const jsonData = await readExcelFile(file);

      let successCount = 0;
      let failedCount = 0;
      let duplicateCount = 0;
      let newAthletes = [...athletes];
      let newRelayEntries = { ...relayEntries };
      let errors: string[] = [];
      let maxEntriesErrors: string[] = [];

      if (!Array.isArray(jsonData) || !jsonData.length) {
        throw new Error('No data found in Excel file');
      }

      // Validate required columns
      const requiredColumns = activeTab === 'individual' 
        ? ['Name', 'Team', 'Gender', 'DOB', 'Age Category', 'Event']
        : ['Team', 'Gender', 'Age Category', 'Event'];

      const missingColumns = requiredColumns.filter(col => 
        !Object.keys(jsonData[0]).some(key => key.toLowerCase() === col.toLowerCase())
      );

      if (missingColumns.length > 0) {
        throw new Error(`Missing required columns: ${missingColumns.join(', ')}`);
      }

      // Process each row
      for (const row of jsonData as Record<string, any>[]) {
        try {
          const school = findMatchingSchool(row.Team, schools);
          if (!school) {
            errors.push(`School not found: ${row.Team}`);
            failedCount++;
            continue;
          }

          // Validate and parse gender
          if (!row.Gender || !isValidGender(row.Gender)) {
            errors.push(`Invalid gender "${row.Gender}" for ${activeTab === 'relay' ? row.Team : row.Name}`);
            failedCount++;
            continue;
          }

          const gender = parseGender(row.Gender);
          if (!gender) {
            errors.push(`Failed to parse gender for ${activeTab === 'relay' ? row.Team : row.Name}: ${row.Gender}`);
            failedCount++;
            continue;
          }

          const ageCategory = parseAgeCategory(row['Age Category']);
          const events = parseEvents(row.Event);

          if (events.length === 0) {
            errors.push(`No valid events found for ${activeTab === 'relay' ? row.Team : row.Name}`);
            failedCount++;
            continue;
          }

          if (activeTab === 'relay') {
            // Process relay entries
            for (const eventName of events) {
              const event = trackEvents.find(e => 
                e.type === 'relay' && 
                e.name === eventName &&
                e.gender === gender &&
                e.ageGroup === ageCategory
              );

              if (event) {
                if (isRelayEntryDuplicate(school.id, event.id)) {
                  duplicateCount++;
                  errors.push(`Duplicate relay entry: ${school.name} - ${eventName} (${gender}, ${ageCategory})`);
                  continue;
                }

                if (!newRelayEntries[event.id]) {
                  newRelayEntries[event.id] = [];
                }
                newRelayEntries[event.id] = [...newRelayEntries[event.id], school.id];
                successCount++;
              } else {
                errors.push(`No matching relay event found for ${eventName} (${gender}, ${ageCategory})`);
                failedCount++;
              }
            }
          } else {
            // Process individual entries
            let dateOfBirth;
            try {
              dateOfBirth = formatExcelDate(row.DOB);
            } catch (error) {
              errors.push(`Invalid date format for ${row.Name}`);
              failedCount++;
              continue;
            }

            // For distance events, we need to create a separate athlete entry with Open category
            const distanceEvents = events.filter(eventName => isDistanceEvent(eventName));
            const regularEvents = events.filter(eventName => !isDistanceEvent(eventName));

            // Process regular events first
            if (regularEvents.length > 0) {
              let athlete = newAthletes.find(a => 
                a.name.toLowerCase() === row.Name.toLowerCase().trim() && 
                a.schoolId === school.id &&
                a.ageCategory === ageCategory
              );

              if (!athlete) {
                // Find any existing athlete with the same name and school to copy bib number
                const existingAthlete = newAthletes.find(a => 
                  a.name.toLowerCase() === row.Name.toLowerCase().trim() && 
                  a.schoolId === school.id
                );

                athlete = {
                  id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}-${school.id}`,
                  name: row.Name.trim(),
                  schoolId: school.id,
                  gender,
                  dateOfBirth,
                  ageCategory,
                  events: [],
                  personalBests: {},
                  bibNumber: existingAthlete?.bibNumber // Copy bib number if exists
                };
                newAthletes.push(athlete);
              }

              const athleteIndex = newAthletes.findIndex(a => a.id === athlete!.id);
              const newEvents = regularEvents.filter(eventName => {
                // Check for duplicate entries
                if (isIndividualEntryDuplicate(athlete!.id, eventName)) {
                  duplicateCount++;
                  errors.push(`Duplicate entry: ${athlete!.name} - ${eventName}`);
                  return false;
                }

                // Check for maximum entries per school per event
                if (wouldExceedSchoolLimit(school.id, eventName, gender, ageCategory, newAthletes)) {
                  maxEntriesErrors.push(`${school.name} has reached maximum entries (2) for ${eventName} - ${row.Name}`);
                  failedCount++;
                  return false;
                }

                return true;
              });

              if (newEvents.length > 0) {
                newAthletes[athleteIndex] = {
                  ...athlete,
                  events: [...athlete.events, ...newEvents]
                };
                successCount += newEvents.length;
              }
            }

            // Process distance events - create or find an Open category athlete
            if (distanceEvents.length > 0) {
              // Look for an existing Open category athlete with the same name
              let openAthlete = newAthletes.find(a => 
                a.name.toLowerCase() === row.Name.toLowerCase().trim() && 
                a.schoolId === school.id &&
                a.ageCategory === 'Open'
              );

              if (!openAthlete) {
                // Find the regular athlete to copy bib number if it exists
                const regularAthlete = newAthletes.find(a => 
                  a.name.toLowerCase() === row.Name.toLowerCase().trim() && 
                  a.schoolId === school.id
                );

                openAthlete = {
                  id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}-${school.id}-open`,
                  name: row.Name.trim(),
                  schoolId: school.id,
                  gender,
                  dateOfBirth,
                  ageCategory: 'Open', // Force Open category for distance events
                  events: [],
                  personalBests: {},
                  bibNumber: regularAthlete?.bibNumber // Share bib number with regular athlete if exists
                };
                newAthletes.push(openAthlete);
              }

              const openAthleteIndex = newAthletes.findIndex(a => a.id === openAthlete!.id);
              const newDistanceEvents = distanceEvents.filter(eventName => {
                // Check for duplicate entries
                if (isIndividualEntryDuplicate(openAthlete!.id, eventName)) {
                  duplicateCount++;
                  errors.push(`Duplicate entry: ${openAthlete!.name} - ${eventName}`);
                  return false;
                }

                // Check for maximum entries per school per event
                if (wouldExceedSchoolLimit(school.id, eventName, gender, 'Open', newAthletes)) {
                  maxEntriesErrors.push(`${school.name} has reached maximum entries (2) for ${eventName} - ${row.Name}`);
                  failedCount++;
                  return false;
                }

                return true;
              });

              if (newDistanceEvents.length > 0) {
                newAthletes[openAthleteIndex] = {
                  ...openAthlete,
                  events: [...openAthlete.events, ...newDistanceEvents]
                };
                successCount += newDistanceEvents.length;
              }
            }
          }
        } catch (error) {
          errors.push(`Error processing row: ${error instanceof Error ? error.message : 'Unknown error'}`);
          failedCount++;
        }
      }

      // Ensure bib number consistency across all athlete variants
      newAthletes = ensureBibNumberConsistency(newAthletes);

      // Reset file input
      if (ref && 'current' in ref && ref.current) {
        ref.current.value = '';
      }

      // Show import results
      const message = `Import completed!\n\n` +
                     `Successful entries: ${successCount}\n` +
                     `Duplicate entries: ${duplicateCount}\n` +
                     `Failed entries: ${failedCount}\n\n` +
                     (maxEntriesErrors.length > 0 ? `Maximum entries per school exceeded:\n${maxEntriesErrors.join('\n')}\n\n` : '') +
                     (errors.length > 0 ? `Other errors:\n${errors.join('\n')}` : '');

      alert(message);

      // Update state with new data
      onImportComplete(newAthletes, newRelayEntries);

    } catch (error) {
      console.error('Error importing data:', error);
      alert(error instanceof Error ? error.message : 'Failed to import data. Please check the file format and try again.');
    }
  };

  return (
    <input
      type="file"
      ref={ref}
      onChange={handleImport}
      accept=".xlsx,.xls"
      className="hidden"
    />
  );
});

EntryImporter.displayName = 'EntryImporter';