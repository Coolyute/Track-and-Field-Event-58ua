import React, { useState, useEffect, useRef } from 'react';
import { X, UserMinus, AlertCircle, Clock } from 'lucide-react';
import { Athlete, School } from '../types';
import { AthleteSelector } from './heats/AthleteSelector';
import { BibNumberDisplay } from './BibNumberDisplay';

interface HeatLaneProps {
  lane: {
    lane: number;
    athleteId: string;
    position?: number | 'DNS' | 'DNF' | 'DQ';
    time?: string;
  };
  participant: (Athlete | School) | undefined;
  team: School | undefined;
  isEditing: boolean;
  onPositionChange: (position: number | 'DNS' | 'DNF' | 'DQ' | undefined) => void;
  onRemoveAthlete: () => void;
  onLaneClick: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTableRowElement>) => void;
  isRelay?: boolean;
  eventId: string;
  onAthleteChange?: (athleteId: string) => void;
  'data-lane-index'?: number;
  isFocused?: boolean;
  timeMode?: boolean;
  onTimeChange?: (time: string) => void;
}

export function HeatLane({
  lane,
  participant,
  team,
  isEditing,
  onPositionChange,
  onRemoveAthlete,
  onLaneClick,
  onKeyDown,
  isRelay = false,
  eventId,
  onAthleteChange,
  'data-lane-index': laneIndex,
  isFocused,
  timeMode = false,
  onTimeChange
}: HeatLaneProps) {
  const [showAthleteSelector, setShowAthleteSelector] = useState(false);
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [isEditingTime, setIsEditingTime] = useState(false);
  const [tempTime, setTempTime] = useState(lane.time || '');
  const statusMenuRef = useRef<HTMLDivElement>(null);

  // Add click-outside handler for status menu
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (statusMenuRef.current && !statusMenuRef.current.contains(e.target as Node)) {
        setShowStatusMenu(false);
      }
    }
    
    if (showStatusMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showStatusMenu]);

  const getStatusStyle = (status: number | string | undefined) => {
    switch (status) {
      case 'DNS':
        return 'bg-gray-100 text-gray-800';
      case 'DNF':
        return 'bg-orange-100 text-orange-800';
      case 'DQ':
        return 'bg-red-100 text-red-800';
      default:
        return '';
    }
  };

  const renderPosition = () => {
    if (typeof lane.position === 'number') {
      return lane.position;
    }
    if (lane.position === 'DNS' || lane.position === 'DNF' || lane.position === 'DQ') {
      return (
        <span className={`px-1.5 py-0.5 rounded-full text-xs font-medium ${getStatusStyle(lane.position)}`}>
          {lane.position}
        </span>
      );
    }
    return '-';
  };

  const statusOptions = [
    { value: 'DNS', label: 'Did Not Start', color: 'bg-gray-100 text-gray-800' },
    { value: 'DNF', label: 'Did Not Finish', color: 'bg-orange-100 text-orange-800' },
    { value: 'DQ', label: 'Disqualified', color: 'bg-red-100 text-red-800' }
  ];

  const handleTimeBlur = () => {
    if (onTimeChange && tempTime.trim() !== lane.time) {
      onTimeChange(tempTime.trim());
    }
    setIsEditingTime(false);
  };

  const handleTimeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      if (onTimeChange && tempTime !== lane.time) {
        onTimeChange(tempTime);
      }
      setIsEditingTime(false);
    }
  };

  return (
    <tr
      className={`${isEditing ? 'ring-2 ring-blue-500' : ''} hover:bg-gray-50 ${isFocused ? 'bg-blue-50' : ''}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onClick={onLaneClick}
      data-lane-index={laneIndex}
    >
      <td className="px-3 py-1.5 whitespace-nowrap">
        <span className="text-sm font-medium text-gray-900">{lane.lane}</span>
      </td>
      {!isRelay && (
        <>
          <td className="px-3 py-1.5 whitespace-nowrap">
            <div 
              className="text-sm font-medium text-gray-900 cursor-pointer hover:text-blue-600"
              onClick={(e) => {
                e.stopPropagation();
                setShowAthleteSelector(true);
              }}
            >
              {'name' in (participant || {}) ? participant?.name : ''}
            </div>
            {showAthleteSelector && onAthleteChange && (
              <AthleteSelector
                currentAthleteId={lane.athleteId}
                eventId={eventId}
                onAthleteChange={onAthleteChange}
                onClose={() => setShowAthleteSelector(false)}
              />
            )}
          </td>
          <td className="px-3 py-1.5 whitespace-nowrap">
            {participant && 'bibNumber' in participant && (
              <BibNumberDisplay bibNumber={participant.bibNumber} />
            )}
          </td>
        </>
      )}
      <td className="px-3 py-1.5 whitespace-nowrap">
        <div className="text-sm text-gray-500">{team?.name || '-'}</div>
      </td>
      <td className="px-3 py-1.5 whitespace-nowrap">
        <div className="flex items-center space-x-2">
          <div className="flex items-center min-w-[60px] relative">
            <div
              className="cursor-pointer flex items-center space-x-1"
              onClick={(e) => {
                e.stopPropagation();
                if (timeMode && lane.position === 'DNS') return;
                setShowStatusMenu(!showStatusMenu);
              }}
            >
              <span>{renderPosition()}</span>
              <AlertCircle className="w-3.5 h-3.5 text-gray-400 hover:text-gray-600" />
            </div>
            {showStatusMenu && (
              <div 
                ref={statusMenuRef}
                className="absolute top-full left-1/2 transform -translate-x-1/2 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 z-50"
              >
                <div className="flex flex-col">
                  {statusOptions.map(option => (
                    <button
                      key={option.value}
                      className={`px-3 py-1.5 text-xs hover:bg-gray-50 ${option.color} first:rounded-t-lg last:rounded-b-lg border-b last:border-b-0 border-gray-100`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onPositionChange(option.value as 'DNS' | 'DNF' | 'DQ');
                        if (timeMode && onTimeChange && option.value === 'DNS') {
                          onTimeChange(''); // Clear time for DNS
                        }
                        setShowStatusMenu(false);
                      }}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          {lane.position && !timeMode && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onPositionChange(undefined);
              }}
              className="text-gray-400 hover:text-red-500"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </td>
      {timeMode && (
        <td className="px-3 py-1.5 whitespace-nowrap">
          {isEditingTime ? (
            <input
              type="text"
              value={tempTime}
              onChange={(e) => setTempTime(e.target.value)}
              onBlur={handleTimeBlur}
              onKeyDown={handleTimeKeyDown}
              onClick={(e) => e.stopPropagation()}
              className="w-24 px-2 py-1 text-sm border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="mm:ss.ms"
              autoFocus
              disabled={lane.position === 'DNS'}
            />
          ) : (
            <div 
              className={`flex items-center space-x-1 text-sm cursor-pointer hover:text-blue-600 ${lane.position === 'DNS' ? 'opacity-50 cursor-not-allowed' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                if (lane.position !== 'DNS') {
                  setIsEditingTime(true);
                  setTempTime(lane.time || '');
                }
              }}
            >
              <Clock className="w-3.5 h-3.5 text-gray-400" />
              <span>{lane.time || '-'}</span>
            </div>
          )}
        </td>
      )}
      <td className="px-3 py-1.5 whitespace-nowrap text-right">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemoveAthlete();
          }}
          className="text-red-400 hover:text-red-600"
          title={`Remove ${isRelay ? 'school' : 'athlete'}`}
        >
          <UserMinus className="w-3.5 h-3.5" />
        </button>
      </td>
    </tr>
  );
}