import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { HeatLane } from './HeatLane';
import { Athlete, School } from '../types';

interface HeatCardProps {
  heat: {
    id: string;
    eventId: string;
    heatNumber: number;
    lanes: Array<{
      lane: number;
      athleteId: string;
      position?: number | 'DNS' | 'DNF' | 'DQ';
      time?: string;
    }>;
    isFinals?: boolean;
    isDistanceEvent?: boolean;
  };
  athletes: Athlete[];
  schools: School[];
  editingPosition: {
    heatId: string;
    athleteId: string;
    position?: number | 'DNS' | 'DNF' | 'DQ';
  } | null;
  onPositionChange: (heatId: string, athleteId: string, position?: number | 'DNS' | 'DNF' | 'DQ') => void;
  onRemoveAthlete: (heatId: string, athleteId: string) => void;
  onAddAthlete: (heatId: string) => void;
  onLaneClick: (heatId: string, athleteId: string, position?: number | 'DNS' | 'DNF' | 'DQ') => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTableRowElement>, athleteId: string, index: number) => void;
  isRelay?: boolean;
  onAthleteChange?: (heatId: string, oldAthleteId: string, newAthleteId: string) => void;
  timeMode?: boolean;
  onTimeChange?: (heatId: string, athleteId: string, time: string) => void;
}

export function HeatCard({
  heat,
  athletes,
  schools,
  editingPosition,
  onPositionChange,
  onRemoveAthlete,
  onAddAthlete,
  onLaneClick,
  onKeyDown,
  isRelay = false,
  onAthleteChange,
  timeMode = false,
  onTimeChange
}: HeatCardProps) {
  const showAddButton = heat.lanes.length < 8;
  const [focusedLaneIndex, setFocusedLaneIndex] = useState<number | null>(null);

  // Handle keyboard navigation within the heat
  const handleHeatKeyDown = (e: React.KeyboardEvent<HTMLTableRowElement>, athleteId: string, index: number) => {
    if (focusedLaneIndex === null) return;

    const currentLane = heat.lanes[focusedLaneIndex];
    if (!currentLane) return;

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        if (focusedLaneIndex > 0) {
          setFocusedLaneIndex(focusedLaneIndex - 1);
          // Focus the previous row
          const prevRow = e.currentTarget.querySelector(`[data-lane-index="${focusedLaneIndex - 1}"]`) as HTMLElement;
          prevRow?.focus();
        }
        break;
      case 'ArrowDown':
        e.preventDefault();
        if (focusedLaneIndex < heat.lanes.length - 1) {
          setFocusedLaneIndex(focusedLaneIndex + 1);
          // Focus the next row
          const nextRow = e.currentTarget.querySelector(`[data-lane-index="${focusedLaneIndex + 1}"]`) as HTMLElement;
          nextRow?.focus();
        }
        break;
      case '1':
      case '2':
      case '3':
      case '4':
      case '5':
      case '6':
      case '7':
      case '8':
        if (!timeMode) {
          e.preventDefault();
          onPositionChange(heat.id, currentLane.athleteId, parseInt(e.key));
        }
        break;
      case 'Delete':
      case 'Backspace':
        if (!timeMode) {
          e.preventDefault();
          onPositionChange(heat.id, currentLane.athleteId, undefined);
        }
        break;
      default:
        // Call the parent onKeyDown for any other keys
        onKeyDown(e, athleteId, index);
    }
  };

  // Sort lanes based on position
  const sortedLanes = [...heat.lanes].sort((a, b) => {
    // Handle undefined positions or special status codes
    if (typeof a.position !== 'number' && typeof b.position !== 'number') {
      // If both don't have numeric positions, sort by lane number
      return a.lane - b.lane;
    }
    
    // If only one has a position, prioritize the one with position
    if (typeof a.position !== 'number') return 1;
    if (typeof b.position !== 'number') return -1;
    
    // Both have numeric positions, sort by position
    return a.position - b.position;
  });

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="flex justify-between items-center px-3 py-2 border-b">
        <div>
          <h3 className="text-base font-semibold">
            {heat.isFinals ? 'Finals' : `Heat ${heat.heatNumber}`}
          </h3>
          {heat.isDistanceEvent && (
            <p className="text-xs text-gray-500">Distance Event - Straight Final</p>
          )}
        </div>
        {showAddButton && (
          <button
            onClick={() => onAddAthlete(heat.id)}
            className="flex items-center px-2 py-1 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <UserPlus className="w-3 h-3 mr-1" />
            Add {isRelay ? 'School' : 'Athlete'}
          </button>
        )}
      </div>
      <table 
        className="min-w-full"
      >
        <thead>
          <tr className="bg-gray-50 dark:bg-gray-700">
            <th className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Lane</th>
            {!isRelay && (
              <>
                <th className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bib #</th>
              </>
            )}
            <th className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Team</th>
            <th className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Position</th>
            {timeMode && (
              <th className="px-3 py-1.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
            )}
            <th className="px-3 py-1.5 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody onKeyDown={(e: React.KeyboardEvent<HTMLTableSectionElement>) => {
          const target = e.target as HTMLElement;
          const row = target.closest('tr') as HTMLTableRowElement;
          if (row) {
            const index = parseInt(row.getAttribute('data-lane-index') || '-1');
            if (index !== -1) {
              handleHeatKeyDown(e as unknown as React.KeyboardEvent<HTMLTableRowElement>, heat.lanes[index].athleteId, index);
            }
          }
        }}>
          {(timeMode ? sortedLanes : heat.lanes).map((lane, index) => {
            const athlete = isRelay ? undefined : athletes.find(a => a.id === lane.athleteId);
            const school = isRelay ? 
              schools.find(s => s.id === lane.athleteId) : 
              schools.find(s => s.id === athlete?.schoolId);

            return (
              <HeatLane
                key={`${heat.id}-${lane.lane}-${lane.athleteId}`}
                lane={lane}
                participant={isRelay ? school : athlete}
                team={school}
                isEditing={editingPosition?.heatId === heat.id && editingPosition?.athleteId === lane.athleteId}
                onPositionChange={(position) => onPositionChange(heat.id, lane.athleteId, position)}
                onRemoveAthlete={() => onRemoveAthlete(heat.id, lane.athleteId)}
                onLaneClick={() => {
                  setFocusedLaneIndex(index);
                  onLaneClick(heat.id, lane.athleteId, lane.position);
                }}
                onKeyDown={(e) => {
                  setFocusedLaneIndex(index);
                  handleHeatKeyDown(e, lane.athleteId, index);
                }}
                isRelay={isRelay}
                eventId={heat.eventId}
                onAthleteChange={onAthleteChange ? (newAthleteId) => onAthleteChange(heat.id, lane.athleteId, newAthleteId) : undefined}
                data-lane-index={index}
                isFocused={focusedLaneIndex === index}
                timeMode={timeMode}
                onTimeChange={onTimeChange ? (time) => onTimeChange(heat.id, lane.athleteId, time) : undefined}
              />
            );
          })}
        </tbody>
      </table>
    </div>
  );
}