// Utility functions for event validation
export const isDistanceEvent = (eventName: string): boolean => {
  return eventName.includes('800m') || eventName.includes('1200m');
};

export const isFieldEvent = (eventType: string): boolean => {
  return eventType === 'field';
};

export const shouldBeStraightFinal = (eventName: string, eventType: string): boolean => {
  return isDistanceEvent(eventName) || isFieldEvent(eventType);
};

export const isEligibleForEvent = (
  athleteAgeCategory: string,
  eventAgeGroup: string,
  eventName: string
): boolean => {
  // Distance events (800m, 1200m) are always "Open" category
  if (isDistanceEvent(eventName)) {
    return true;
  }

  // Special case for 400m - allow U13 and above
  if (eventName.includes('400m')) {
    const ageOrder = { 'U9': 1, 'U11': 2, 'U13': 3, 'U15': 4, 'Open': 5 };
    return ageOrder[athleteAgeCategory as keyof typeof ageOrder] >= ageOrder.U13;
  }

  // For all other events, athlete must be in the exact age group or younger
  return athleteAgeCategory === eventAgeGroup;
};