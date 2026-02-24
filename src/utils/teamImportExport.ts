import * as XLSX from 'xlsx';
import { School } from '../types';

export const exportTeams = (teams: School[]) => {
  const exportData = teams.map(team => ({
    Team: team.name,
    'Bib Range Start': team.bibNumberRange?.start || '',
    'Bib Range End': team.bibNumberRange?.end || ''
  }));

  const ws = XLSX.utils.json_to_sheet(exportData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Teams');
  XLSX.writeFile(wb, 'teams.xlsx');
};

interface ImportResult {
  newTeams: School[];
  successCount: number;
  errorCount: number;
  duplicateCount: number;
  errors: string[];
}

export const importTeams = async (file: File, existingTeams: School[]): Promise<ImportResult> => {
  const data = new Uint8Array(await file.arrayBuffer());
  const workbook = XLSX.read(data, { type: 'array' });
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];
  const jsonData = XLSX.utils.sheet_to_json(worksheet);

  let successCount = 0;
  let errorCount = 0;
  let duplicateCount = 0;
  let errors: string[] = [];
  let newTeams = [...existingTeams];

  if (!Array.isArray(jsonData)) {
    throw new Error('Invalid Excel format');
  }

  for (const row of jsonData as Record<string, any>[]) {
    try {
      const teamName = row.Team || row.team || row.TEAM;
      if (!teamName) {
        errors.push('Missing team name');
        errorCount++;
        continue;
      }

      const trimmedName = teamName.toString().trim();
      
      // Check for duplicate
      const exists = newTeams.some(s => 
        s.name.toLowerCase() === trimmedName.toLowerCase()
      );

      if (exists) {
        duplicateCount++;
        errors.push(`Duplicate team: ${trimmedName}`);
        continue;
      }

      // Parse bib range if provided
      let bibNumberRange;
      const start = row['Bib Range Start'] || row['BIB RANGE START'];
      const end = row['Bib Range End'] || row['BIB RANGE END'];
      
      if (start && end) {
        const startNum = parseInt(start.toString());
        const endNum = parseInt(end.toString());
        
        if (!isNaN(startNum) && !isNaN(endNum) && startNum <= endNum) {
          bibNumberRange = { start: startNum, end: endNum };
        } else {
          errors.push(`Invalid bib range for team ${trimmedName}: ${start}-${end}`);
        }
      }

      const team: School = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: trimmedName,
        bibNumberRange
      };

      newTeams.push(team);
      successCount++;
    } catch (error) {
      errors.push(`Error processing row: ${error instanceof Error ? error.message : 'Unknown error'}`);
      errorCount++;
    }
  }

  return {
    newTeams,
    successCount,
    errorCount,
    duplicateCount,
    errors
  };
};