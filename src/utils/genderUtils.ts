/**
 * Parse gender string to standardized 'M' or 'F' format
 * @param genderStr The gender string to parse
 * @returns 'M' for male/boy, 'F' for female/girl, or null if invalid
 */
export const parseGender = (genderStr: any): 'M' | 'F' | null => {
  // Handle null, undefined, or empty string
  if (!genderStr || typeof genderStr !== 'string') return null;
  
  // Normalize the string: trim whitespace and convert to lowercase
  const normalized = genderStr.toString().toLowerCase().trim();

  // Early return for empty string after normalization
  if (!normalized) return null;

  // Direct matches first (most common cases)
  if (['m', 'male', 'boy', 'boys'].includes(normalized)) return 'M';
  if (['f', 'female', 'girl', 'girls'].includes(normalized)) return 'F';

  // Handle single character variations
  if (['b', 'm'].includes(normalized)) return 'M';
  if (['g', 'f'].includes(normalized)) return 'F';

  // Handle partial matches and variations
  if (normalized.includes('boy') || 
      normalized.includes('male') || 
      normalized === 'm') return 'M';
  
  if (normalized.includes('girl') || 
      normalized.includes('female') || 
      normalized === 'f') return 'F';

  // If no match found, return null
  return null;
};

/**
 * Validate gender format
 * @param gender The gender value to validate
 * @returns boolean indicating if the gender is valid
 */
export const isValidGender = (gender: any): boolean => {
  const parsed = parseGender(gender);
  return parsed === 'M' || parsed === 'F';
};