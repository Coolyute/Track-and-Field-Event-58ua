import { TrackEvent } from '../types';
import * as XLSX from 'xlsx';

interface ImportResult {
  newEvents: TrackEvent[];
  successCount: number;
  errorCount: number;
}

export const importEvents = async (file: File, existingEvents: TrackEvent[]): Promise<ImportResult> => {
  try {
    const data = new Uint8Array(await file.arrayBuffer());
    const workbook = XLSX.read(data, { type: 'array' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);

    let successCount = 0;
    let errorCount = 0;
    let newEvents = [...existingEvents];

    if (!Array.isArray(jsonData)) {
      throw new Error('Invalid Excel format');
    }

    for (const row of jsonData as Record<string, any>[]) {
      try {
        if (!row.Name || !row.Type || !row.Gender || !row['Age Group']) {
          errorCount++;
          continue;
        }

        const eventType = row.Type.toString().toLowerCase();
        if (!['track', 'field', 'relay'].includes(eventType)) {
          errorCount++;
          continue;
        }

        const gender = row.Gender.toString().toUpperCase().startsWith('M') ? 'M' : 'F';
        const ageGroup = row['Age Group'].toString().toUpperCase().trim();
        if (!['U9', 'U11', 'U13', 'U15', 'OPEN'].includes(ageGroup)) {
          errorCount++;
          continue;
        }

        // Check for duplicates
        const isDuplicate = newEvents.some(event => 
          event.name === row.Name &&
          event.type === eventType &&
          event.gender === gender &&
          event.ageGroup === ageGroup
        );

        if (isDuplicate) {
          errorCount++;
          continue;
        }

        const event: TrackEvent = {
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          name: row.Name.toString().trim(),
          type: eventType as 'track' | 'field' | 'relay',
          gender: gender as 'M' | 'F',
          ageGroup: ageGroup === 'OPEN' ? 'Open' : ageGroup as 'U9' | 'U11' | 'U13' | 'U15' | 'Open'
        };

        newEvents.push(event);
        successCount++;
      } catch (error) {
        errorCount++;
      }
    }

    return {
      newEvents,
      successCount,
      errorCount
    };
  } catch (error) {
    throw new Error('Failed to import events');
  }
};

export const exportEvents = (events: TrackEvent[]) => {
  const exportData = events.map(event => ({
    Name: event.name,
    Type: event.type.charAt(0).toUpperCase() + event.type.slice(1),
    Gender: event.gender === 'M' ? 'Male' : 'Female',
    'Age Group': event.ageGroup
  }));

  const ws = XLSX.utils.json_to_sheet(exportData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Events');
  XLSX.writeFile(wb, 'events.xlsx');
};