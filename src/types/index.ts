export interface Meter {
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

export interface Sign {
  street: string;
  crossStreet: string;
  text: string;
}

export interface Summons {
  lat: number;
  lng: number;
  street: string;
  crossStreet: string;
  violationCode: string;
  violationDesc: string;
  issueDate: string;
  precinct: number;
}

export interface KingsbridgeData {
  meters: Meter[];
  signs: Sign[];
  summonses: Summons[];
  meta: {
    fetchedAt: string;
    source: string;
    illustrative: boolean;
  };
}

export type EstimateLabel = 'likely-open' | 'usually-busy' | 'neutral';

export interface BlockEstimate {
  label: EstimateLabel;
  score: number;
  why: string;
}

export interface Block {
  street: string;
  crossStreet: string;
  meters: Meter[];
  estimate: BlockEstimate;
  centerLat: number;
  centerLng: number;
}

export interface Destination {
  lat: number;
  lng: number;
  name: string;
}

export interface RankedBlock extends Block {
  walkTime: number;
  cost: number;
  totalScore: number;
}

export interface AppState {
  step: 1 | 2 | 3 | 4 | 5;
  selectedBlock: Block | null;
  destination: Destination | null;
  arrivalTime: Date | null;
  rankedBlocks: RankedBlock[];
  topPick: RankedBlock | null;
}