import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { collection, query, where, getDocs, doc, updateDoc, deleteDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { Edit2, Plus, Trash2, Save, X, Clock, AlertCircle, CheckCircle, Calendar } from 'lucide-react';
import {
  getRegistrationDeadline,
  isDeadlinePassed,
  formatDeadline,
  getTimeRemaining,
  isDeadlineWithin24Hours
} from '../utils/deadlineUtils';
import { calculateAgeCategory } from '../utils/categoryUtils';

interface SubmittedAthlete {
  id: string;
  coachName: string;
  schoolId: string;
  name: string;
  dateOfBirth: string;
  gender: 'M' | 'F';
  submittedAt: any;
  imported?: boolean;
  importedAt?: any;
  lastModifiedAt?: any;
}

interface SubmittedEntry {
  id: string;
  athleteId: string;
  eventId: string;
  gender?: string;
  ageGroup?: string;
  isRelay?: boolean;
  submittedAt: any;
}

interface EditableAthlete extends SubmittedAthlete {
  entries: SubmittedEntry[];
  isModified: boolean;
}

export function EditSubmissionView() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const coachName = searchParams.get('coach') || '';
  const schoolId = searchParams.get('school') || '';

  const [athletes, setAthletes] = useState<EditableAthlete[]>([]);
  const [relayEntries, setRelayEntries] = useState<SubmittedEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');
  const [deadline, setDeadline] = useState<any>(null);
  const [timeRemaining, setTimeRemaining] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, total: 0 });

  const eventsByAgeCategory: Record<string, string[]> = {
    'U9': ['80m', '150m', 'CBT'],
    'U11': ['100m', '200m', 'CBT', '800m', '1200m', 'High Jump', 'Long Jump', 'Shot Put'],
    'U13': ['100m', '200m', '400m', '800m', '1200m', 'High Jump', 'Long Jump', 'Shot Put'],
    'U15': ['100m', '200m', '400m', '800m', '1200m', 'High Jump', 'Long Jump', 'Shot Put'],
    'Open': []
  };

  const openCategoryEvents = ['800m', '1200m', 'High Jump', 'Long Jump', 'Shot Put'];

  useEffect(() => {
    if (!coachName || !schoolId) {
      setMessage('Missing coach name or school information.');
      setMessageType('error');
      setLoading(false);
      return;
    }

    loadSubmissions();
    fetchDeadline();
  }, [coachName, schoolId]);

  useEffect(() => {
    if (deadline?.enabled && deadline.deadline && !isDeadlinePassed(deadline.deadline)) {
      const timer = setInterval(() => {
        setTimeRemaining(getTimeRemaining(deadline.deadline));
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [deadline]);

  const fetchDeadline = async () => {
    try {
      const deadlineData = await getRegistrationDeadline();
      setDeadline(deadlineData);
    } catch (error) {
      console.error('Error fetching deadline:', error);
    }
  };

  const loadSubmissions = async () => {
    setLoading(true);
    try {
      const athletesQuery = query(
        collection(db, 'coachSubmissions_athletes'),
        where('coachName', '==', coachName),
        where('schoolId', '==', schoolId)
      );
      const athletesSnapshot = await getDocs(athletesQuery);

      const athleteData: SubmittedAthlete[] = athletesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as SubmittedAthlete));

      const entriesSnapshot = await getDocs(collection(db, 'coachSubmissions_entries'));
      const allEntries: SubmittedEntry[] = entriesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as SubmittedEntry));

      const athletesWithEntries: EditableAthlete[] = athleteData.map(athlete => ({
        ...athlete,
        entries: allEntries.filter(entry => entry.athleteId === athlete.id && !entry.isRelay),
        isModified: false
      }));

      const relays = allEntries.filter(entry => entry.isRelay && entry.athleteId === schoolId);

      setAthletes(athletesWithEntries);
      setRelayEntries(relays);
    } catch (error) {
      console.error('Error loading submissions:', error);
      setMessage('Failed to load your submissions. Please try again.');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const handleAthleteChange = (athleteId: string, field: keyof SubmittedAthlete, value: any) => {
    setAthletes(athletes.map(athlete => {
      if (athlete.id === athleteId) {
        return { ...athlete, [field]: value, isModified: true };
      }
      return athlete;
    }));
  };

  const handleAddEvent = async (athleteId: string, eventId: string) => {
    if (!eventId) return;

    try {
      const athlete = athletes.find(a => a.id === athleteId);
      if (!athlete) return;

      const entryRef = await addDoc(collection(db, 'coachSubmissions_entries'), {
        athleteId: athleteId,
        eventId: eventId,
        isRelay: false,
        submittedAt: serverTimestamp(),
        lastModifiedAt: serverTimestamp()
      });

      // Also update the athlete's lastModifiedAt
      await updateDoc(doc(db, 'coachSubmissions_athletes', athleteId), {
        lastModifiedAt: serverTimestamp()
      });

      const newEntry: SubmittedEntry = {
        id: entryRef.id,
        athleteId: athleteId,
        eventId: eventId,
        isRelay: false,
        submittedAt: serverTimestamp()
      };

      setAthletes(athletes.map(a => {
        if (a.id === athleteId) {
          return {
            ...a,
            entries: [...a.entries, newEntry],
            isModified: true
          };
        }
        return a;
      }));

      setMessage('Event added successfully!');
      setMessageType('success');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error adding event:', error);
      setMessage('Failed to add event. Please try again.');
      setMessageType('error');
    }
  };

  const handleRemoveEvent = async (athleteId: string, entryId: string) => {
    if (!window.confirm('Are you sure you want to remove this event entry?')) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'coachSubmissions_entries', entryId));

      // Update the athlete's lastModifiedAt
      await updateDoc(doc(db, 'coachSubmissions_athletes', athleteId), {
        lastModifiedAt: serverTimestamp()
      });

      setAthletes(athletes.map(a => {
        if (a.id === athleteId) {
          return {
            ...a,
            entries: a.entries.filter(e => e.id !== entryId),
            isModified: true
          };
        }
        return a;
      }));

      setMessage('Event removed successfully!');
      setMessageType('success');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error removing event:', error);
      setMessage('Failed to remove event. Please try again.');
      setMessageType('error');
    }
  };

  const handleWithdrawAthlete = async (athleteId: string) => {
    if (!window.confirm('Are you sure you want to withdraw this athlete? All their event entries will also be withdrawn.')) {
      return;
    }

    try {
      const athlete = athletes.find(a => a.id === athleteId);
      if (!athlete) return;

      await deleteDoc(doc(db, 'coachSubmissions_athletes', athleteId));

      for (const entry of athlete.entries) {
        await deleteDoc(doc(db, 'coachSubmissions_entries', entry.id));
      }

      setAthletes(athletes.filter(a => a.id !== athleteId));

      setMessage('Athlete withdrawn successfully!');
      setMessageType('success');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error withdrawing athlete:', error);
      setMessage('Failed to withdraw athlete. Please try again.');
      setMessageType('error');
    }
  };

  const handleSaveChanges = async () => {
    setSaving(true);
    setMessage('');

    try {
      const modifiedAthletes = athletes.filter(a => a.isModified);

      if (modifiedAthletes.length === 0) {
        setMessage('No changes to save.');
        setMessageType('error');
        setSaving(false);
        return;
      }

      for (const athlete of modifiedAthletes) {
        try {
          const athleteRef = doc(db, 'coachSubmissions_athletes', athlete.id);
          await updateDoc(athleteRef, {
            name: athlete.name,
            dateOfBirth: athlete.dateOfBirth,
            gender: athlete.gender,
            coachName: athlete.coachName,
            schoolId: athlete.schoolId,
            lastModifiedAt: serverTimestamp()
          });
          console.log('Successfully updated athlete:', athlete.id);
        } catch (updateError) {
          console.error('Error updating athlete:', athlete.id, updateError);
          throw updateError;
        }
      }

      setMessage('Changes saved successfully!');
      setMessageType('success');

      setAthletes(athletes.map(a => ({ ...a, isModified: false })));

      setTimeout(() => {
        navigate('/registration');
      }, 2000);
    } catch (error) {
      console.error('Error saving changes:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setMessage(`Failed to save changes: ${errorMessage}. Please try again.`);
      setMessageType('error');
    } finally {
      setSaving(false);
    }
  };

  const isRegistrationClosed = deadline?.enabled && deadline.deadline ? isDeadlinePassed(deadline.deadline) : false;
  const isDeadlineSoon = deadline?.enabled && deadline.deadline ? isDeadlineWithin24Hours(deadline.deadline) : false;
  const hasModifications = athletes.some(a => a.isModified);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading your submissions...</p>
        </div>
      </div>
    );
  }

  if (athletes.length === 0 && relayEntries.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
        <div className="max-w-2xl mx-auto bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8 text-center">
          <AlertCircle className="w-16 h-16 text-yellow-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            No Submissions Found
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            We couldn't find any submissions for <strong>{coachName}</strong> from <strong>{schoolId}</strong>.
          </p>
          <button
            onClick={() => navigate('/registration')}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Return to Registration Form
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-3 sm:p-6">
      <div className="max-w-5xl mx-auto">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-4 sm:p-8">
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                  Edit Your Submission
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  {coachName} • {schoolId}
                </p>
              </div>
              <button
                onClick={() => navigate('/registration')}
                className="flex items-center px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              >
                <X className="w-5 h-5 mr-2" />
                Close
              </button>
            </div>

            {deadline?.enabled && deadline.deadline && (
              <div className={`p-4 rounded-lg border ${
                isRegistrationClosed
                  ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                  : isDeadlineSoon
                  ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
                  : 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
              }`}>
                <div className="flex items-start">
                  {isRegistrationClosed ? (
                    <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mr-3 flex-shrink-0 mt-0.5" />
                  ) : (
                    <Clock className={`w-5 h-5 mr-3 flex-shrink-0 mt-0.5 ${
                      isDeadlineSoon ? 'text-yellow-600 dark:text-yellow-400' : 'text-green-600 dark:text-green-400'
                    }`} />
                  )}
                  <div className="flex-1">
                    <h4 className={`text-sm font-medium ${
                      isRegistrationClosed
                        ? 'text-red-800 dark:text-red-200'
                        : isDeadlineSoon
                        ? 'text-yellow-800 dark:text-yellow-200'
                        : 'text-green-800 dark:text-green-200'
                    }`}>
                      {isRegistrationClosed ? 'Editing Closed' : 'Editing Deadline'}
                    </h4>
                    <p className={`text-xs mt-1 ${
                      isRegistrationClosed
                        ? 'text-red-700 dark:text-red-300'
                        : isDeadlineSoon
                        ? 'text-yellow-700 dark:text-yellow-300'
                        : 'text-green-700 dark:text-green-300'
                    }`}>
                      {isRegistrationClosed ? (
                        <>Editing closed on <strong>{formatDeadline(deadline.deadline)}</strong></>
                      ) : (
                        <>
                          You can edit until <strong>{formatDeadline(deadline.deadline)}</strong>
                          {timeRemaining.total > 0 && (
                            <span className="block mt-1 font-medium">
                              Time remaining: {timeRemaining.days > 0 && `${timeRemaining.days}d `}
                              {timeRemaining.hours}h {timeRemaining.minutes}m {timeRemaining.seconds}s
                            </span>
                          )}
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {message && (
            <div className={`mb-6 p-4 rounded-lg border ${
              messageType === 'success'
                ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
            }`}>
              <div className="flex items-start">
                {messageType === 'success' ? (
                  <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mr-3 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mr-3 flex-shrink-0 mt-0.5" />
                )}
                <p className={`text-sm ${
                  messageType === 'success'
                    ? 'text-green-700 dark:text-green-300'
                    : 'text-red-700 dark:text-red-300'
                }`}>
                  {message}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Individual Athletes</h2>

            {athletes.map((athlete, index) => {
              const ageCategory = calculateAgeCategory(athlete.dateOfBirth);
              const eligibleEvents = [
                ...(eventsByAgeCategory[ageCategory] || []),
                ...openCategoryEvents
              ].filter((v, i, a) => a.indexOf(v) === i);

              return (
                <div
                  key={athlete.id}
                  className={`p-4 border rounded-lg ${
                    athlete.isModified
                      ? 'border-blue-300 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-700'
                      : 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                        Athlete {index + 1}
                      </h3>
                      {athlete.imported && (
                        <span className="text-xs px-2 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded-full">
                          Imported
                        </span>
                      )}
                      {athlete.isModified && (
                        <span className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full">
                          Modified
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleWithdrawAthlete(athlete.id)}
                      disabled={isRegistrationClosed}
                      className="flex items-center px-3 py-1.5 text-sm text-red-600 hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Withdraw
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Name
                      </label>
                      <input
                        type="text"
                        value={athlete.name}
                        onChange={(e) => handleAthleteChange(athlete.id, 'name', e.target.value)}
                        disabled={isRegistrationClosed}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md dark:bg-gray-800 dark:text-white disabled:bg-gray-100 disabled:cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Date of Birth
                      </label>
                      <input
                        type="date"
                        value={athlete.dateOfBirth}
                        onChange={(e) => handleAthleteChange(athlete.id, 'dateOfBirth', e.target.value)}
                        disabled={isRegistrationClosed}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md dark:bg-gray-800 dark:text-white disabled:bg-gray-100 disabled:cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Gender
                      </label>
                      <select
                        value={athlete.gender}
                        onChange={(e) => handleAthleteChange(athlete.id, 'gender', e.target.value)}
                        disabled={isRegistrationClosed}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md dark:bg-gray-800 dark:text-white disabled:bg-gray-100 disabled:cursor-not-allowed"
                      >
                        <option value="M">Male</option>
                        <option value="F">Female</option>
                      </select>
                    </div>
                  </div>

                  <div className="mb-3 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                      <strong>Age Category:</strong> {ageCategory}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-2">Events</h4>
                    {athlete.entries.map((entry) => (
                      <div key={entry.id} className="flex items-center justify-between mb-2 p-2 bg-white dark:bg-gray-800 rounded">
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          {athlete.gender === 'M' ? 'Boys' : 'Girls'} {' '}
                          {openCategoryEvents.includes(entry.eventId) ? 'Open' : ageCategory} - {entry.eventId}
                        </span>
                        <button
                          onClick={() => handleRemoveEvent(athlete.id, entry.id)}
                          disabled={isRegistrationClosed}
                          className="text-red-600 hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}

                    {!isRegistrationClosed && (
                      <div className="flex gap-2 mt-3">
                        <select
                          id={`add-event-${athlete.id}`}
                          className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md dark:bg-gray-800 dark:text-white"
                        >
                          <option value="">Select an event to add</option>
                          {eligibleEvents.map(event => (
                            <option key={event} value={event}>
                              {athlete.gender === 'M' ? 'Boys' : 'Girls'} {openCategoryEvents.includes(event) ? 'Open' : ageCategory} - {event}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => {
                            const select = document.getElementById(`add-event-${athlete.id}`) as HTMLSelectElement;
                            if (select.value) {
                              handleAddEvent(athlete.id, select.value);
                              select.value = '';
                            }
                          }}
                          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Add
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {relayEntries.length > 0 && (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Relay Entries</h2>
                {relayEntries.map((relay, index) => (
                  <div key={relay.id} className="p-4 border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 rounded-lg mb-3">
                    <p className="text-gray-900 dark:text-white">
                      <strong>Relay {index + 1}:</strong> {relay.gender === 'M' ? 'Boys' : 'Girls'} {relay.ageGroup} - {relay.eventId}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {!isRegistrationClosed && (
            <div className="mt-8 flex justify-center">
              <button
                onClick={handleSaveChanges}
                disabled={saving || !hasModifications}
                className="flex items-center px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-lg font-semibold"
              >
                {saving ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                    Saving Changes...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5 mr-3" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
