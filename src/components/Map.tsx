'use client';

import { useEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Block, EstimateLabel } from '@/types';

interface TestMapHook {
  map: unknown;
  selectBlockByIndex: (index: number) => Promise<void>;
}

declare global {
  interface Window {
    __CURBCAST_MAP__?: TestMapHook;
  }
}

interface MapProps {
  blocks: Block[];
  selectedBlock: Block | null;
  highlightedBlocks: Block[];
  onBlockClick: (block: Block) => void;
  onMapLoad: (map: MapLibreMap) => void;
}

const ESTIMATE_COLORS: Record<EstimateLabel, string> = {
  'likely-open': '#22c55e',   // green-500
  'usually-busy': '#ef4444',  // red-500
  'neutral': '#f59e0b',       // amber-500
};

const HIGHLIGHT_COLOR = '#3b82f6'; // blue-500

const KINGSBRIDGE_CENTER: [number, number] = [-73.900, 40.882];
const KINGSBRIDGE_ZOOM = 15.5;

interface BlockFeatureProps {
  street: string;
  crossStreet: string;
  label: EstimateLabel;
  score: number;
}

interface HighlightFeatureProps {
  street: string;
  crossStreet: string;
}

function createBlockFeature(block: Block): GeoJSON.Feature<GeoJSON.Polygon, BlockFeatureProps> {
  const centerLng = block.centerLng;
  const centerLat = block.centerLat;
  const offset = 0.00045; // ~50m
  
  return {
    type: 'Feature',
    properties: {
      street: block.street,
      crossStreet: block.crossStreet,
      label: block.estimate.label,
      score: block.estimate.score,
    },
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [centerLng - offset, centerLat - offset],
        [centerLng + offset, centerLat - offset],
        [centerLng + offset, centerLat + offset],
        [centerLng - offset, centerLat + offset],
        [centerLng - offset, centerLat - offset],
      ]],
    },
  };
}

function createHighlightFeature(block: Block): GeoJSON.Feature<GeoJSON.Polygon, HighlightFeatureProps> {
  const centerLng = block.centerLng;
  const centerLat = block.centerLat;
  const offset = 0.00045;
  
  return {
    type: 'Feature',
    properties: {
      street: block.street,
      crossStreet: block.crossStreet,
    },
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [centerLng - offset, centerLat - offset],
        [centerLng + offset, centerLat - offset],
        [centerLng + offset, centerLat + offset],
        [centerLng - offset, centerLat + offset],
        [centerLng - offset, centerLat - offset],
      ]],
    },
  };
}

function createSelectedFeature(block: Block): GeoJSON.Feature<GeoJSON.Polygon, Record<string, never>> {
  const centerLng = block.centerLng;
  const centerLat = block.centerLat;
  const offset = 0.00045;

  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [centerLng - offset, centerLat - offset],
        [centerLng + offset, centerLat - offset],
        [centerLng + offset, centerLat + offset],
        [centerLng - offset, centerLat + offset],
        [centerLng - offset, centerLat - offset],
      ]],
    },
  };
}

