import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

export interface RegistrationDeadline {
  enabled: boolean;
  deadline: string;
  updatedAt: string;
  updatedBy?: string;
}

export async function getRegistrationDeadline(): Promise<RegistrationDeadline | null> {
  try {
    const docRef = doc(db, 'settings', 'registrationDeadline');
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        enabled: data.enabled || false,
        deadline: data.deadline || '',
        updatedAt: data.updatedAt || '',
        updatedBy: data.updatedBy || ''
      };
    }
    return null;
  } catch (error) {
    console.error('Error fetching registration deadline:', error);
    return null;
  }
}

export async function setRegistrationDeadline(deadline: string, enabled: boolean = true): Promise<void> {
  try {
    const docRef = doc(db, 'settings', 'registrationDeadline');
    await setDoc(docRef, {
      enabled,
      deadline,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error setting registration deadline:', error);
    throw error;
  }
}

export async function clearRegistrationDeadline(): Promise<void> {
  try {
    const docRef = doc(db, 'settings', 'registrationDeadline');
    await setDoc(docRef, {
      enabled: false,
      deadline: '',
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error clearing registration deadline:', error);
    throw error;
  }
}

export function isDeadlinePassed(deadline: string): boolean {
  if (!deadline) return false;
  const deadlineDate = new Date(deadline);
  const now = new Date();
  return now > deadlineDate;
}

export function getTimeRemaining(deadline: string): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number;
} {
  const deadlineDate = new Date(deadline);
  const now = new Date();
  const total = deadlineDate.getTime() - now.getTime();

  if (total <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, total: 0 };
  }

  const seconds = Math.floor((total / 1000) % 60);
  const minutes = Math.floor((total / 1000 / 60) % 60);
  const hours = Math.floor((total / (1000 * 60 * 60)) % 24);
  const days = Math.floor(total / (1000 * 60 * 60 * 24));

  return { days, hours, minutes, seconds, total };
}

export function formatDeadline(deadline: string): string {
  if (!deadline) return '';
  try {
    const date = new Date(deadline);
    return date.toLocaleString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (error) {
    return deadline;
  }
}

export function isDeadlineWithin24Hours(deadline: string): boolean {
  if (!deadline) return false;
  const deadlineDate = new Date(deadline);
  const now = new Date();
  const hoursRemaining = (deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60);
  return hoursRemaining > 0 && hoursRemaining <= 24;
}
