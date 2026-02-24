import React, { useState, useEffect } from 'react';
import { Users, Download, CheckCircle, AlertCircle, RefreshCw, Trash2, Edit3 } from 'lucide-react';
import { collection, getDocs, writeBatch, doc } from 'firebase/firestore';
import { db } from '../../firebase';

interface SubmittedAthlete {
  id: string;
  coachName: string;
  schoolId: string;
  name: string;
  dateOfBirth: string;
  gender: 'M' | 'F';
  submittedAt: any;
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

interface AthleteWithEntries extends SubmittedAthlete {
  entries: SubmittedEntry[];
}

function formatTimestamp(timestamp: any): string {
  if (!timestamp) return 'Unknown';
  try {
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleString();
  } catch {
    return 'Unknown';
  }
}

function wasRecentlyModified(submittedAt: any, updatedAt: any): boolean {
  if (!submittedAt || !updatedAt) return false;
  try {
    const submitted = submittedAt.toDate ? submittedAt.toDate().getTime() : new Date(submittedAt).getTime();
    const updated = updatedAt.toDate ? updatedAt.toDate().getTime() : new Date(updatedAt).getTime();
    return updated > submitted + 60000;
  } catch {
    return false;
  }
}

export function CoachSubmissionsSection() {
  const [athletes, setAthletes] = useState<AthleteWithEntries[]>([]);
  const [relayEntries, setRelayEntries] = useState<SubmittedEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');

  useEffect(() => {
    loadSubmissions();
  }, []);

  const loadSubmissions = async () => {
    setLoading(true);
    try {
      const submittedAthletesSnapshot = await getDocs(collection(db, 'coachSubmissions_athletes'));
      const submittedEntriesSnapshot = await getDocs(collection(db, 'coachSubmissions_entries'));

      const athleteData: SubmittedAthlete[] = submittedAthletesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as SubmittedAthlete));

      const entryData: SubmittedEntry[] = submittedEntriesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as SubmittedEntry));

      const athletesWithEntries: AthleteWithEntries[] = athleteData.map(athlete => ({
        ...athlete,
        entries: entryData.filter(entry => entry.athleteId === athlete.id && !entry.isRelay)
      }));

      const relays = entryData.filter(entry => entry.isRelay);

      setAthletes(athletesWithEntries);
      setRelayEntries(relays);
    } catch (error) {
      console.error('Error loading submissions:', error);
      setMessage('Failed to load submissions. Please try again.');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to clear all pending submissions? This action cannot be undone.')) {
      return;
    }

    setClearing(true);
    try {
      const batch = writeBatch(db);

      const athletesSnapshot = await getDocs(collection(db, 'coachSubmissions_athletes'));
      athletesSnapshot.docs.forEach(document => {
        batch.delete(doc(db, 'coachSubmissions_athletes', document.id));
      });

      const entriesSnapshot = await getDocs(collection(db, 'coachSubmissions_entries'));
      entriesSnapshot.docs.forEach(document => {
        batch.delete(doc(db, 'coachSubmissions_entries', document.id));
      });

      await batch.commit();

      await loadSubmissions();
      setMessage('All pending submissions have been cleared successfully.');
      setMessageType('success');
      setTimeout(() => setMessage(''), 5000);
    } catch (error) {
      console.error('Error clearing submissions:', error);
      setMessage('Failed to clear submissions. Please try again.');
      setMessageType('error');
    } finally {
      setClearing(false);
    }
  };

  const groupedBySubmission = athletes.reduce((acc, athlete) => {
    const key = `${athlete.coachName}-${athlete.schoolId}`;
    if (!acc[key]) {
      acc[key] = {
        submissionId: key,
        coachName: athlete.coachName,
        schoolId: athlete.schoolId,
        athletes: [],
        submittedAt: athlete.submittedAt,
        updatedAt: athlete.submittedAt
      };
    }
    acc[key].athletes.push(athlete);
    return acc;
  }, {} as Record<string, any>);

  const submissions = Object.values(groupedBySubmission);
  const totalAthletes = athletes.length;
  const totalEntries = athletes.reduce((sum, a) => sum + a.entries.length, 0);
  const totalRelays = relayEntries.length;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Coach Submissions</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Review and manage coach registration submissions from Firebase
          </p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={loadSubmissions}
            disabled={loading}
            className="flex items-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={handleClearAll}
            disabled={clearing || athletes.length === 0}
            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {clearing ? (
              <>
                <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                Clearing...
              </>
            ) : (
              <>
                <Trash2 className="w-5 h-5 mr-2" />
                Clear All
              </>
            )}
          </button>
        </div>
      </div>

      {message && (
        <div className={`mb-4 p-4 rounded-lg border ${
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

      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/50 rounded-lg">
        <div className="flex items-center">
          <Users className="w-6 h-6 text-blue-500 dark:text-blue-400 mr-4" />
          <div>
            <h4 className="text-lg font-medium text-blue-800 dark:text-blue-200">
              Pending Submissions Summary
            </h4>
            <p className="text-sm text-blue-600 dark:text-blue-300 mt-1">
              {submissions.length > 0 ? (
                <>
                  {submissions.length} submission{submissions.length !== 1 ? 's' : ''} with {' '}
                  {totalAthletes} athlete{totalAthletes !== 1 ? 's' : ''}, {' '}
                  {totalEntries} individual entr{totalEntries !== 1 ? 'ies' : 'y'}, and {' '}
                  {totalRelays} relay entr{totalRelays !== 1 ? 'ies' : 'y'}
                </>
              ) : (
                'No pending submissions found'
              )}
            </p>
          </div>
        </div>
      </div>

      {submissions.length > 0 ? (
        <div className="space-y-4">
          {submissions.map((submission) => {
            const isModified = wasRecentlyModified(submission.submittedAt, submission.updatedAt);

            return (
              <div
                key={submission.submissionId}
                className={`border rounded-lg p-4 ${
                  isModified
                    ? 'border-yellow-300 bg-yellow-50 dark:bg-yellow-900/20 dark:border-yellow-700'
                    : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-lg font-medium text-gray-900 dark:text-white">
                        {submission.coachName}
                      </h4>
                      {isModified && (
                        <span className="flex items-center text-xs px-2 py-1 bg-yellow-200 dark:bg-yellow-800 text-yellow-800 dark:text-yellow-200 rounded-full">
                          <Edit3 className="w-3 h-3 mr-1" />
                          Modified
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {submission.schoolId}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                      Submitted: {formatTimestamp(submission.submittedAt)}
                      {isModified && (
                        <span className="ml-2">
                          • Last modified: {formatTimestamp(submission.updatedAt)}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  {submission.athletes.map((athlete: AthleteWithEntries) => (
                    <div key={athlete.id} className="p-3 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-600">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">
                            {athlete.name}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {athlete.gender === 'M' ? 'Male' : 'Female'} • DOB: {athlete.dateOfBirth}
                          </p>
                        </div>
                      </div>
                      {athlete.entries.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {athlete.entries.map((entry) => (
                            <span
                              key={entry.id}
                              className="px-2 py-1 text-xs rounded-full bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200"
                            >
                              {entry.eventId}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {relayEntries.length > 0 && (
            <div className="mt-4">
              <h4 className="text-md font-medium text-gray-900 dark:text-white mb-3">Relay Entries</h4>
              <div className="space-y-2">
                {relayEntries.map((relay) => (
                  <div key={relay.id} className="p-3 bg-gray-50 dark:bg-gray-700 rounded border border-gray-200 dark:border-gray-600">
                    <p className="text-sm text-gray-900 dark:text-white">
                      <strong>{relay.athleteId}</strong> • {relay.gender === 'M' ? 'Boys' : 'Girls'} {relay.ageGroup} - {relay.eventId}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Submitted: {formatTimestamp(relay.submittedAt)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-8">
          <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            No Pending Submissions
          </h3>
          <p className="text-gray-500 dark:text-gray-400">
            {loading ? 'Loading submissions...' : 'There are currently no pending coach submissions in Firebase.'}
          </p>
        </div>
      )}

      <div className="mt-6 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          <strong>Note:</strong> Submissions stored in Firebase can be edited by coaches before the deadline.
          Modified submissions are highlighted. Use the Import function in the Submissions view to process these entries.
        </p>
      </div>
    </div>
  );
}