export function Map({ blocks, selectedBlock, highlightedBlocks, onBlockClick, onMapLoad }: MapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const blocksRef = useRef(blocks);
  const onBlockClickRef = useRef(onBlockClick);
  const onMapLoadRef = useRef(onMapLoad);

  // Keep refs current
  useEffect(() => {
    blocksRef.current = blocks;
  }, [blocks]);
  
  useEffect(() => {
    onBlockClickRef.current = onBlockClick;
  }, [onBlockClick]);
  
  useEffect(() => {
    onMapLoadRef.current = onMapLoad;
  }, [onMapLoad]);

  useEffect(() => {
    if (map.current || !mapContainer.current) return;

    map.current = new MapLibreMap({
      container: mapContainer.current,
      style: {
        version: 8,
        sources: {
          'osm': {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [
          {
            id: 'osm',
            type: 'raster',
            source: 'osm',
            minzoom: 0,
            maxzoom: 19,
          },
        ],
      },
      center: KINGSBRIDGE_CENTER,
      zoom: KINGSBRIDGE_ZOOM,
      pitch: 0,
      bearing: 0,
    });

    map.current.on('load', () => {
      // Expose map for testing
      if (typeof window !== 'undefined') {
        window.__CURBCAST_MAP__ = {
          map: map.current,
          selectBlockByIndex: async (index: number) => {
            const source = map.current!.getSource('blocks') as GeoJSONSource;
            const data = await source.getData() as unknown as GeoJSON.FeatureCollection;
            if (data.features && data.features[index]) {
              const feature = data.features[index];
              const street = feature.properties?.street as string;
              const crossStreet = feature.properties?.crossStreet as string;
              const block = blocksRef.current.find(b => b.street === street && b.crossStreet === crossStreet);
              if (block) onBlockClickRef.current(block);
            }
          },
        };
      }
      
      // Add block polygons
      const blockFeatures = blocks.map(createBlockFeature);

      map.current!.addSource('blocks', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: blockFeatures,
        },
      });

      map.current!.addLayer({
        id: 'blocks-fill',
        type: 'fill',
        source: 'blocks',
        paint: {
          'fill-color': [
            'match',
            ['get', 'label'],
            'likely-open', ESTIMATE_COLORS['likely-open'],
            'usually-busy', ESTIMATE_COLORS['usually-busy'],
            'neutral', ESTIMATE_COLORS['neutral'],
            ESTIMATE_COLORS.neutral,
          ],
          'fill-opacity': 0.5,
        },
      });

      map.current!.addLayer({
        id: 'blocks-outline',
        type: 'line',
        source: 'blocks',
        paint: {
          'line-color': [
            'match',
            ['get', 'label'],
            'likely-open', ESTIMATE_COLORS['likely-open'],
            'usually-busy', ESTIMATE_COLORS['usually-busy'],
            'neutral', ESTIMATE_COLORS['neutral'],
            ESTIMATE_COLORS.neutral,
          ],
          'line-width': 2,
          'line-opacity': 0.8,
        },
      });

      // Add labels
      map.current!.addLayer({
        id: 'blocks-labels',
        type: 'symbol',
        source: 'blocks',
        layout: {
          'text-field': ['concat', ['get', 'street'], '\n', ['get', 'crossStreet']],
          'text-size': 10,
          'text-font': ['Open Sans Regular', 'Arial Unicode MS Regular'],
          'text-anchor': 'center',
          'text-allow-overlap': true,
          'text-ignore-placement': true,
        },
        paint: {
          'text-color': '#1f2937',
          'text-halo-color': '#ffffff',
          'text-halo-width': 1,
        },
      });

      setMapLoaded(true);
      onMapLoadRef.current(map.current!);
    });

    map.current.on('click', 'blocks-fill', (e) => {
      const feature = e.features?.[0];
      if (feature) {
        const street = feature.properties?.street as string;
        const crossStreet = feature.properties?.crossStreet as string;
        const block = blocksRef.current.find(b => b.street === street && b.crossStreet === crossStreet);
        if (block) onBlockClickRef.current(block);
      }
    });

    map.current.on('mouseenter', 'blocks-fill', () => {
      map.current!.getCanvas().style.cursor = 'pointer';
    });

    map.current.on('mouseleave', 'blocks-fill', () => {
      map.current!.getCanvas().style.cursor = '';
    });

    return () => {
      // Clean up test hook
      if (typeof window !== 'undefined') {
        delete window.__CURBCAST_MAP__;
      }
      map.current?.remove();
      map.current = null;
      setMapLoaded(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update blocks source when blocks prop changes
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    const blockFeatures = blocks.map(createBlockFeature);

    if (map.current.getSource('blocks')) {
      (map.current.getSource('blocks') as GeoJSONSource).setData({
        type: 'FeatureCollection',
        features: blockFeatures,
      });
    }
  }, [blocks, mapLoaded]);

  // Update highlighted blocks
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    const highlightedFeatures = highlightedBlocks.map(createHighlightFeature);

    if (map.current.getSource('highlighted')) {
      (map.current.getSource('highlighted') as GeoJSONSource).setData({
        type: 'FeatureCollection',
        features: highlightedFeatures,
      });
    } else {
      map.current.addSource('highlighted', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: highlightedFeatures,
        },
      });

      map.current.addLayer({
        id: 'highlighted-fill',
        type: 'fill',
        source: 'highlighted',
        paint: {
          'fill-color': HIGHLIGHT_COLOR,
          'fill-opacity': 0.3,
        },
      });

      map.current.addLayer({
        id: 'highlighted-outline',
        type: 'line',
        source: 'highlighted',
        paint: {
          'line-color': HIGHLIGHT_COLOR,
          'line-width': 3,
          'line-opacity': 0.9,
        },
      });
    }
  }, [highlightedBlocks, mapLoaded]);

  // Update selected block highlight
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    if (selectedBlock) {
      const feature = createSelectedFeature(selectedBlock);

      if (map.current.getSource('selected')) {
        (map.current.getSource('selected') as GeoJSONSource).setData(feature);
      } else {
        map.current.addSource('selected', {
          type: 'geojson',
          data: feature,
        });

        map.current.addLayer({
          id: 'selected-fill',
          type: 'fill',
          source: 'selected',
          paint: {
            'fill-color': HIGHLIGHT_COLOR,
            'fill-opacity': 0.2,
          },
        });

        map.current.addLayer({
          id: 'selected-outline',
          type: 'line',
          source: 'selected',
          paint: {
            'line-color': HIGHLIGHT_COLOR,
            'line-width': 4,
            'line-opacity': 1,
          },
        });
      }
    } else {
      if (map.current.getLayer('selected-fill')) {
        map.current.removeLayer('selected-fill');
      }
      if (map.current.getLayer('selected-outline')) {
        map.current.removeLayer('selected-outline');
      }
      if (map.current.getSource('selected')) {
        map.current.removeSource('selected');
      }
    }
  }, [selectedBlock, mapLoaded]);

  return (
    <div
      ref={mapContainer}
      className="w-full h-full"
      style={{ minHeight: '400px' }}
      role="application"
      aria-label="Kingsbridge parking map"
    />
  );
}