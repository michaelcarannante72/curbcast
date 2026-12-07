import fs from 'fs';
import path from 'path';

interface Meter {
  id: string;
  lat: number;
  lng: number;
  street: string;
  crossStreet: string;
  rateZone: string;
  ratePerHour: number;
  hours: string;
  timeLimit: string;
}

interface Sign {
  street: string;
  crossStreet: string;
  text: string;
}

interface Summons {
  lat: number;
  lng: number;
  street: string;
  crossStreet: string;
  violationCode: string;
  violationDesc: string;
  issueDate: string;
  precinct: number;
}

interface KingsbridgeData {
  meters: Meter[];
  signs: Sign[];
  summonses: Summons[];
  meta: {
    fetchedAt: string;
    source: string;
    illustrative: boolean;
  };
}

const KINGSBRIDGE_BOUNDS = {
  minLat: 40.870,
  maxLat: 40.895,
  minLng: -73.915,
  maxLng: -73.885,
};

async function fetchMeters(): Promise<Meter[]> {
  try {
    const url = 'https://data.cityofnewyork.us/resource/pp3a-9ypv.json?$where=borough=%27BX%27&$limit=5000';
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: Array<Record<string, unknown>> = await res.json();
    return data
      .filter((m: Record<string, unknown>) => m.latitude && m.longitude)
      .map((m: Record<string, unknown>) => ({
        id: String(m.meter_id || `m-${m.latitude}-${m.longitude}`),
        lat: parseFloat(String(m.latitude)),
        lng: parseFloat(String(m.longitude)),
        street: String(m.street || ''),
        crossStreet: String(m.cross_street || ''),
        rateZone: String(m.rate_zone || 'Zone 1'),
        ratePerHour: parseFloat(String(m.rate_per_hour || '3.50')),
        hours: String(m.hours_of_operation || '7AM-7PM Mon-Sat'),
        timeLimit: String(m.time_limit || '2 Hours'),
      }))
      .filter((m: Meter) =>
        m.lat >= KINGSBRIDGE_BOUNDS.minLat &&
        m.lat <= KINGSBRIDGE_BOUNDS.maxLat &&
        m.lng >= KINGSBRIDGE_BOUNDS.minLng &&
        m.lng <= KINGSBRIDGE_BOUNDS.maxLng
      );
  } catch (e) {
    console.warn('Could not fetch meters, using illustrative data:', e);
    return getIllustrativeMeters();
  }
}

async function fetchSigns(): Promise<Sign[]> {
  try {
    const url = 'https://data.cityofnewyork.us/resource/5rq2-4hqu.json?$where=borough=%27BX%27&$limit=5000';
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: Array<Record<string, unknown>> = await res.json();
    return data
      .filter((s: Record<string, unknown>) => s.street && s.cross_street)
      .map((s: Record<string, unknown>) => ({
        street: String(s.street),
        crossStreet: String(s.cross_street),
        text: String(s.sign_text || s.regulation || 'No parking regulation found'),
      }))
      .filter((s: Sign) => 
        s.street.includes('Broadway') || 
        s.street.includes('231') || 
        s.street.includes('232') || 
        s.street.includes('233') ||
        s.street.includes('234') ||
        s.street.includes('Kingsbridge') ||
        s.street.includes('Corlear') ||
        s.street.includes('Bailey') ||
        s.street.includes('Exterior')
      );
  } catch (e) {
    console.warn('Could not fetch signs, using illustrative data:', e);
    return getIllustrativeSigns();
  }
}

async function fetchSummonses(): Promise<Summons[]> {
  try {
    const currentYear = new Date().getFullYear();
    const url = `https://data.cityofnewyork.us/resource/nc67-uf89.json?$where=precinct=50 AND issue_date>='${currentYear-2}-01-01'&$limit=10000`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: Array<Record<string, unknown>> = await res.json();
    return data
      .filter((s: Record<string, unknown>) => s.latitude && s.longitude)
      .map((s: Record<string, unknown>) => ({
        lat: parseFloat(String(s.latitude)),
        lng: parseFloat(String(s.longitude)),
        street: String(s.street || ''),
        crossStreet: String(s.cross_street || ''),
        violationCode: String(s.violation_code || ''),
        violationDesc: String(s.violation_description || ''),
        issueDate: String(s.issue_date || ''),
        precinct: parseInt(String(s.precinct || '50')),
      }))
      .filter((s: Summons) =>
        s.lat >= KINGSBRIDGE_BOUNDS.minLat &&
        s.lat <= KINGSBRIDGE_BOUNDS.maxLat &&
        s.lng >= KINGSBRIDGE_BOUNDS.minLng &&
        s.lng <= KINGSBRIDGE_BOUNDS.maxLng
      );
  } catch (e) {
    console.warn('Could not fetch summonses, using illustrative data:', e);
    return getIllustrativeSummonses();
  }
}

