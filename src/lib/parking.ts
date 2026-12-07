import { Meter, Sign, Summons, Block, BlockEstimate, KingsbridgeData, RankedBlock, Destination } from '@/types';

export function computeBlockEstimate(
  meters: Meter[],
  summonses: Summons[],
  street: string,
  crossStreet: string
): BlockEstimate {
  const relevantMeters = meters.filter(m => m.street === street && m.crossStreet === crossStreet);
  const relevantSummonses = summonses.filter(s => s.street === street && s.crossStreet === crossStreet);
  
  const meterCount = relevantMeters.length;
  const summonsCount = relevantSummonses.length;
  
  const hour = new Date().getHours();
  const isMeteredHours = hour >= 7 && hour < 19;
  const isWeekday = new Date().getDay() >= 1 && new Date().getDay() <= 5;
  
  let score = 50;
  const reasons: string[] = [];
  
  if (meterCount === 0) {
    score = 50;
    reasons.push('No meter data for this block');
  } else {
    score += meterCount * 5;
    reasons.push(`${meterCount} meter${meterCount > 1 ? 's' : ''} on block`);
  }
  
  if (summonsCount > 10) {
    score -= 20;
    reasons.push('High ticket history');
  } else if (summonsCount > 5) {
    score -= 10;
    reasons.push('Moderate ticket history');
  } else if (summonsCount > 0) {
    score += 5;
    reasons.push('Low ticket history');
  } else {
    score += 10;
    reasons.push('No recent tickets');
  }
  
  if (isMeteredHours && isWeekday) {
    score -= 15;
    reasons.push('Peak metered hours');
  } else if (isMeteredHours) {
    score -= 5;
    reasons.push('Metered hours active');
  } else {
    score += 15;
    reasons.push('Outside metered hours');
  }
  
  const streetCleaningSummonses = relevantSummonses.filter(s => s.violationCode === '21').length;
  if (streetCleaningSummonses > 3) {
    score -= 10;
    reasons.push('Frequent street cleaning tickets');
  }
  
  score = Math.max(0, Math.min(100, score));
  
  let label: BlockEstimate['label'];
  if (score >= 65) label = 'likely-open';
  else if (score <= 35) label = 'usually-busy';
  else label = 'neutral';
  
  return { label, score, why: reasons.join('; ') };
}

export function getSignText(signs: Sign[], street: string, crossStreet: string): string {
  const sign = signs.find(s => s.street === street && s.crossStreet === crossStreet);
  return sign?.text || 'No regulation data available';
}

export function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3958.8; // miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function estimateWalkTimeMiles(distanceMiles: number): number {
  // Average walking speed ~3 mph
  return Math.round((distanceMiles / 3) * 60);
}

export function calculateCostForStay(ratePerHour: number, arrivalTime: Date, departureTime: Date): number {
  const hours = (departureTime.getTime() - arrivalTime.getTime()) / (1000 * 60 * 60);
  const billedHours = Math.ceil(hours);
  return Math.round(billedHours * ratePerHour * 100) / 100;
}

export function getBlockCenter(meters: Meter[]): { lat: number; lng: number } {
  if (meters.length === 0) return { lat: 0, lng: 0 };
  const lat = meters.reduce((sum, m) => sum + m.lat, 0) / meters.length;
  const lng = meters.reduce((sum, m) => sum + m.lng, 0) / meters.length;
  return { lat, lng };
}

export function buildBlocks(data: KingsbridgeData): Block[] {
  const blockMap = new Map<string, Meter[]>();
  
  for (const meter of data.meters) {
    const key = `${meter.street}|${meter.crossStreet}`;
    if (!blockMap.has(key)) blockMap.set(key, []);
    blockMap.get(key)!.push(meter);
  }
  
  const blocks: Block[] = [];
  
  for (const [key, meters] of blockMap) {
    const [street, crossStreet] = key.split('|');
    const estimate = computeBlockEstimate(data.meters, data.summonses, street, crossStreet);
    const center = getBlockCenter(meters);
    
    blocks.push({
      street,
      crossStreet,
      meters,
      estimate,
      centerLat: center.lat,
      centerLng: center.lng,
    });
  }
  
  return blocks;
}

export function rankBlocks(
  blocks: Block[],
  destination: Destination,
  arrivalTime: Date,
  stayDurationHours: number = 2
): RankedBlock[] {
  const departureTime = new Date(arrivalTime.getTime() + stayDurationHours * 60 * 60 * 1000);
  
  return blocks
    .map(block => {
      const distance = haversineDistance(destination.lat, destination.lng, block.centerLat, block.centerLng);
      const walkTime = estimateWalkTimeMiles(distance);
      const avgRate = block.meters.length > 0
        ? block.meters.reduce((sum, m) => sum + m.ratePerHour, 0) / block.meters.length
        : 3.5;
      const cost = calculateCostForStay(avgRate, arrivalTime, departureTime);
      
      // Score: higher is better
      // - Likely open score (0-100) weight: 40%
      // - Cost (lower is better) weight: 30% - invert and normalize
      // - Walk time (lower is better) weight: 30% - invert and normalize
      const maxCost = Math.max(...blocks.map(b => {
        const r = b.meters.length > 0 ? b.meters.reduce((s, m) => s + m.ratePerHour, 0) / b.meters.length : 3.5;
        return calculateCostForStay(r, arrivalTime, departureTime);
      }));
      const maxWalk = Math.max(...blocks.map(b => estimateWalkTimeMiles(haversineDistance(destination.lat, destination.lng, b.centerLat, b.centerLng))));
      
      const costScore = maxCost > 0 ? (1 - cost / maxCost) * 100 : 50;
      const walkScore = maxWalk > 0 ? (1 - walkTime / maxWalk) * 100 : 50;
      
      const totalScore = block.estimate.score * 0.4 + costScore * 0.3 + walkScore * 0.3;
      
      return {
        ...block,
        walkTime,
        cost,
        totalScore,
      };
    })
    .sort((a, b) => b.totalScore - a.totalScore)
    .slice(0, 3);
}

export const DEMO_DESTINATION: Destination = {
  lat: 40.8830,
  lng: -73.9010,
  name: 'Broadway & W 232nd St',
};

export function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

export function formatDuration(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}