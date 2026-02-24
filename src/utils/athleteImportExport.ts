import { Athlete, School } from '../types';
import { calculateAgeCategory } from './categoryUtils';
import { formatExcelDate } from './dateUtils';
import { findMatchingSchool } from './schoolUtils';
import { assignBibNumber } from './bibNumberUtils';
import * as XLSX from 'xlsx';

interface ImportResult {
  newAthletes: Athlete[];
  successCount: number;
  errorCount: number;
  duplicateCount: number;
  errors: string[];
}

export const importAthletes = async (file: File, existingAthletes: Athlete[], schools: School[]): Promise<ImportResult> => {
  try {
    const data = new Uint8Array(await file.arrayBuffer());
    const workbook = XLSX.read(data, { type: 'array' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { raw: false });

    let successCount = 0;
    let errorCount = 0;
    let duplicateCount = 0;
    let errors: string[] = [];
    let newAthletes = [...existingAthletes];

    if (!Array.isArray(jsonData)) {
      throw new Error('Invalid Excel format');
    }

    for (const row of jsonData as Record<string, any>[]) {
      try {
        if (!row.Name || !row.Team || !row.Gender || !row.DOB) {
          errors.push(`Missing required fields for athlete: ${row.Name || 'Unknown'}`);
          errorCount++;
          continue;
        }

        const school = findMatchingSchool(row.Team, schools);
        if (!school) {
          errors.push(`Team not found: ${row.Team} for athlete ${row.Name}`);
          errorCount++;
          continue;
        }

        let dateOfBirth;
        try {
          dateOfBirth = formatExcelDate(row.DOB);
        } catch {
          errors.push(`Invalid date format for athlete ${row.Name}`);
          errorCount++;
          continue;
        }

        const gender = row.Gender.toString().toLowerCase().startsWith('m') ? 'M' : 'F';
        const ageCategory = row['Age Category']?.toString().toLowerCase().trim() === 'open' ? 'Open' : calculateAgeCategory(dateOfBirth);

        // Check for duplicates, but allow if one entry is Open and the other isn't
        const existingAthlete = newAthletes.find(a => 
          a.name.toLowerCase() === row.Name.toLowerCase().trim() && 
          a.schoolId === school.id
        );

        if (existingAthlete) {
          const isOpenCategory = ageCategory === 'Open';
          const existingIsOpen = existingAthlete.ageCategory === 'Open';
          
          if (isOpenCategory === existingIsOpen) {
            duplicateCount++;
            continue;
          }

          // Use existing bib number for same athlete in different category
          const athlete: Athlete = {
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: row.Name.trim(),
            dateOfBirth,
            gender,
            ageCategory,
            schoolId: school.id,
            events: [],
            personalBests: {},
            bibNumber: existingAthlete.bibNumber
          };

          newAthletes.push(athlete);
          successCount++;
          continue;
        }

        // Create athlete without bib number first
        const athlete: Athlete = {
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          name: row.Name.trim(),
          dateOfBirth,
          gender,
          ageCategory,
          schoolId: school.id,
          events: [],
          personalBests: {}
        };

        // Assign bib number
        const bibNumber = assignBibNumber(athlete, school, newAthletes);
        if (bibNumber) {
          athlete.bibNumber = bibNumber;
        } else {
          errors.push(`Could not assign bib number for ${athlete.name}`);
        }

        newAthletes.push(athlete);
        successCount++;
      } catch (error) {
        errors.push(`Error processing row: ${error instanceof Error ? error.message : 'Unknown error'}`);
        errorCount++;
      }
    }

    return {
      newAthletes,
      successCount,
      errorCount,
      duplicateCount,
      errors
    };
  } catch (error) {
    throw new Error(`Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

export const exportAthletes = (athletes: Athlete[], schools: School[]) => {
  const exportData = athletes.map(athlete => ({
    Name: athlete.name,
    Team: schools.find(s => s.id === athlete.schoolId)?.name || '',
    Gender: athlete.gender === 'M' ? 'Male' : 'Female',
    DOB: athlete.dateOfBirth,
    'Age Category': athlete.ageCategory,
    Event: athlete.events.join(', '),
    'Bib Number': athlete.bibNumber || ''
  }));

  const ws = XLSX.utils.json_to_sheet(exportData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Athletes');
  XLSX.writeFile(wb, 'athletes.xlsx');
};