export function shuffleArray<T>(array: T[]): T[] {
  const newArray = [...array];
  // Enhanced Fisher-Yates shuffle with multiple passes for better randomization
  
  // First pass - standard Fisher-Yates
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  
  // Second pass - additional randomization
  for (let i = Math.floor(newArray.length / 2); i > 0; i--) {
    const j = Math.floor(Math.random() * newArray.length);
    const k = Math.floor(Math.random() * newArray.length);
    [newArray[j], newArray[k]] = [newArray[k], newArray[j]];
  }
  
  return newArray;
}