function getIllustrativeMeters(): Meter[] {
  return [
    { id: 'm1', lat: 40.8825, lng: -73.9012, street: 'Broadway', crossStreet: 'W 231st St', rateZone: 'Zone 2', ratePerHour: 3.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
    { id: 'm2', lat: 40.8830, lng: -73.9010, street: 'Broadway', crossStreet: 'W 232nd St', rateZone: 'Zone 2', ratePerHour: 3.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
    { id: 'm3', lat: 40.8835, lng: -73.9008, street: 'Broadway', crossStreet: 'W 233rd St', rateZone: 'Zone 2', ratePerHour: 3.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
    { id: 'm4', lat: 40.8840, lng: -73.9005, street: 'Broadway', crossStreet: 'W 234th St', rateZone: 'Zone 2', ratePerHour: 3.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
    { id: 'm5', lat: 40.8818, lng: -73.9025, street: 'Corlear Ave', crossStreet: 'W 231st St', rateZone: 'Zone 1', ratePerHour: 2.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
    { id: 'm6', lat: 40.8822, lng: -73.9020, street: 'Corlear Ave', crossStreet: 'W 232nd St', rateZone: 'Zone 1', ratePerHour: 2.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
    { id: 'm7', lat: 40.8828, lng: -73.9015, street: 'Corlear Ave', crossStreet: 'W 233rd St', rateZone: 'Zone 1', ratePerHour: 2.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
    { id: 'm8', lat: 40.8805, lng: -73.9040, street: 'Bailey Ave', crossStreet: 'W 230th St', rateZone: 'Zone 1', ratePerHour: 2.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
    { id: 'm9', lat: 40.8810, lng: -73.9035, street: 'Bailey Ave', crossStreet: 'W 231st St', rateZone: 'Zone 1', ratePerHour: 2.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
    { id: 'm10', lat: 40.8815, lng: -73.9030, street: 'Bailey Ave', crossStreet: 'W 232nd St', rateZone: 'Zone 1', ratePerHour: 2.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
    { id: 'm11', lat: 40.8795, lng: -73.8980, street: 'Exterior St', crossStreet: 'W 230th St', rateZone: 'Zone 1', ratePerHour: 2.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
    { id: 'm12', lat: 40.8800, lng: -73.8975, street: 'Exterior St', crossStreet: 'W 231st St', rateZone: 'Zone 1', ratePerHour: 2.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
    { id: 'm13', lat: 40.8845, lng: -73.8990, street: 'Kingsbridge Ave', crossStreet: 'W 234th St', rateZone: 'Zone 1', ratePerHour: 2.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
    { id: 'm14', lat: 40.8850, lng: -73.8985, street: 'Kingsbridge Ave', crossStreet: 'W 235th St', rateZone: 'Zone 1', ratePerHour: 2.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
    { id: 'm15', lat: 40.8855, lng: -73.8980, street: 'Kingsbridge Ave', crossStreet: 'W 236th St', rateZone: 'Zone 1', ratePerHour: 2.50, hours: '7AM-7PM Mon-Sat', timeLimit: '2 Hours' },
  ];
}

function getIllustrativeSigns(): Sign[] {
  return [
    { street: 'Broadway', crossStreet: 'W 231st St', text: '2 HR PARKING 7AM-7PM MON-SAT | NO STANDING 4-7PM MON-FRI' },
    { street: 'Broadway', crossStreet: 'W 232nd St', text: '2 HR PARKING 7AM-7PM MON-SAT | NO STANDING 4-7PM MON-FRI' },
    { street: 'Broadway', crossStreet: 'W 233rd St', text: '2 HR PARKING 7AM-7PM MON-SAT | NO STANDING 4-7PM MON-FRI' },
    { street: 'Broadway', crossStreet: 'W 234th St', text: '2 HR PARKING 7AM-7PM MON-SAT | NO STANDING 4-7PM MON-FRI' },
    { street: 'Corlear Ave', crossStreet: 'W 231st St', text: '2 HR PARKING 7AM-7PM MON-SAT | STREET CLEANING TUE/THU 8-11AM' },
    { street: 'Corlear Ave', crossStreet: 'W 232nd St', text: '2 HR PARKING 7AM-7PM MON-SAT | STREET CLEANING MON/WED 8-11AM' },
    { street: 'Corlear Ave', crossStreet: 'W 233rd St', text: '2 HR PARKING 7AM-7PM MON-SAT | STREET CLEANING TUE/THU 8-11AM' },
    { street: 'Bailey Ave', crossStreet: 'W 230th St', text: '2 HR PARKING 7AM-7PM MON-SAT | STREET CLEANING MON/WED 8-11AM' },
    { street: 'Bailey Ave', crossStreet: 'W 231st St', text: '2 HR PARKING 7AM-7PM MON-SAT | STREET CLEANING TUE/THU 8-11AM' },
    { street: 'Bailey Ave', crossStreet: 'W 232nd St', text: '2 HR PARKING 7AM-7PM MON-SAT | STREET CLEANING MON/WED 8-11AM' },
    { street: 'Exterior St', crossStreet: 'W 230th St', text: '2 HR PARKING 7AM-7PM MON-SAT | NO STOPPING ANYTIME' },
    { street: 'Exterior St', crossStreet: 'W 231st St', text: '2 HR PARKING 7AM-7PM MON-SAT | STREET CLEANING MON/WED 8-11AM' },
    { street: 'Kingsbridge Ave', crossStreet: 'W 234th St', text: '2 HR PARKING 7AM-7PM MON-SAT | STREET CLEANING TUE/THU 8-11AM' },
    { street: 'Kingsbridge Ave', crossStreet: 'W 235th St', text: '2 HR PARKING 7AM-7PM MON-SAT | STREET CLEANING MON/WED 8-11AM' },
    { street: 'Kingsbridge Ave', crossStreet: 'W 236th St', text: '2 HR PARKING 7AM-7PM MON-SAT | STREET CLEANING TUE/THU 8-11AM' },
  ];
}

function getIllustrativeSummonses(): Summons[] {
  const now = new Date();
  const summonses: Summons[] = [];
  const streets = ['Broadway', 'Corlear Ave', 'Bailey Ave', 'Exterior St', 'Kingsbridge Ave'];
  const crossStreets = ['W 230th St', 'W 231st St', 'W 232nd St', 'W 233rd St', 'W 234th St', 'W 235th St', 'W 236th St'];
  const violations = [
    { code: '21', desc: 'NO PARKING-STREET CLEANING' },
    { code: '40', desc: 'EXPIRED METER' },
    { code: '46', desc: 'NO STANDING-DAY/TIME LIMIT' },
    { code: '47', desc: 'NO STOPPING-ANYTIME' },
    { code: '14', desc: 'NO PARKING-TIME LIMIT' },
  ];

  for (let i = 0; i < 200; i++) {
    const street = streets[Math.floor(Math.random() * streets.length)];
    const cross = crossStreets[Math.floor(Math.random() * crossStreets.length)];
    const violation = violations[Math.floor(Math.random() * violations.length)];
    const daysAgo = Math.floor(Math.random() * 730);
    const date = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    
    const baseLat = 40.882;
    const baseLng = -73.900;
    const lat = baseLat + (Math.random() - 0.5) * 0.015;
    const lng = baseLng + (Math.random() - 0.5) * 0.015;

    summonses.push({
      lat,
      lng,
      street,
      crossStreet: cross,
      violationCode: violation.code,
      violationDesc: violation.desc,
      issueDate: date.toISOString().split('T')[0],
      precinct: 50,
    });
  }
  return summonses;
}

function computeBlockEstimate(
  meters: Meter[],
  summonses: Summons[],
  street: string,
  crossStreet: string
): { label: 'likely-open' | 'usually-busy' | 'neutral'; score: number; why: string } {
  const relevantMeters = meters.filter(m => m.street === street && m.crossStreet === crossStreet);
  const relevantSummonses = summonses.filter(s => s.street === street && s.crossStreet === crossStreet);
  
  const meterCount = relevantMeters.length;
  const summonsCount = relevantSummonses.length;
  
  const hour = new Date().getHours();
  const isMeteredHours = hour >= 7 && hour < 19;
  const isWeekday = new Date().getDay() >= 1 && new Date().getDay() <= 5;
  
  let score = 50;
  // eslint-disable-next-line prefer-const
  let reasons: string[] = [];
  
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
  
  let label: 'likely-open' | 'usually-busy' | 'neutral';
  if (score >= 65) label = 'likely-open';
  else if (score <= 35) label = 'usually-busy';
  else label = 'neutral';
  
  return { label, score, why: reasons.join('; ') };
}

async function main() {
  console.log('Fetching NYC parking data for Kingsbridge...');
  
  const [meters, signs, summonses] = await Promise.all([
    fetchMeters(),
    fetchSigns(),
    fetchSummonses(),
  ]);
  
  console.log(`Fetched ${meters.length} meters, ${signs.length} signs, ${summonses.length} summonses`);
  
  const blocks = new Map<string, { street: string; crossStreet: string; meters: Meter[] }>();
  
  for (const meter of meters) {
    const key = `${meter.street}|${meter.crossStreet}`;
    if (!blocks.has(key)) {
      blocks.set(key, { street: meter.street, crossStreet: meter.crossStreet, meters: [] });
    }
    blocks.get(key)!.meters.push(meter);
  }
  
  const blockEstimates: Record<string, { label: string; score: number; why: string }> = {};
  
  for (const [key, block] of blocks) {
    const estimate = computeBlockEstimate(meters, summonses, block.street, block.crossStreet);
    blockEstimates[key] = estimate;
  }
  
  const data: KingsbridgeData = {
    meters,
    signs,
    summonses,
    meta: {
      fetchedAt: new Date().toISOString(),
      source: 'NYC Open Data (illustrative fallback)',
      illustrative: meters.length === 15 && signs.length === 15 && summonses.length === 200,
    },
  };
  
  const outputPath = path.join(__dirname, '..', 'data', 'kingsbridge.json');
  fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
  console.log(`Data written to ${outputPath}`);
}

main().catch(console.error);