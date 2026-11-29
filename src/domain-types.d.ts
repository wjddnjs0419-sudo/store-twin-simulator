export type GridType = 'High L-Grid' | 'High T-Grid' | 'Low Grid' | 'TG 2.0';
export type Sport = 'Running' | 'Hiking' | 'Seasonal' | 'Fitness & HSA';
export interface Point { x: number; z: number }
export interface Footprint extends Point { width: number; depth: number }
export interface Obstacle extends Footprint { id?: string; height?: number; bottom?: number }
export interface Architecture {
  boundary: [number, number][];
  obstacles: Obstacle[];
  entrances?: (Point & {name?: string; span?: Point[]})[];
  entryOneShare?: number;
  checkout?: Point;
  queueAnchor?: Point;
  queueTurn?: Point;
  cashTills?: Point[];
  checkoutExit?: Point;
}
export interface Attachment { code: string; offset: number; product: string; visual?: string; widthMm?: number }
export interface MountingSlot {
  bay: number;
  face: number;
  slot: number;
  mount?: 'upright';
  items: Attachment[];
}
export interface FamilyRange {
  face: number;
  from: number;
  to: number;
  name: string;
  source: string;
}
export interface Run extends Footprint {
  id: string;
  groupId?: string;
  variant?: 'brick' | 'fitting-baskets';
  type: GridType | 'Fixed fixture';
  fixedFixture?: { template: string; name: string; height: number; color: string };
  zone: Sport;
  rotation: number;
  bays: number;
  faces: number;
  family: string;
  merchandising: MountingSlot[];
  source?: string;
  moduleLM?: number;
  covered?: boolean;
  coverThicknessMm?: number;
  coverEdgeGapMm?: number;
  coverColor?: string;
  faceZones?: Sport[];
  familyRanges?: FamilyRange[];
}
export interface ScenarioSnapshot { name: string; runs: Run[] }
export interface StoreProfile {
  schema: 'store-profile';
  version: 1;
  id: string;
  name: string;
  architecture: Architecture;
  baseline: Run[];
}

export interface FixtureTemplate {
  version: 1;
  id: string;
  name: string;
  created: string;
  modified: string;
  assembly: Pick<Run, 'type' | 'width' | 'depth' | 'bays' | 'faces' | 'moduleLM' | 'covered' |
    'coverThicknessMm' | 'coverEdgeGapMm' | 'coverColor' | 'merchandising'>;
}
