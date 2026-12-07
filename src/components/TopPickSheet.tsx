'use client';

import { RankedBlock } from '@/types';
import { getSignText, formatTime, formatDuration } from '@/lib/parking';

interface TopPickSheetProps {
  block: RankedBlock | null;
  arrivalTime: Date;
  stayDurationHours: number;
  onClose: () => void;
  onBack: () => void;
}

export function TopPickSheet({
  block,
  arrivalTime,
  stayDurationHours,
  onClose,
  onBack,
}: TopPickSheetProps) {
  if (!block) return null;

  const signText = getSignText([], block.street, block.crossStreet);
  const avgRate = block.meters.length > 0
    ? block.meters.reduce((sum, m) => sum + m.ratePerHour, 0) / block.meters.length
    : 3.5;
  const meter = block.meters[0];
  const hours = meter?.hours || 'Unknown';
  const timeLimit = meter?.timeLimit || 'Unknown';

  // Extract rules from sign text
  const rules = signText.split('|').map(r => r.trim()).filter(Boolean);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50" role="dialog" aria-modal="true" aria-labelledby="toppick-title">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} aria-hidden="true" />
      
      <div className="relative bg-white rounded-t-2xl shadow-xl max-h-[90vh] overflow-hidden flex flex-col">
        <button
          onClick={onClose}
          className="mx-auto mt-3 w-10 h-1 bg-gray-300 rounded-full"
          aria-label="Close sheet"
        />
        
        <div className="p-4 overflow-y-auto flex-1">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 id="toppick-title" className="text-lg font-semibold text-gray-900">
                {block.street} & {block.crossStreet}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Arriving {formatTime(arrivalTime)} · Staying {formatDuration(stayDurationHours)} · Walk {block.walkTime} min
              </p>
            </div>
            <span className="px-3 py-1 bg-blue-600 text-white text-xs font-medium rounded-full">
              TOP PICK
            </span>
          </div>

          {/* Cost Summary */}
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-green-700 font-medium">Estimated cost</p>
                <p className="text-2xl font-bold text-green-900">${block.cost.toFixed(2)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-green-700">Rate</p>
                <p className="font-medium">${avgRate.toFixed(2)}/hr</p>
              </div>
            </div>
            <p className="text-xs text-green-600 mt-2">
              {formatDuration(stayDurationHours)} at ${avgRate.toFixed(2)}/hr = ${block.cost.toFixed(2)}
            </p>
          </div>

          {/* Rules to Watch */}
          <div className="mb-4">
            <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
              <span className="text-lg">⚠️</span>
              Rules to watch
            </h3>
            <div className="space-y-2">
              {rules.map((rule, i) => (
                <div key={i} className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                  <p className="text-sm text-gray-800">{rule}</p>
                </div>
              ))}
              {rules.length === 0 && (
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                  <p className="text-sm text-gray-500">No specific rules found for this block</p>
                </div>
              )}
            </div>
          </div>

          {/* Meter Details */}
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-500 mb-1">Meter Details</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-gray-500">Hours</p>
                <p className="font-medium">{hours}</p>
              </div>
              <div>
                <p className="text-gray-500">Time Limit</p>
                <p className="font-medium">{timeLimit}</p>
              </div>
              <div>
                <p className="text-gray-500">Zone</p>
                <p className="font-medium">{meter?.rateZone || '—'}</p>
              </div>
              <div>
                <p className="text-gray-500">Meters on Block</p>
                <p className="font-medium">{block.meters.length}</p>
              </div>
            </div>
          </div>

          {/* Why this block */}
          <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-xs text-blue-700 font-medium mb-1">Why this block?</p>
            <p className="text-sm text-blue-900">{block.estimate.why}</p>
          </div>

          {/* Actions */}
          <div className="space-y-2">
            <button
              onClick={onClose}
              className="w-full py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              Done
            </button>
            <button
              onClick={onBack}
              className="w-full py-3 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
            >
              Back to results
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}