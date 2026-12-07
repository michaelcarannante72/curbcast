'use client';

import { RankedBlock } from '@/types';
import { formatDuration, formatTime } from '@/lib/parking';

interface ResultsSheetProps {
  rankedBlocks: RankedBlock[];
  destination: { name: string } | null;
  arrivalTime: Date;
  stayDurationHours: number;
  onSelectBlock: (block: RankedBlock) => void;
  onBack: () => void;
  topPick: RankedBlock | null;
}

export function ResultsSheet({
  rankedBlocks,
  destination,
  arrivalTime,
  stayDurationHours,
  onSelectBlock,
  onBack,
  topPick,
}: ResultsSheetProps) {
  const getEstimateColor = (label: string) => {
    switch (label) {
      case 'likely-open': return 'bg-green-500';
      case 'usually-busy': return 'bg-red-500';
      default: return 'bg-amber-500';
    }
  };

  const getEstimateLabel = (label: string) => {
    switch (label) {
      case 'likely-open': return 'Likely open';
      case 'usually-busy': return 'Usually busy';
      default: return 'Mixed';
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50" role="dialog" aria-modal="true" aria-labelledby="results-title">
      <div className="absolute inset-0 bg-black/30" onClick={onBack} aria-hidden="true" />
      
      <div className="relative bg-white rounded-t-2xl shadow-xl max-h-[90vh] overflow-hidden flex flex-col">
        <button
          onClick={onBack}
          className="mx-auto mt-3 w-10 h-1 bg-gray-300 rounded-full"
          aria-label="Close sheet"
        />
        
        <div className="p-4 overflow-y-auto flex-1">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 id="results-title" className="text-lg font-semibold text-gray-900">
                Top picks near {destination?.name || 'destination'}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Arriving {formatTime(arrivalTime)}, staying {formatDuration(stayDurationHours)}
              </p>
            </div>
          </div>

          {/* Disclaimer */}
          <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-xs text-yellow-800">
              Estimates from time of day and ticket history, not live counts.
            </p>
          </div>

          {/* Top Pick Highlight */}
          {topPick && (
            <div className="mb-4 p-4 bg-blue-50 border-2 border-blue-200 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-0.5 bg-blue-600 text-white text-xs font-medium rounded">TOP PICK</span>
                <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs font-medium rounded">
                  Walk {topPick.walkTime} min · ${topPick.cost.toFixed(2)}
                </span>
              </div>
              <p className="font-medium text-gray-900">{topPick.street} & {topPick.crossStreet}</p>
              <p className="text-sm text-gray-600 mt-1">
                {getEstimateLabel(topPick.estimate.label)} · {topPick.estimate.why}
              </p>
              <button
                onClick={() => onSelectBlock(topPick)}
                className="w-full mt-3 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                View details
              </button>
            </div>
          )}

          {/* Ranked Blocks List */}
          <div className="space-y-3">
            {rankedBlocks.map((block, index) => {
              if (topPick && block.street === topPick.street && block.crossStreet === topPick.crossStreet) {
                return null; // Skip top pick as it's shown above
              }
              return (
                <button
                  key={`${block.street}-${block.crossStreet}`}
                  onClick={() => onSelectBlock(block)}
                  className="w-full p-4 border border-gray-200 rounded-xl hover:border-blue-300 hover:bg-blue-50 transition-colors text-left"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900 truncate">
                          {block.street} & {block.crossStreet}
                        </span>
                        <span className={`px-2 py-0.5 text-xs font-medium text-white rounded ${getEstimateColor(block.estimate.label)}`}>
                          {getEstimateLabel(block.estimate.label)}
                        </span>
                        {index === 0 && !topPick && (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-xs font-medium rounded">#1</span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 truncate">{block.estimate.why}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-medium text-gray-900">${block.cost.toFixed(2)}</p>
                      <p className="text-sm text-gray-500">{block.walkTime} min walk</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            onClick={onBack}
            className="w-full mt-6 py-3 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
}