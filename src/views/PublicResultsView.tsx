import React, { useState, useEffect } from 'react';
import { useFirebasePublicData } from '../hooks/useFirebasePublicData';
import { Medal, Clock, ArrowLeft, Share2, Home, Trophy, List, School, Users, Calendar } from 'lucide-react';
import { BibNumberDisplay } from '../components/BibNumberDisplay';
import { PublicEventResults } from '../components/public/PublicEventResults';
import { PublicTeamPoints } from '../components/public/PublicTeamPoints';
import { PublicSearchBar } from '../components/public/PublicSearchBar';
import { useLocation, useNavigate, Link } from 'react-router-dom';

interface PublicResultsViewProps {
  standalone?: boolean;
}

export function PublicResultsView({ standalone = false }: PublicResultsViewProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const firebaseData = useFirebasePublicData();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  
  // Extract eventId from URL if in standalone mode
  // URL format: /public/event/{eventId}
  useEffect(() => {
    if (standalone) {
      const pathParts = location.pathname.split('/');
      if (pathParts.length >= 4 && pathParts[2] === 'event') {
        const eventId = pathParts[3];
        setSelectedEvent(eventId);
      }
    }
  }, [location, standalone]);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setRefreshTrigger(prev => prev + 1);
    }, 10000); // 10 seconds

    return () => clearInterval(interval);
  }, []);
  
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'home' | 'events' | 'results'>('home');
  const [eventTypeFilter, setEventTypeFilter] = useState<'individual' | 'relay' | 'all'>('all');
  const [hasActiveSearch, setHasActiveSearch] = useState(false);
  
  // Extract data from Firebase hook
  const {
    schools,
    athletes,
    trackEvents,
    heats,
    finalPositions,
    finalTimes,
    heatTimes,
    meetName,
    straightFinals,
    relayEntries,
    loading,
    error
  } = firebaseData;
  
  // Create enriched events with result status for dynamic sorting
  const enrichedEvents = trackEvents.map((event: any) => {
    // Check for final results
    const hasFinalResults = Object.keys(finalPositions).some(key =>
      key.startsWith(`${event.id}-`)
    );

    // Check for heat results (times or positions recorded)
    const eventHeats = heats.filter((heat: any) => heat.eventId === event.id);
    const hasHeatResults = eventHeats.some((heat: any) =>
      heat.lanes.some((lane: any) =>
        lane.position !== undefined || heatTimes[`${heat.id}-${lane.athleteId}`]
      )
    );

    // Check if heats are assigned (even without results)
    const hasHeatsAssigned = eventHeats.length > 0;

    // Check for entries
    const hasEntries = event.type === 'relay'
      ? (relayEntries[event.id] || []).length > 0
      : athletes.some((athlete: any) =>
          athlete.events.includes(event.name) &&
          athlete.gender === event.gender &&
          athlete.ageCategory === event.ageGroup
        );

    // Assign priority based on result status
    let priority = 0;
    if (hasFinalResults) priority = 3;
    else if (hasHeatResults) priority = 2;
    else if (hasEntries) priority = 1;

    return {
      ...event,
      hasFinalResults,
      hasHeatResults,
      hasHeatsAssigned,
      hasEntries,
      priority
    };
  });
  
  // Generate a shareable URL for the current view
  const getShareableUrl = () => {
    const baseUrl = window.location.origin;
    
    if (selectedEvent) {
      return `${baseUrl}/public/event/${selectedEvent}`;
    }
    
    return `${baseUrl}/public`;
  };
  
  // Navigate to a standalone view
  const goToStandaloneView = () => {
    const shareableUrl = getShareableUrl();
    // Extract the path from the full URL
    const urlObj = new URL(shareableUrl);
    navigate(urlObj.pathname);
  };
  
  // Handle sharing with Web Share API fallback
  const handleShare = async () => {
    const shareableUrl = getShareableUrl();
    const shareData = {
      title: `${meetName} - Results`,
      text: 'Check out these track and field results!',
      url: shareableUrl
    };

    try {
      // Try to use the Web Share API first
      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        return;
      }
    } catch (error) {
      // If Web Share API fails, fall back to clipboard
      console.log('Web Share API failed, falling back to clipboard');
    }

    // Fallback to copying to clipboard
    try {
      await navigator.clipboard.writeText(shareableUrl);
      alert('Link copied to clipboard!');
    } catch (error) {
      console.error('Could not copy text: ', error);
      // Final fallback - show the URL to the user
      prompt('Copy this link:', shareableUrl);
    }
  };
  
  // Count events with results
  const eventsWithResults = enrichedEvents.map((event: any) => ({
    ...event,
    hasResults: event.hasFinalResults || event.hasHeatResults,
    resultsCount: Object.keys(finalPositions).filter(key => 
      key.startsWith(`${event.id}-`)
    ).length
  }));
  
  // Sort events: priority first (results status), then individual events first, then relay events
  // Within each type, sort by age group, gender, and event name
  const sortedEvents = [...enrichedEvents].sort((a: any, b: any) => {
    // First sort by priority (events with results come first)
    if (a.priority !== b.priority) {
      return b.priority - a.priority; // Higher priority first
    }
    
    // Then separate individual from relay events
    if (a.type === 'relay' && b.type !== 'relay') return 1;
    if (a.type !== 'relay' && b.type === 'relay') return -1;
    
    // Then sort by age group
    const ageOrder = { 'U9': 1, 'U11': 2, 'U13': 3, 'U15': 4, 'Open': 5 };
    const ageCompare = ageOrder[a.ageGroup as keyof typeof ageOrder] - ageOrder[b.ageGroup as keyof typeof ageOrder];
    if (ageCompare !== 0) return ageCompare;
    
    // Then by gender (Female first)
    if (a.gender !== b.gender) {
      return a.gender === 'F' ? -1 : 1;
    }
    
    // Finally by event name
    return a.name.localeCompare(b.name);
  });

  // Separate individual and relay events
  const individualEvents = sortedEvents.filter((event: any) => event.type !== 'relay');
  const relayEvents = sortedEvents.filter((event: any) => event.type === 'relay');
  
  // Filter events based on the current filter
  const filteredEvents = eventTypeFilter === 'all' 
    ? sortedEvents 
    : eventTypeFilter === 'individual' 
      ? individualEvents 
      : relayEvents;
  
  // Calculate meet statistics
  const totalSchools = schools.length;
  const totalAthletes = athletes.length;
  const totalEvents = enrichedEvents.length; // Use enrichedEvents to ensure consistency

  // Count events with final results
  const completedEvents = enrichedEvents.filter((e: any) => e.hasFinalResults).length;

  // Count events in progress: have heats assigned or entries, but no final results yet
  const eventsInProgress = enrichedEvents.filter((e: any) =>
    !e.hasFinalResults && (e.hasHeatsAssigned || e.hasEntries)
  ).length;

  // Gender statistics
  const maleAthletes = athletes.filter((a: any) => a.gender === 'M').length;
  const femaleAthletes = athletes.filter((a: any) => a.gender === 'F').length;

  // Handle event selection in standalone mode
  const handleEventSelect = (eventId: string) => {
    setSelectedEvent(eventId);
    if (standalone) {
      navigate(`/public/event/${eventId}`);
    }
  };

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading results...</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-4">
            <Trophy className="w-12 h-12 mx-auto mb-2" />
            <p className="text-lg font-medium">Unable to load results</p>
          </div>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const renderTabContent = () => {
    if (selectedEvent) {
      return (
        <PublicEventResults 
          eventId={selectedEvent} 
          trackEvents={trackEvents}
          athletes={athletes}
          schools={schools}
          heats={heats}
          finalPositions={finalPositions}
          finalTimes={finalTimes}
          heatTimes={heatTimes}
          straightFinals={straightFinals}
          onBack={() => {
            setSelectedEvent(null);
            if (standalone) {
              navigate('/public');
            }
          }} 
          standalone={standalone}
        />
      );
    }

    switch (activeTab) {
      case 'home':
        return (
          <div className="space-y-8">
            {/* Meet Header */}
            <div className="text-center py-4 bg-white dark:bg-gray-800 rounded-lg shadow-md">
              <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">
                {meetName}
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Track &amp; Field Competition
              </p>
            </div>
            
            {/* Meet Stats */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
              <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-gray-200">Meet Statistics</h3>
              
              {/* Key Stats Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3">
                  <div className="flex items-center">
                    <School className="w-6 h-6 text-blue-600 dark:text-blue-400 mr-2" />
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Schools</p>
                      <p className="text-xl font-bold text-blue-700 dark:text-blue-400">{totalSchools}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3">
                  <div className="flex items-center">
                    <Calendar className="w-6 h-6 text-green-600 dark:text-green-400 mr-2" />
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Events</p>
                      <p className="text-xl font-bold text-green-700 dark:text-green-400">{totalEvents}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-3">
                  <div className="flex items-center">
                    <Users className="w-6 h-6 text-purple-600 dark:text-purple-400 mr-2" />
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Athletes</p>
                      <p className="text-xl font-bold text-purple-700 dark:text-purple-400">{totalAthletes}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-3">
                  <div className="flex items-center">
                    <Trophy className="w-6 h-6 text-orange-600 dark:text-orange-400 mr-2" />
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Completed</p>
                      <p className="text-xl font-bold text-orange-700 dark:text-orange-400">{completedEvents}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Events Progress */}
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Event Progress</h4>
                <div className="flex items-center mb-1">
                  <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3">
                    <div
                      className="bg-gradient-to-r from-green-500 to-green-700 h-3 rounded-full"
                      style={{
                        width: totalEvents > 0
                          ? `${(completedEvents / totalEvents) * 100}%`
                          : '0%'
                      }}
                    ></div>
                  </div>
                </div>
                <div className="flex justify-between text-sm">
                  <div className="text-green-600 dark:text-green-300">
                    <span className="font-medium">{completedEvents}</span> Completed
                  </div>
                  <div className="text-blue-600 dark:text-blue-300">
                    <span className="font-medium">{eventsInProgress}</span> In Progress
                  </div>
                </div>
              </div>
            </div>
            
            {/* Points Standings */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
              <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-gray-200">
                Points Standings
              </h3>
              
              <PublicTeamPoints 
                schools={schools}
                athletes={athletes}
                trackEvents={trackEvents}
                heats={heats}
                finalPositions={finalPositions}
              />
            </div>
          </div>
        );
      
      case 'events':
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-center space-x-2 mb-6">
              <div className="inline-flex rounded-md shadow-sm bg-gray-100 dark:bg-gray-700 p-1">
                <button
                  onClick={() => setEventTypeFilter('all')}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md ${
                    eventTypeFilter === 'all'
                      ? 'bg-white dark:bg-gray-600 text-blue-700 dark:text-blue-400 shadow'
                      : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-650'
                  }`}
                >
                  All Events
                </button>
                <button
                  onClick={() => setEventTypeFilter('individual')}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md ${
                    eventTypeFilter === 'individual'
                      ? 'bg-white dark:bg-gray-600 text-blue-700 dark:text-blue-400 shadow'
                      : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-650'
                  }`}
                >
                  Individual
                </button>
                <button
                  onClick={() => setEventTypeFilter('relay')}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md ${
                    eventTypeFilter === 'relay'
                      ? 'bg-white dark:bg-gray-600 text-blue-700 dark:text-blue-400 shadow'
                      : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-650'
                  }`}
                >
                  Relay
                </button>
              </div>
            </div>
            
            <div>
              {filteredEvents.length > 0 ? (
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
                  {eventTypeFilter !== 'relay' && individualEvents.length > 0 && (
                    <div>
                      <div className="bg-blue-50 dark:bg-blue-900/20 p-3 text-blue-800 dark:text-blue-300 font-medium text-sm">
                        Individual Events
                      </div>
                      {filteredEvents
                        .filter((event: any) => event.type !== 'relay')
                        .map((event: any) => {
                          // Find if there are heats or entries for this event
                          const hasHeats = heats.some((h: any) => h.eventId === event.id);
                          const hasEntries = athletes.some((a: any) => 
                            a.events.includes(event.name) && 
                            a.gender === event.gender && 
                            a.ageCategory === event.ageGroup
                          );
                          
                          // Get number of entries
                          const entriesCount = athletes.filter((a: any) => 
                            a.events.includes(event.name) && 
                            a.gender === event.gender && 
                            a.ageCategory === event.ageGroup
                          ).length;
                          
                          // Get number of results
                          const resultsCount = Object.keys(finalPositions).filter(key => 
                            key.startsWith(`${event.id}-`)
                          ).length;
                          
                          return (
                            <div
                              key={event.id}
                              className="border-b dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors"
                              onClick={() => handleEventSelect(event.id)}
                            >
                              <div className={`p-4 flex items-center ${event.hasFinalResults ? 'bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-400' : ''}`}>
                                <div className="text-gray-400 dark:text-gray-500 mr-3">:</div>
                                <div className="flex-1">
                                  <p className="font-medium text-gray-900 dark:text-white">
                                    {event.gender === 'M' ? 'Boys' : 'Girls'} {event.ageGroup} - {event.name}
                                  </p>
                                  <p className="text-sm text-gray-500 dark:text-gray-400">
                                    {resultsCount > 0 ? (
                                      `${resultsCount} result${resultsCount !== 1 ? 's' : ''}`
                                    ) : hasHeats ? (
                                      "Heats assigned"
                                    ) : hasEntries ? (
                                      `${entriesCount} ${entriesCount === 1 ? 'entry' : 'entries'}`
                                    ) : (
                                      "No entries yet"
                                    )}
                                  </p>
                                </div>
                                <div className="text-blue-600 dark:text-blue-400">
                                  <ArrowLeft className="w-5 h-5 transform rotate-180" />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                  
                  {eventTypeFilter !== 'individual' && relayEvents.length > 0 && (
                    <div>
                      <div className="bg-purple-50 dark:bg-purple-900/20 p-3 text-purple-800 dark:text-purple-300 font-medium text-sm">
                        Relay Events
                      </div>
                      {filteredEvents
                        .filter((event: any) => event.type === 'relay')
                        .map((event: any) => {
                          // Find if there are heats or entries for this event
                          const hasHeats = heats.some((h: any) => h.eventId === event.id);
                          
                          // Count entries from heats for relay events
                          const entriesCount = new Set(
                            heats
                              .filter((h: any) => h.eventId === event.id)
                              .flatMap((h: any) => h.lanes)
                              .map((lane: any) => lane.athleteId)
                          ).size;
                          
                          // Get number of results
                          const resultsCount = Object.keys(finalPositions).filter(key => 
                            key.startsWith(`${event.id}-`)
                          ).length;
                          
                          return (
                            <div
                              key={event.id}
                              className="border-b dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors"
                              onClick={() => handleEventSelect(event.id)}
                            >
                              <div className={`p-4 flex items-center ${event.hasFinalResults ? 'bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-400' : ''}`}>
                                <div className="text-gray-400 dark:text-gray-500 mr-3">:</div>
                                <div className="flex-1">
                                  <p className="font-medium text-gray-900 dark:text-white">
                                    {event.gender === 'M' ? 'Boys' : 'Girls'} {event.ageGroup} - {event.name}
                                  </p>
                                  <p className="text-sm text-gray-500 dark:text-gray-400">
                                    {resultsCount > 0 ? (
                                      `${resultsCount} result${resultsCount !== 1 ? 's' : ''}`
                                    ) : hasHeats ? (
                                      "Heats assigned"
                                    ) : entriesCount > 0 ? (
                                      `${entriesCount} ${entriesCount === 1 ? 'entry' : 'entries'}`
                                    ) : (
                                      "No entries yet"
                                    )}
                                  </p>
                                </div>
                                <div className="text-blue-600 dark:text-blue-400">
                                  <ArrowLeft className="w-5 h-5 transform rotate-180" />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Medal className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-lg font-medium text-gray-900 dark:text-gray-200">No Events Available</h3>
                  <p className="mt-1 text-gray-500 dark:text-gray-400">
                    There are no events in this category yet.
                  </p>
                </div>
              )}
            </div>
          </div>
        );
        
      case 'results':
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-center space-x-2 mb-6">
              <div className="inline-flex rounded-md shadow-sm bg-gray-100 dark:bg-gray-700 p-1">
                <button
                  onClick={() => setEventTypeFilter('all')}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md ${
                    eventTypeFilter === 'all'
                      ? 'bg-white dark:bg-gray-600 text-blue-700 dark:text-blue-400 shadow'
                      : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-650'
                  }`}
                >
                  All Events
                </button>
                <button
                  onClick={() => setEventTypeFilter('individual')}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md ${
                    eventTypeFilter === 'individual'
                      ? 'bg-white dark:bg-gray-600 text-blue-700 dark:text-blue-400 shadow'
                      : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-650'
                  }`}
                >
                  Individual
                </button>
                <button
                  onClick={() => setEventTypeFilter('relay')}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md ${
                    eventTypeFilter === 'relay'
                      ? 'bg-white dark:bg-gray-600 text-blue-700 dark:text-blue-400 shadow'
                      : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-650'
                  }`}
                >
                  Relay
                </button>
              </div>
            </div>
            
            <h3 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-200">Top Finishers</h3>
            
            {eventsWithResults.filter((e: any) => e.hasResults).length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {eventsWithResults
                  .filter((e: any) => e.hasResults)
                  .sort((a: any, b: any) => {
                    // First sort by whether they have final results (final results first)
                    if (a.hasFinalResults && !b.hasFinalResults) return -1;
                    if (!a.hasFinalResults && b.hasFinalResults) return 1;
                    
                    // Then by priority (results status)
                    if (a.priority !== b.priority) {
                      return b.priority - a.priority; // Higher priority first
                    }
                    
                    // Then separate individual from relay events
                    if (a.type === 'relay' && b.type !== 'relay') return 1;
                    if (a.type !== 'relay' && b.type === 'relay') return -1;
                    
                    // Then sort by age group
                    const ageOrder = { 'U9': 1, 'U11': 2, 'U13': 3, 'U15': 4, 'Open': 5 };
                    const ageCompare = ageOrder[a.ageGroup as keyof typeof ageOrder] - ageOrder[b.ageGroup as keyof typeof ageOrder];
                    if (ageCompare !== 0) return ageCompare;
                    
                    // Then by gender (Female first)
                    if (a.gender !== b.gender) {
                      return a.gender === 'F' ? -1 : 1;
                    }
                    
                    // Finally by event name
                    return a.name.localeCompare(b.name);
                  })
                  .filter((event: any) => 
                    eventTypeFilter === 'all' || 
                    (eventTypeFilter === 'individual' && event.type !== 'relay') ||
                    (eventTypeFilter === 'relay' && event.type === 'relay')
                  )
                  .map((event: any) => (
                    <div 
                      key={event.id} 
                      className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
                      onClick={() => handleEventSelect(event.id)}
                    >
                      <div className={`p-4 border-b dark:border-gray-700 ${
                        event.hasFinalResults 
                          ? 'bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-400' 
                          : event.gender === 'F' 
                            ? 'bg-pink-50 dark:bg-pink-900/20' 
                            : 'bg-blue-50 dark:bg-blue-900/20'
                      }`}>
                        <h3 className="font-medium dark:text-white">
                          {event.gender === 'M' ? 'Boys' : 'Girls'} {event.ageGroup} - {event.name}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {event.type === 'relay' ? 'Relay' : 'Individual'} • {event.resultsCount} result{event.resultsCount !== 1 ? 's' : ''}
                        </p>
                      </div>
                      
                      {/* Show top 3 finishers */}
                      <div className="p-3 dark:text-gray-200">
                        <TopThreeFinishers 
                          eventId={event.id}
                          isRelay={event.type === 'relay'}
                          finalPositions={finalPositions}
                          athletes={athletes}
                          schools={schools}
                          heats={heats}
                          finalTimes={finalTimes}
                        />
                      </div>
                    </div>
                  ))
                }
              </div>
            ) : (
              <div className="text-center py-12">
                <Trophy className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-lg font-medium text-gray-900 dark:text-gray-200">No Results Available</h3>
                <p className="mt-1 text-gray-500 dark:text-gray-400">
                  There are no event results published yet.
                </p>
              </div>
            )}
          </div>
        );
        
      default:
        return null;
    }
  };
  
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900" id="public-content">
      <header className="bg-white dark:bg-gray-800 shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6">
          <div className="flex flex-col items-start">
            <h1 className="text-2xl font-bold text-blue-800 dark:text-blue-400">
              TrackMaster Pro
            </h1>
          </div>
          
          <div className="absolute top-4 right-4 flex space-x-2">
            {!standalone && (
              <button 
                onClick={goToStandaloneView}
                className="flex items-center px-2 py-1 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
                title="Go to standalone view"
              >
                <Share2 className="w-4 h-4 mr-1" />
                Standalone View
              </button>
            )}
            
            <button 
              onClick={handleShare}
              className="flex items-center px-2 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              title="Share results"
            >
              <Share2 className="w-4 h-4 mr-1" />
              Share
            </button>
          </div>
        </div>
        
        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 border-b dark:border-gray-700">
          <div className="flex space-x-1">
            <button
              onClick={() => {
                setActiveTab('home');
                setSelectedEvent(null);
                if (standalone) navigate('/public');
              }}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg ${
                activeTab === 'home' && !selectedEvent
                  ? 'bg-white dark:bg-gray-800 text-blue-700 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-500'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              <div className="flex items-center">
                <Home className="w-4 h-4 mr-2" />
                Home
              </div>
            </button>
            <button
              onClick={() => {
                setActiveTab('events');
                setSelectedEvent(null);
                if (standalone) navigate('/public');
              }}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg ${
                activeTab === 'events' && !selectedEvent
                  ? 'bg-white dark:bg-gray-800 text-blue-700 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-500'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              <div className="flex items-center">
                <List className="w-4 h-4 mr-2" />
                Results
              </div>
            </button>
            <button
              onClick={() => {
                setActiveTab('results');
                setSelectedEvent(null);
                if (standalone) navigate('/public');
              }}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg ${
                activeTab === 'results' && !selectedEvent
                  ? 'bg-white dark:bg-gray-800 text-blue-700 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-500'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              <div className="flex items-center">
                <Trophy className="w-4 h-4 mr-2" />
                Top Finishers
              </div>
            </button>
            
            {!standalone && (
              <Link
                to="/"
                className="ml-auto px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700 rounded-t-lg"
              >
                <div className="flex items-center">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Admin
                </div>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6">
        {/* Search Bar - only show when not viewing a specific event */}
        {!selectedEvent && (
          <PublicSearchBar
            athletes={athletes}
            schools={schools}
            trackEvents={trackEvents}
            heats={heats}
            finalPositions={finalPositions}
            finalTimes={finalTimes}
            heatTimes={heatTimes}
            onEventSelect={handleEventSelect}
            onSearchStateChange={setHasActiveSearch}
          />
        )}

        {/* Only show tab content when there's no active search */}
        {!hasActiveSearch && renderTabContent()}
      </main>
      
      <footer className="bg-gray-100 dark:bg-gray-800 mt-12">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 text-center text-gray-500 dark:text-gray-400 text-sm">
          <p>Powered by TrackMaster Pro</p>
        </div>
      </footer>
    </div>
  );
}

function TopThreeFinishers({ 
  eventId, 
  isRelay, 
  finalPositions, 
  athletes, 
  schools, 
  heats,
  finalTimes = {}
}: TopThreeFinishersProps) {
  // Get all lanes from heats for this event
  const eventHeats = heats.filter((heat: any) => heat.eventId === eventId);
  const allLanes = eventHeats.flatMap((heat: any) => heat.lanes);
  
  // Get finalists with positions
  const finalists = allLanes
    .filter(lane => {
      const position = finalPositions[`${eventId}-${lane.athleteId}`];
      return position !== undefined && typeof position === 'number' && position <= 3;
    })
    .map(lane => {
      const position = finalPositions[`${eventId}-${lane.athleteId}`];
      const time = finalTimes[`${eventId}-${lane.athleteId}`];
      
      if (isRelay) {
        const school = schools.find((s: any) => s.id === lane.athleteId);
        return {
          athleteId: lane.athleteId,
          position,
          name: school?.name || 'Unknown Team',
          school: school?.name || 'Unknown Team',
          time
        };
      } else {
        const athlete = athletes.find((a: any) => a.id === lane.athleteId);
        const school = schools.find((s: any) => s.id === athlete?.schoolId);
        return {
          athleteId: lane.athleteId,
          position,
          name: athlete?.name || 'Unknown Athlete',
          school: school?.name || 'Unknown Team',
          time
        };
      }
    })
    .sort((a, b) => (a.position as number) - (b.position as number));
  
  // Fill any missing positions with placeholders
  const topThree = Array(3).fill(null).map((_, index) => {
    const position = index + 1;
    const finalist = finalists.find(f => f.position === position);
    
    return finalist || { 
      position, 
      name: '---', 
      athleteId: `placeholder-${position}`, 
      school: undefined,
      time: undefined 
    };
  });
  
  const getMedalColor = (position: number) => {
    switch (position) {
      case 1: return 'text-yellow-500';
      case 2: return 'text-gray-400';
      case 3: return 'text-orange-500';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="space-y-2">
      {topThree.map((finalist) => (
        <div 
          key={finalist.athleteId}
          className={`flex items-center py-1 ${finalist.name === '---' ? 'opacity-50' : ''}`}
        >
          <div className={`flex items-center ${getMedalColor(finalist.position)}`}>
            <Medal className="w-4 h-4 mr-1" />
            <span className="font-medium">{finalist.position}</span>
          </div>
          <div className="ml-4 flex-1 truncate">
            {finalist.name}
          </div>
          <div className="flex items-center">
            {finalist.school && (
              <span className="text-xs text-gray-500 dark:text-gray-400 mr-2">
                {finalist.school}
              </span>
            )}
            {finalist.time && (
              <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center">
                <Clock className="w-3 h-3 mr-1" />
                {finalist.time}
              </span>
            )}
          </div>
        </div>
      ))}
      
      {finalists.length === 0 && (
        <div className="text-center py-2 text-gray-500 dark:text-gray-400 text-sm">
          No medal positions recorded yet
        </div>
      )}
    </div>
  );
}

// Define a proper interface for finalists
interface TopFinalist {
  athleteId: string;
  position: number;
  name: string;
  bibNumber?: number;
  time?: string;
}

interface TopThreeFinishersProps {
  eventId: string;
  isRelay: boolean;
  finalPositions: Record<string, any>;
  finalTimes?: Record<string, string>;
  athletes: any[];
  schools: any[];
  heats: any[];
}