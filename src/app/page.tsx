'use client';

import { useState, useCallback } from 'react';
import { Map } from '@/components/Map';
import { BottomSheet } from '@/components/BottomSheet';
import { DestinationInput } from '@/components/DestinationInput';
import { ResultsSheet } from '@/components/ResultsSheet';
import { TopPickSheet } from '@/components/TopPickSheet';
import { buildBlocks, rankBlocks, DEMO_DESTINATION } from '@/lib/parking';
import { KingsbridgeData, Block, RankedBlock, Destination } from '@/types';
import kingsbridgeData from '../../data/kingsbridge.json';

const STAY_DURATION_HOURS = 2;

export default function HomePage() {
  const [blocks] = useState<Block[]>(() => {
    const data = kingsbridgeData as KingsbridgeData;
    return buildBlocks(data);
  });
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedBlock, setSelectedBlock] = useState<Block | null>(null);
  const [destination, setDestination] = useState<Destination | null>(null);
  const [arrivalTime, setArrivalTime] = useState<Date | null>(null);
  const [rankedBlocks, setRankedBlocks] = useState<RankedBlock[]>([]);
  const [topPick, setTopPick] = useState<RankedBlock | null>(null);

  const handleBlockClick = useCallback((_block: Block) => {
    setSelectedBlock(_block);
    // Stay at step 1 to show block details
  }, []);

  const handleParkHereFromBlock = useCallback(() => {
    // From block details (step 1) -> go to destination input (step 2)
    setStep(2);
  }, []);

  const handleParkHereFromDestination = useCallback(() => {
    // From destination input (step 2) -> rank blocks and show results (step 3)
    if (!destination || !arrivalTime) return;
    
    const ranked = rankBlocks(blocks, destination, arrivalTime, STAY_DURATION_HOURS);
    setRankedBlocks(ranked);
    setTopPick(ranked[0] || null);
    setStep(3);
  }, [blocks, destination, arrivalTime]);

  const handleUseCurrentLocation = useCallback(() => {
    setDestination(DEMO_DESTINATION);
    const soon = new Date(Date.now() + 30 * 60 * 1000);
    setArrivalTime(soon);
  }, []);

  const handleSelectRankedBlock = useCallback((block: RankedBlock) => {
    setTopPick(block);
    setStep(5);
  }, []);

  const handleBackToMap = useCallback(() => {
    setSelectedBlock(null);
    setStep(1);
  }, []);

  const handleBackToDestination = useCallback(() => {
    setStep(2);
  }, []);

  const handleBackToResults = useCallback(() => {
    setStep(3);
  }, []);

  const handleDone = useCallback(() => {
    setSelectedBlock(null);
    setDestination(null);
    setArrivalTime(null);
    setRankedBlocks([]);
    setTopPick(null);
    setStep(1);
  }, []);

  const highlightedBlocks = step >= 3 ? rankedBlocks : [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Map */}
      <div className="relative h-screen w-full">
        <Map
          blocks={blocks}
          selectedBlock={selectedBlock}
          highlightedBlocks={highlightedBlocks}
          onBlockClick={handleBlockClick}
          onMapLoad={() => {}}
        />

        {/* Step Indicator */}
        <div className="absolute top-4 left-4 right-4 z-20 flex justify-center">
          <div className="flex items-center gap-2 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg">
            {[1, 2, 3, 4, 5].map((s) => (
              <span
                key={s}
                className={`w-2 h-2 rounded-full transition-colors ${
                  s <= step ? 'bg-blue-600' : 'bg-gray-300'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Disclaimer on map */}
        <div className="absolute bottom-4 left-4 right-4 z-20 px-4" aria-live="polite">
          <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-3 max-w-md mx-auto text-center">
            <p className="text-xs text-gray-600">
              Estimates from time of day and ticket history, not live counts.
            </p>
          </div>
        </div>

        {/* Sheets */}
        {step === 1 && selectedBlock && (
          <BottomSheet
            block={selectedBlock}
            onClose={handleBackToMap}
            onParkHere={handleParkHereFromBlock}
            step={1}
          />
        )}

        {step === 2 && (
          <DestinationInput
            destination={destination}
            arrivalTime={arrivalTime}
            onDestinationChange={setDestination}
            onArrivalTimeChange={setArrivalTime}
            onUseCurrentLocation={handleUseCurrentLocation}
            onNext={handleParkHereFromDestination}
            disabled={!selectedBlock}
          />
        )}

        {(step === 3 || step === 4) && rankedBlocks.length > 0 && (
          <ResultsSheet
            rankedBlocks={rankedBlocks}
            destination={destination}
            arrivalTime={arrivalTime!}
            stayDurationHours={STAY_DURATION_HOURS}
            onSelectBlock={handleSelectRankedBlock}
            onBack={handleBackToDestination}
            topPick={topPick}
          />
        )}

        {step === 5 && topPick && (
          <TopPickSheet
            block={topPick}
            arrivalTime={arrivalTime!}
            stayDurationHours={STAY_DURATION_HOURS}
            onClose={handleDone}
            onBack={handleBackToResults}
          />
        )}
      </div>
    </div>
  );
}