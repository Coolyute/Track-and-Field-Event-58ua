/**
 * Format and validate a time string
 * @param timeStr Raw time string
 * @returns Formatted time string or empty string if invalid
 */
export function formatTime(timeStr: string): string {
  if (!timeStr) return '';
  
  // Remove all non-numeric characters except for colon and period
  const cleaned = timeStr.replace(/[^\d:.]/g, '');
  
  // Handle different formats
  if (cleaned.includes(':')) {
    // Format: mm:ss.ms
    const parts = cleaned.split(':');
    const minutes = parts[0];
    
    if (parts.length > 1) {
      const secondParts = parts[1].split('.');
      const seconds = secondParts[0];
      const milliseconds = secondParts[1] || '';
      
      // Pad milliseconds to 2 digits if present
      const paddedMs = milliseconds ? '.' + milliseconds.padEnd(2, '0').substring(0, 2) : '';
      
      // Ensure seconds are within valid range (0-59)
      const validSeconds = Math.min(parseInt(seconds) || 0, 59).toString().padStart(2, '0');
      
      return `${minutes}:${validSeconds}${paddedMs}`;
    }
  } else if (cleaned.includes('.')) {
    // Format: ss.ms
    const parts = cleaned.split('.');
    const seconds = parts[0];
    const milliseconds = parts[1] || '';
    
    // Pad milliseconds to 2 digits if present
    const paddedMs = milliseconds ? '.' + milliseconds.padEnd(2, '0').substring(0, 2) : '';
    
    return `${seconds}${paddedMs}`;
  }
  
  // For simple numbers, assume they are seconds
  return cleaned;
}

/**
 * Convert a time string to seconds for comparison
 * @param timeStr Time in format mm:ss.ms or ss.ms
 * @returns Time in seconds as a floating point number
 */
export function convertTimeToSeconds(timeStr: string): number {
  if (!timeStr) return Infinity;
  
  let minutes = 0;
  let seconds = 0;
  let milliseconds = 0;
  
  // Handle different formats
  if (timeStr.includes(':')) {
    // Format: mm:ss.ms
    const parts = timeStr.split(':');
    minutes = parseFloat(parts[0]) || 0;
    const secondParts = parts[1].split('.');
    seconds = parseFloat(secondParts[0]) || 0;
    milliseconds = parseFloat(secondParts[1] || '0') || 0;
  } else if (timeStr.includes('.')) {
    // Format: ss.ms
    const parts = timeStr.split('.');
    seconds = parseFloat(parts[0]) || 0;
    milliseconds = parseFloat(parts[1] || '0') || 0;
  } else {
    // Format: plain seconds
    seconds = parseFloat(timeStr) || 0;
  }
  
  return (minutes * 60) + seconds + (milliseconds / 1000);
}