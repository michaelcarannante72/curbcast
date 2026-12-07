'use client';

import { Block } from '@/types';
import { getSignText } from '@/lib/parking';

interface BottomSheetProps {
  block: Block | null;
  onClose: () => void;
  onParkHere: (block: Block) => void;
  step: 1 | 2 | 3;
}

const ESTIMATE_LABELS: Record<string, string> = {
  'likely-open': 'Likely open',
  'usually-busy': 'Usually busy',
  'neutral': 'Mixed',
};

const ESTIMATE_COLORS: Record<string, string> = {
  'likely-open': 'bg-green-500',
  'usually-busy': 'bg-red-500',
  'neutral': 'bg-amber-500',
};

export function BottomSheet({ block, onClose, onParkHere, step }: BottomSheetProps) {
  if (!block) return null;

  const signText = getSignText([], block.street, block.crossStreet);
  const meter = block.meters[0];
  const rate = meter?.ratePerHour || 0;
  const hours = meter?.hours || 'Unknown';
  const timeLimit = meter?.timeLimit || 'Unknown';

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} aria-hidden="true" />
      
      <div className="relative bg-white rounded-t-2xl shadow-xl max-h-[85vh] overflow-hidden flex flex-col">
        {/* Drag handle */}
        <button
          onClick={onClose}
          className="mx-auto mt-3 w-10 h-1 bg-gray-300 rounded-full"
          aria-label="Close sheet"
        />
        
        <div className="p-4 overflow-y-auto flex-1">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 id="sheet-title" className="text-lg font-semibold text-gray-900">
                {block.street} & {block.crossStreet}
              </h2>
              <p className="text-sm text-gray-500 mt-1">{block.meters.length} meter{block.meters.length !== 1 ? 's' : ''} on this block</p>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-medium text-white ${ESTIMATE_COLORS[block.estimate.label]}`}>
              {ESTIMATE_LABELS[block.estimate.label]}
            </span>
          </div>

          {/* Estimate explanation */}
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-700">
              <strong>Why:</strong> {block.estimate.why}
            </p>
            <p className="text-xs text-gray-500 mt-2">
              Estimates from time of day and ticket history, not live counts.
            </p>
          </div>

          {/* Rates & Rules */}
          <div className="space-y-3 mb-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <span className="text-gray-400 text-xl">💰</span>
                <div>
                  <p className="text-xs text-gray-500">Rate</p>
                  <p className="font-medium">${rate.toFixed(2)}/hr</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Zone</p>
                <p className="font-medium">{meter?.rateZone || '—'}</p>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <span className="text-gray-400 text-xl">⏰</span>
                <div>
                  <p className="text-xs text-gray-500">Meter Hours</p>
                  <p className="font-medium text-sm">{hours}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Time Limit</p>
                <p className="font-medium text-sm">{timeLimit}</p>
              </div>
            </div>
          </div>

          {/* Sign Rules */}
          <div className="mb-4">
            <p className="text-xs text-gray-500 mb-2">Parking Sign Rules</p>
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-900">
              {signText}
            </div>
          </div>

          {/* Action buttons based on step */}
          {step === 1 && (
            <button
              onClick={() => onParkHere(block)}
              className="w-full py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              Park here →
            </button>
          )}

          {step === 2 && (
            <div className="space-y-2">
              <p className="text-sm text-gray-600 text-center">
                Enter your destination and arrival time, then tap &ldquo;Park here&rdquo;
              </p>
            </div>
          )}

          {step >= 3 && (
            <button
              onClick={onClose}
              className="w-full py-3 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}