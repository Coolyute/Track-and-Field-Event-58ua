import React, { useState, useEffect, useRef, useMemo } from 'react';
import { X, UserPlus, AlertCircle, Search, Pencil, Clock } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { BibNumberDisplay } from '../BibNumberDisplay';
import { AthleteSelector } from '../heats/AthleteSelector';
import { isDistanceEvent } from '../../utils/eventValidation';

interface Finalist {
  athleteId: string;
  finalLane: number;
  name: string;
  school: string;
  bibNumber?: number;
  finalPosition?: number | 'DNS' | 'DNF' | 'DQ';
  measurement?: string;
  time?: string;
  isStraightFinal?: boolean;
  eventName?: string;
}

interface FinalsTableProps {
  finalists: Finalist[];
  isRelay: boolean;
  editingPosition: { athleteId: string; position?: number | 'DNS' | 'DNF' | 'DQ' } | null;
  onPositionChange: (athleteId: string, position?: number | 'DNS' | 'DNF' | 'DQ', measurement?: string) => void;
  onLaneClick: (athleteId: string, position?: number | 'DNS' | 'DNF' | 'DQ') => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTableRowElement>, athleteId: string, index: number) => void;
  onAthleteChange?: (oldAthleteId: string, newAthleteId: string) => void;
  eventId: string;
  isStraightFinal?: boolean;
  isFieldEvent?: boolean;
  eventName?: string;
  timeMode?: boolean;
  onTimeChange?: (athleteId: string, time: string) => void;
}

const getPositionStyle = (position?: number | 'DNS' | 'DNF' | 'DQ'): string => {
  if (!position) return '';
  
  switch (position) {
    case 'DNS':
      return 'bg-gray-100';
    case 'DNF':
      return 'bg-red-50';
    case 'DQ':
      return 'bg-yellow-50';
    case 1:
      return 'bg-yellow-50 font-bold';
    case 2:
      return 'bg-gray-50 font-semibold';
    case 3:
      return 'bg-orange-50 font-semibold';
    default:
      return '';
  }
};

const statusOptions = [
  { value: 'DNS', label: 'Did Not Start', color: 'text-gray-600' },
  { value: 'DNF', label: 'Did Not Finish', color: 'text-red-600' },
  { value: 'DQ', label: 'Disqualified', color: 'text-yellow-600' }
];

const renderPosition = (position?: number | 'DNS' | 'DNF' | 'DQ'): string => {
  if (!position) return '-';
  return position.toString();
};

