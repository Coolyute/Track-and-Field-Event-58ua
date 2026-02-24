// Age group order for consistent sorting
const ageGroupOrder = {
  'U9': 1,
  'U11': 2,
  'U13': 3,
  'U15': 4,
  'Open': 5
};

// Sort events by age group, gender, and name
export const sortEvents = (events: any[]) => {
  return [...events].sort((a, b) => {
    // First sort by age group
    const ageA = ageGroupOrder[a.ageGroup as keyof typeof ageGroupOrder] || 999;
    const ageB = ageGroupOrder[b.ageGroup as keyof typeof ageGroupOrder] || 999;
    if (ageA !== ageB) return ageA - ageB;

    // Then by gender (Girls before Boys)
    if (a.gender !== b.gender) {
      return a.gender === 'F' ? -1 : 1;
    }

    // Finally by event name
    return (a.name || '').localeCompare(b.name || '');
  });
};

// Sort entries by age group and gender
export const sortEntries = (entries: any[]) => {
  return entries.sort((a, b) => {
    // First sort by age category
    const ageA = ageGroupOrder[a.ageCategory as keyof typeof ageGroupOrder || a.ageGroup as keyof typeof ageGroupOrder] || 999;
    const ageB = ageGroupOrder[b.ageCategory as keyof typeof ageGroupOrder || b.ageGroup as keyof typeof ageGroupOrder] || 999;
    if (ageA !== ageB) return ageA - ageB;

    // Then by gender (Girls before Boys)
    const genderA = a.gender === 'F' || a.gender === 'Girls' ? 'F' : 'M';
    const genderB = b.gender === 'F' || b.gender === 'Girls' ? 'F' : 'M';
    if (genderA !== genderB) {
      return genderA === 'F' ? -1 : 1;
    }

    // Finally by event name
    const eventA = a.event || a.eventName || '';
    const eventB = b.event || b.eventName || '';
    return eventA.localeCompare(eventB);
  });
};