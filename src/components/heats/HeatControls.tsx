import React, { useState, useEffect } from 'react';
import { Plus, Minus, RefreshCw, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface HeatControlsProps {
  eventId: string;
  currentHeats: number;
  onAdjustHeats: (eventId: string, newHeatCount: number) => void;
  onRegenerateHeats: (eventId: string) => void;
}

export function HeatControls({ 
  eventId, 
  currentHeats, 
  onAdjustHeats, 
  onRegenerateHeats 
}: HeatControlsProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [showRegenerateWarning, setShowRegenerateWarning] = useState(false);
  const [targetHeats, setTargetHeats] = useState(currentHeats);
  const [isExpanded, setIsExpanded] = useState(false);

  // Update targetHeats when currentHeats changes
  useEffect(() => {
    setTargetHeats(currentHeats);
  }, [currentHeats]);

  const handleAdjustHeats = () => {
    if (targetHeats !== currentHeats) {
      setShowConfirm(true);
    }
  };

  const confirmAdjustHeats = () => {
    onAdjustHeats(eventId, targetHeats);
    setShowConfirm(false);
  };

  const handleRegenerateClick = () => {
    setShowRegenerateWarning(true);
  };

  const confirmRegenerate = () => {
    onRegenerateHeats(eventId);
    setShowRegenerateWarning(false);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-6">
      <div 
        className="flex items-center justify-between cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center">
          <h3 className="text-lg font-semibold text-gray-900">Heat Controls</h3>
          {isExpanded ? 
            <ChevronUp className="w-5 h-5 ml-2 text-gray-500" /> : 
            <ChevronDown className="w-5 h-5 ml-2 text-gray-500" />
          }
        </div>
        
        {!isExpanded && (
          <div className="text-sm text-gray-500">
            {currentHeats} heat{currentHeats !== 1 ? 's' : ''}
          </div>
        )}
      </div>
      
      {isExpanded && (
        <div className="mt-4">
          <p className="text-sm text-gray-500 mb-4">Adjust the number of heats or regenerate</p>
          
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center space-x-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setTargetHeats(Math.max(1, targetHeats - 1));
                }}
                className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700"
                disabled={targetHeats <= 1}
              >
                <Minus className="w-5 h-5" />
              </button>
              
              <div className="flex items-center space-x-2">
                <span className="font-medium text-lg">{targetHeats}</span>
                <span className="text-gray-500">heats</span>
              </div>
              
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setTargetHeats(targetHeats + 1);
                }}
                className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleAdjustHeats();
                }}
                disabled={targetHeats === currentHeats}
                className={`px-4 py-2 rounded-lg ${
                  targetHeats !== currentHeats
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                Apply Changes
              </button>
              
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleRegenerateClick();
                }}
                className="flex items-center px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Regenerate Heats
              </button>
            </div>
          </div>
        </div>
      )}
      
      {showConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-start mb-4">
              <AlertCircle className="w-6 h-6 text-orange-500 mr-3 flex-shrink-0" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Confirm Heat Adjustment</h3>
                <p className="text-gray-600 mt-1">
                  {targetHeats > currentHeats
                    ? `You are about to increase the number of heats from ${currentHeats} to ${targetHeats}. Athletes will be redistributed.`
                    : `You are about to decrease the number of heats from ${currentHeats} to ${targetHeats}. Athletes will be redistributed.`
                  }
                </p>
              </div>
            </div>
            
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmAdjustHeats}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {showRegenerateWarning && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-start mb-4">
              <AlertCircle className="w-6 h-6 text-red-500 mr-3 flex-shrink-0" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Warning: Regenerate Heats</h3>
                <p className="text-gray-600 mt-1">
                  This will completely regenerate all heats for this event. Any manual adjustments to lane assignments and positions will be lost.
                </p>
                {targetHeats !== currentHeats && (
                  <p className="mt-2 text-orange-600 font-medium">
                    The heats will be regenerated with {targetHeats} heat{targetHeats !== 1 ? 's' : ''} as you've specified.
                  </p>
                )}
              </div>
            </div>
            
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowRegenerateWarning(false)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmRegenerate}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                Regenerate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}