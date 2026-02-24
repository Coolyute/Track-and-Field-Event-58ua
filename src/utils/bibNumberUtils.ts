import { School, Athlete } from '../types';

let nextGlobalBibNumber = 1;

export const assignBibNumber = (
  _athlete: Athlete,
  school: School,
  existingAthletes: Athlete[]
): number | undefined => {
  // If school has a bib number range, use it
  if (school.bibNumberRange) {
    const { start, end } = school.bibNumberRange;
    
    // Get existing bib numbers for this school
    const usedBibNumbers = existingAthletes
      .filter(a => a.schoolId === school.id && a.bibNumber)
      .map(a => a.bibNumber as number);

    // Find the next available number in sequence
    let nextNumber = start;
    while (nextNumber <= end) {
      if (!usedBibNumbers.includes(nextNumber)) {
        return nextNumber;
      }
      nextNumber++;
    }

    return undefined; // No available numbers in range
  }

  // Use global sequential numbering
  // Find the highest bib number currently in use
  const highestBibNumber = Math.max(
    0,
    ...existingAthletes
      .filter(a => a.bibNumber)
      .map(a => a.bibNumber as number)
  );

  // Update the next global bib number if necessary
  nextGlobalBibNumber = Math.max(nextGlobalBibNumber, highestBibNumber + 1);

  // Return and increment the global counter
  return nextGlobalBibNumber++;
};

export const _formatBibNumber = (bibNumber?: number): string => {
  return bibNumber ? bibNumber.toString().padStart(4, '0') : '-';
};