export function FinalsTable({ 
  finalists, 
  isRelay,
  editingPosition,
  onPositionChange,
  onLaneClick,
  onKeyDown,
  onAthleteChange,
  eventId,
  isStraightFinal,
  isFieldEvent,
  eventName,
  timeMode = false,
  onTimeChange
}: FinalsTableProps) {
  const { athletes, trackEvents } = useData();
  const [substitutingAthlete, setSubstitutingAthlete] = useState<string | null>(null);
  const [showStatusMenu, setShowStatusMenu] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const [editingMeasurement, setEditingMeasurement] = useState<string | null>(null);
  const [measurementValue, setMeasurementValue] = useState('');
  const [focusedIndex, _setFocusedIndex] = useState<number | null>(null);
  const [editingName, setEditingName] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [dropdownStyle, setDropdownStyle] = useState({});
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const measurementRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [editingTime, setEditingTime] = useState<string | null>(null);
  const [timeValue, setTimeValue] = useState('');
  const timeRefs = useRef<(HTMLInputElement | null)[]>([]);
  const statusMenuRef = useRef<HTMLDivElement>(null);
  
  // Get the current event details
  const selectedEventDetails = trackEvents.find(e => e.id === eventId);
  
  useEffect(() => {
    measurementRefs.current = finalists.map(() => null);
    timeRefs.current = finalists.map(() => null);
  }, [finalists.length]);

  // Close status menu when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (statusMenuRef.current && !statusMenuRef.current.contains(e.target as Node)) {
        setShowStatusMenu(null);
      }
    }
    
    if (showStatusMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showStatusMenu]);

  const handleMeasurementKeyDown = (e: React.KeyboardEvent, athleteId: string, index: number) => {
    switch (e.key) {
      case 'Enter':
        e.preventDefault();
        handleMeasurementChange(athleteId, measurementValue);
        setEditingMeasurement(null);
        if (index < finalists.length - 1) {
          setEditingMeasurement(finalists[index + 1].athleteId);
          setMeasurementValue(finalists[index + 1].measurement || '');
          setTimeout(() => measurementRefs.current[index + 1]?.focus(), 0);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setEditingMeasurement(null);
        setMeasurementValue('');
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (index > 0) {
          setEditingMeasurement(finalists[index - 1].athleteId);
          setMeasurementValue(finalists[index - 1].measurement || '');
          setTimeout(() => measurementRefs.current[index - 1]?.focus(), 0);
        }
        break;
      case 'ArrowDown':
        e.preventDefault();
        if (index < finalists.length - 1) {
          setEditingMeasurement(finalists[index + 1].athleteId);
          setMeasurementValue(finalists[index + 1].measurement || '');
          setTimeout(() => measurementRefs.current[index + 1]?.focus(), 0);
        }
        break;
    }
  };

  const handleTimeKeyDown = (e: React.KeyboardEvent, athleteId: string, index: number) => {
    e.stopPropagation(); // Stop event propagation to prevent table navigation
    
    switch (e.key) {
      case 'Enter':
        e.preventDefault();
        handleTimeChange(athleteId, timeValue);
        setEditingTime(null);
        if (index < finalists.length - 1) {
          setEditingTime(finalists[index + 1].athleteId);
          setTimeValue(finalists[index + 1].time || '');
          setTimeout(() => timeRefs.current[index + 1]?.focus(), 0);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setEditingTime(null);
        setTimeValue('');
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (index > 0) {
          setEditingTime(finalists[index - 1].athleteId);
          setTimeValue(finalists[index - 1].time || '');
          setTimeout(() => timeRefs.current[index - 1]?.focus(), 0);
        }
        break;
      case 'ArrowDown':
        e.preventDefault();
        if (index < finalists.length - 1) {
          setEditingTime(finalists[index + 1].athleteId);
          setTimeValue(finalists[index + 1].time || '');
          setTimeout(() => timeRefs.current[index + 1]?.focus(), 0);
        }
        break;
    }
  };

  const handleTimeChange = (athleteId: string, value: string) => {
    if (onTimeChange && value !== finalists.find(f => f.athleteId === athleteId)?.time) {
      onTimeChange(athleteId, value.trim());
    }
  };

  const handleMeasurementChange = (athleteId: string, value: string) => {
    const trimmedValue = value.trim();
    if (!trimmedValue) {
      onPositionChange(athleteId, undefined, '');
      return;
    }

    const cleanValue = value.replace(/[^\d.]/g, '');
    const numberValue = parseFloat(cleanValue);
    if (!isNaN(numberValue)) {
      const formattedValue = numberValue.toFixed(2);
      onPositionChange(athleteId, undefined, formattedValue);
    }
  };

  const handleStatusClick = (e: React.MouseEvent, athleteId: string) => {
    e.stopPropagation();
    
    // Toggle the menu - close if already open for this athlete
    if (showStatusMenu === athleteId) {
      setShowStatusMenu(null);
      return;
    }
    
    // Otherwise open the menu
    const rect = e.currentTarget.getBoundingClientRect();
    setMenuPosition({
      top: rect.bottom + window.scrollY,
      left: rect.left + window.scrollX
    });
    setShowStatusMenu(athleteId);
  };

  const handleEditStart = (athleteId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingName(athleteId);
    setSearchTerm('');
    
    const buttonElement = e.currentTarget as HTMLElement;
    const rect = buttonElement.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const dropdownHeight = 240; // Approximate height of dropdown
    
    // Position dropdown above if there's not enough space below
    const positionAbove = spaceBelow < dropdownHeight;
    
    const newDropdownStyle = positionAbove ? {
      bottom: '100%',
      marginBottom: '8px'
    } : {
      top: '100%',
      marginTop: '8px'
    };
    
    setDropdownStyle(newDropdownStyle);
    
    setTimeout(() => searchRef.current?.focus(), 0);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Stop propagation to prevent table navigation from interfering with text input
    e.stopPropagation();
    
    // Handle specific keys for the search input
    if (e.key === 'Escape') {
      e.preventDefault();
      handleCancel();
    }
    // Allow all other keys (including Backspace, Delete, etc.) to work normally for text input
  };
  const handleCancel = () => {
    setEditingName(null);
    setSearchTerm('');
  };

  const handleSelectAthlete = (oldAthleteId: string, newAthleteName: string) => {
    if (onAthleteChange) {
      const newAthlete = athletes.find(a => a.name === newAthleteName);
      if (newAthlete) {
        onAthleteChange(oldAthleteId, newAthlete.id);
      }
    }
    setEditingName(null);
    setSearchTerm('');
  };

  const filteredAthletes = useMemo(() => {
    if (!selectedEventDetails) return [];
    
    const isDistanceEvent = selectedEventDetails.name.includes('1200m') || selectedEventDetails.name.includes('800m');
    
    return athletes
      .filter(athlete => {
        // Filter by search term
        if (!athlete.name.toLowerCase().includes(searchTerm.toLowerCase())) {
          return false;
        }
        
        // Filter by event gender
        if (athlete.gender !== selectedEventDetails.gender) {
          return false;
        }
        
        // Filter by age eligibility
        if (isDistanceEvent) {
          // For distance events, allow U11, U13, and U15 athletes (ages 11-15)
          if (!['U11', 'U13', 'U15'].includes(athlete.ageCategory)) {
            return false;
          }
        } else {
          // For regular events, must match exact age group
          if (athlete.ageCategory !== selectedEventDetails.ageGroup) {
            return false;
          }
        }
        
        // Exclude athletes already in the finalists list (except the one being edited)
        const isAlreadyInFinalists = finalists.some(f => f.athleteId === athlete.id);
        const isCurrentlyBeingEdited = editingName && finalists.find(f => f.athleteId === editingName);
        
        if (isAlreadyInFinalists && (!isCurrentlyBeingEdited || athlete.id !== editingName)) {
          return false;
        }
        
        return true;
      })
      .slice(0, 10);
  }, [athletes, selectedEventDetails, searchTerm, finalists, editingName]);

  const isDistanceRace = eventName ? isDistanceEvent(eventName) : false;
  const showActions = !isRelay && isStraightFinal && !isDistanceRace && !isFieldEvent;

  // Sort finalists by position when in time mode
  const sortedFinalists = timeMode 
    ? [...finalists].sort((a, b) => {
        // If both have positions, sort by position
        if (a.finalPosition && b.finalPosition) {
          // If either is a special status (DNS, DNF, DQ), put at the end
          const isASpecial = typeof a.finalPosition === 'string';
          const isBSpecial = typeof b.finalPosition === 'string';
          
          if (isASpecial && !isBSpecial) return 1;
          if (!isASpecial && isBSpecial) return -1;
          if (isASpecial && isBSpecial) {
            // Sort DNS, DNF, DQ alphabetically if both are special statuses
            return (a.finalPosition as string).localeCompare(b.finalPosition as string);
          }

          return (a.finalPosition as number) - (b.finalPosition as number);
        }
        // If only one has position, put the one with position first
        if (a.finalPosition) return -1;
        if (b.finalPosition) return 1;
        // If neither has position, sort by lane number
        return a.finalLane - b.finalLane;
      })
    : finalists;

  return (
    <div className="bg-white rounded-lg shadow-lg overflow-hidden">
      <table className="min-w-full">
        <thead>
          <tr className="bg-gray-50">
            {!isDistanceRace && (
              <th className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                {isFieldEvent ? 'Order' : 'Lane'}
              </th>
            )}
            {!isRelay && (
              <th className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bib #</th>
            )}
            <th className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              {isRelay ? 'School' : 'Name'}
            </th>
            {!isRelay && (
              <th className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">School</th>
            )}
            <th className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Position</th>
            {timeMode && (
              <th className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
            )}
            {isFieldEvent && (
              <th className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Measurement</th>
            )}
            {showActions && (
              <th className="px-3 py-1.5 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            )}
          </tr>
        </thead>
        <tbody>
          {sortedFinalists.map((lane, index) => {
            const isEditing = editingPosition?.athleteId === lane.athleteId;
            const isEditingName = editingName === lane.athleteId;
            const isEditingTimeValue = editingTime === lane.athleteId;
            const isFocused = focusedIndex === index;
            
            return (
              <tr 
                key={`${lane.athleteId}-${lane.finalLane}`}
                className={`${getPositionStyle(lane.finalPosition)} ${isEditing ? 'ring-2 ring-blue-500' : ''} ${isFocused ? 'bg-blue-50' : ''}`}
                tabIndex={0}
                onClick={() => onLaneClick(lane.athleteId, lane.finalPosition)}
                onKeyDown={(e) => onKeyDown(e, lane.athleteId, index)}
              >
                {!isDistanceRace && (
                  <td className="px-3 py-1.5">
                    {isFieldEvent ? index + 1 : lane.finalLane}
                  </td>
                )}
                {!isRelay && (
                  <td className="px-3 py-1.5">
                    <BibNumberDisplay bibNumber={lane.bibNumber} />
                  </td>
                )}
                <td className="px-3 py-1.5">
                  {isRelay ? (
                    lane.name
                  ) : (
                    <div className="relative">
                      {isEditingName && isStraightFinal ? (
                        <div ref={dropdownRef} className="relative">
                          <div className="relative">
                            <input
                              ref={searchRef}
                              type="text"
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                              onKeyDown={handleSearchKeyDown}
                              placeholder="Search athletes..."
                              className="w-full pl-8 pr-8 py-1.5 text-sm border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2 top-2" />
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCancel();
                              }}
                              className="absolute right-2 top-2 p-0.5 text-gray-400 hover:text-gray-600"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div 
                            className="absolute z-50 w-full bg-white rounded-md shadow-lg border border-gray-200 max-h-[240px] overflow-y-auto"
                            style={{
                              ...dropdownStyle
                            }}
                          >
                            {filteredAthletes.map((athlete, index) => (
                              <button
                                key={index}
                                className="w-full text-left px-3 py-1.5 text-sm hover:bg-gray-50 flex items-center justify-between border-b last:border-b-0"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (onAthleteChange) {
                                    onAthleteChange(lane.athleteId, athlete.id);
                                  }
                                  setEditingName(null);
                                  setSearchTerm('');
                                }}
                              >
                                <span>{athlete.name}</span>
                                <span className="text-gray-400">
                                  #{athlete.bibNumber?.toString().padStart(4, '0')}
                                </span>
                              </button>
                            ))}
                            {filteredAthletes.length === 0 && (
                              <div className="px-3 py-2 text-sm text-gray-500">
                                {searchTerm ? 'No matching athletes found' : 
                                  selectedEventDetails?.name.includes('1200m') || selectedEventDetails?.name.includes('800m') 
                                    ? `No eligible ${selectedEventDetails?.gender === 'M' ? 'boys' : 'girls'} (U11-U15) athletes available`
                                    : `No eligible ${selectedEventDetails?.gender === 'M' ? 'boys' : 'girls'} ${selectedEventDetails?.ageGroup} athletes available`
                                }
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center">
                          <div className="text-sm font-medium text-gray-900">{lane.name}</div>
                          {isStraightFinal && (
                            <button
                              onClick={(e) => handleEditStart(lane.athleteId, e)}
                              className="ml-1 p-0.5 text-gray-400 hover:text-gray-600"
                              title="Edit name"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </td>
                {!isRelay && <td className="px-3 py-1.5">{lane.school}</td>}
                <td className="px-3 py-1.5">
                  <div className="flex items-center space-x-2">
                    <div className="flex items-center min-w-[60px] relative">
                      <div
                        className="cursor-pointer flex items-center space-x-1"
                        onClick={(e) => {
                          handleStatusClick(e, lane.athleteId);
                        }}
                      >
                        <span>{renderPosition(lane.finalPosition)}</span>
                        <AlertCircle className="w-3.5 h-3.5 text-gray-400 hover:text-gray-600" />
                      </div>
                    </div>
                    {lane.finalPosition && !timeMode && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onPositionChange(lane.athleteId, undefined);
                        }}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
                {timeMode && (
                  <td className="px-3 py-1.5">
                    {isEditingTimeValue ? (
                      <input
                        ref={(el) => timeRefs.current[index] = el}
                        type="text"
                        value={timeValue}
                        onChange={(e) => setTimeValue(e.target.value)}
                        onKeyDown={(e) => handleTimeKeyDown(e, lane.athleteId, index)}
                        onBlur={() => {
                          handleTimeChange(lane.athleteId, timeValue);
                          setEditingTime(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-24 px-2 py-1 text-sm border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="mm:ss.ms"
                        autoFocus
                        disabled={lane.finalPosition === 'DNS'}
                      />
                    ) : (
                      <div 
                        className={`flex items-center space-x-1 text-sm cursor-pointer hover:text-blue-600 ${lane.finalPosition === 'DNS' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (lane.finalPosition !== 'DNS') {
                            setEditingTime(lane.athleteId);
                            setTimeValue(lane.time || '');
                          }
                        }}
                      >
                        <Clock className="w-3.5 h-3.5 text-gray-400" />
                        <span>{lane.time || '-'}</span>
                      </div>
                    )}
                  </td>
                )}
                {isFieldEvent && (
                  <td className="px-3 py-1.5">
                    <div className="flex items-center space-x-2">
                      {editingMeasurement === lane.athleteId ? (
                        <input
                          ref={(el) => measurementRefs.current[index] = el}
                          type="text"
                          value={measurementValue}
                          onChange={(e) => setMeasurementValue(e.target.value)}
                          onKeyDown={(e) => handleMeasurementKeyDown(e, lane.athleteId, index)}
                          onBlur={() => {
                            handleMeasurementChange(lane.athleteId, measurementValue);
                            setEditingMeasurement(null);
                          }}
                          className="w-20 px-2 py-1 text-sm border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                          autoFocus
                        />
                      ) : (
                        <>
                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingMeasurement(lane.athleteId);
                              setMeasurementValue(lane.measurement || '');
                            }}
                            className="cursor-pointer hover:text-blue-600"
                          >
                            {lane.measurement || '-'}
                          </div>
                          {lane.measurement && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onPositionChange(lane.athleteId, undefined, '');
                              }}
                              className="text-gray-400 hover:text-red-500"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                )}
                {showActions && (
                  <td className="px-3 py-1.5 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSubstitutingAthlete(lane.athleteId);
                      }}
                      className="text-blue-600 hover:text-blue-800 flex items-center justify-center"
                      title="Substitute Athlete"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {showStatusMenu && (
        <div
          ref={statusMenuRef}
          className="fixed z-[1000] bg-white rounded-lg shadow-lg border border-gray-200"
          style={{
            top: menuPosition.top,
            left: menuPosition.left,
            width: '192px'
          }}
        >
          {statusOptions.map(option => (
            <button
              key={option.value}
              className={`w-full text-left px-3 py-1.5 text-sm hover:bg-gray-50 ${option.color}`}
              onClick={(e) => {
                e.stopPropagation();
                onPositionChange(showStatusMenu, option.value as 'DNS' | 'DNF' | 'DQ');
                
                // If DNS is selected and we're in time mode, clear the time
                if (timeMode && onTimeChange && option.value === 'DNS') {
                  onTimeChange(showStatusMenu, '');
                }
                
                setShowStatusMenu(null);
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      {substitutingAthlete && onAthleteChange && !isDistanceRace && !isFieldEvent && (
        <AthleteSelector
          currentAthleteId={substitutingAthlete}
          eventId={eventId}
          onAthleteChange={(newAthleteId) => onAthleteChange(substitutingAthlete, newAthleteId)}
          onClose={() => setSubstitutingAthlete(null)}
        />
      )}
    </div>
  );
}