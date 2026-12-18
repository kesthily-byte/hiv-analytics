'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import type { ExtendedFeature, ExtendedFeatureCollection, GeoGeometryObjects } from 'd3-geo';
import { MapPin, Activity } from 'lucide-react';
import { DzongkhagStat } from '@/lib/hivSupabase';

type GeoFeature = ExtendedFeature<GeoGeometryObjects, Record<string, string>>;
type GeoJson = ExtendedFeatureCollection<GeoFeature>;

function normalizeDzongkhag(raw: string): string {
  const cleaned = raw.replace(/\s+Dzongkhag$/i, '').trim();
  const aliases: Record<string, string> = {
    Chhukha: 'Chukha',
    Lhuentse: 'Lhuntse',
    Monggar: 'Mongar',
    PemaGatshel: 'Pemagatshel',
    'Pema Gatshel': 'Pemagatshel',
    TashiYangtse: 'Trashiyangtse',
    'Trashi Yangtse': 'Trashiyangtse',
    Thimpu: 'Thimphu',
    'Wangdue Phodrang': 'Wangdue Phodrang',
    Wangdue: 'Wangdue Phodrang',
  };
  return aliases[cleaned] || cleaned;
}

function rewindRing(ring: number[][], dir: boolean) {
  let area = 0;
  for (let i = 0, len = ring.length, j = len - 1; i < len; j = i++) {
    area += (ring[i][0] - ring[j][0]) * (ring[j][1] + ring[i][1]);
  }
  if ((area >= 0) !== dir) ring.reverse();
}

function rewindGeoJson(geo: GeoJson): GeoJson {
  const clone = structuredClone(geo);
  for (const feature of clone.features || []) {
    const geom = feature.geometry;
    if (!geom) continue;
    if (geom.type === 'Polygon') {
      (geom.coordinates as number[][][]).forEach((ring, i) => rewindRing(ring, i === 0));
    } else if (geom.type === 'MultiPolygon') {
      (geom.coordinates as number[][][][]).forEach((poly) =>
        poly.forEach((ring: number[][], i: number) => rewindRing(ring, i === 0))
      );
    }
  }
  return clone;
}

export default function BhutanDzongkhagMap({
  dzongkhagData,
}: {
  dzongkhagData: DzongkhagStat[];
}) {
  const [geoJson, setGeoJson] = useState<GeoJson | null>(null);
  const [selectedName, setSelectedName] = useState<string>('Thimphu');
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    fetch('/bhutan-dzongkhags.json')
      .then((res) => res.json())
      .then((data) => setGeoJson(rewindGeoJson(data)))
      .catch((err) => console.error('Failed to load Bhutan GeoJSON:', err));
  }, []);

  const statsMap = useMemo(() => {
    const map = new Map<string, DzongkhagStat>();
    dzongkhagData.forEach((row) => {
      map.set(normalizeDzongkhag(row.dzongkhag).toLowerCase(), row);
    });
    return map;
  }, [dzongkhagData]);

  const featuresWithPaths = useMemo(() => {
    if (!geoJson?.features) return [];
    const projection = geoMercator().fitSize([900, 400], geoJson);
    const pathGenerator = geoPath().projection(projection);

    return geoJson.features.map((feature: GeoFeature, idx: number) => {
      const rawName =
        feature.properties?.shapeName ||
        feature.properties?.NAME_1 ||
        feature.properties?.name ||
        `District ${idx + 1}`;
      const stdName = normalizeDzongkhag(rawName);
      const record = statsMap.get(stdName.toLowerCase());
      const val = record ? Number(record.national_hiv_cases || 0) : 0;
      const centroid = pathGenerator.centroid(feature);

      return {
        id: idx,
        name: stdName,
        path: pathGenerator(feature) || '',
        centroid,
        record,
        val,
      };
    });
  }, [geoJson, statsMap]);
  const activeStat =
    statsMap.get(selectedName.toLowerCase()) ||
    dzongkhagData.find((d) => d.dzongkhag === 'Thimphu') ||
    dzongkhagData[0];

  const hoveredStat = hoveredName ? statsMap.get(hoveredName.toLowerCase()) : null;

  const colorBins = useMemo(() => {
    return [
      { label: '0 – 10', min: 0, max: 10, color: '#ffffff' },
      { label: '11 – 25', min: 11, max: 25, color: '#fecaca' },
      { label: '26 – 50', min: 26, max: 50, color: '#f87171' },
      { label: '51 – 100', min: 51, max: 100, color: '#dc2626' },
      { label: '100+', min: 101, max: Infinity, color: '#7f1d1d' },
    ];
  }, []);


  const getFillColor = (val: number) => {
    const bin = colorBins.find((b) => val >= b.min && val <= b.max);
    return bin ? bin.color : colorBins[0].color;
  };


  return (
    <div className="w-full overflow-hidden bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <MapPin className="w-4 h-4 text-blue-600" /> Dzongkhagwise HIV case in 2025
          </span>
          <p className="text-sm text-slate-500 mt-0.5">
            Hover or click any Dzongkhag to view National HIV cases
          </p>
        </div>
      </div>

      <select
        value={selectedName}
        onChange={(e) => setSelectedName(e.target.value)}
        aria-label="Select Dzongkhag"
        className="block lg:hidden w-full mb-3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800"
      >
        {featuresWithPaths.map((item) => (
          <option key={item.id} value={item.name}>
            {item.name}
          </option>
        ))}
      </select>

      <div
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setCursorPos({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          });
        }}
        onMouseLeave={() => {
          setHoveredName(null);
          setCursorPos(null);
        }}
        className="relative bg-slate-50/70 rounded-xl border border-slate-200/70 p-2 my-2"
      >
        {/* Cursor-Following Hover Tooltip Card */}
        {hoveredName && cursorPos && (
          <div
            style={{
              left: Math.min(cursorPos.x + 14, 620),
              top: Math.max(cursorPos.y - 16, 8),
            }}
            className="pointer-events-none absolute z-10 w-56 rounded-xl border border-slate-200 bg-white/95 backdrop-blur-xs p-3 shadow-lg space-y-1.5 transition-transform duration-75"
          >
            <p className="text-xs font-bold text-slate-900 border-b border-slate-100 pb-1">
              {hoveredName} Dzongkhag
            </p>
            <div className="flex items-center justify-between rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs">
              <span className="font-semibold text-blue-800">PLHIV</span>
              <span className="font-bold text-blue-900">
                {Number(hoveredStat?.national_hiv_cases || 0).toLocaleString()}
              </span>
            </div>
          </div>
        )}

               {!geoJson ? (
          <div className="h-[240px] sm:h-[300px] lg:h-[350px] flex items-center justify-center text-sm text-slate-400">
            Loading Bhutan 20-Dzongkhag map...
          </div>
        ) : (
          <svg viewBox="50 20 800 360" className="w-full h-auto max-h-[260px] sm:max-h-[380px] lg:max-h-[460px]">
            {featuresWithPaths.map((item) => {
              const isSelected = item.name.toLowerCase() === selectedName.toLowerCase();
              const isHovered = hoveredName?.toLowerCase() === item.name.toLowerCase();
              return (
                <g
                  key={item.id}
                  onClick={() => setSelectedName(item.name)}
                  onMouseEnter={() => setHoveredName(item.name)}
                  onMouseLeave={() => setHoveredName(null)}
                  className="cursor-pointer transition-opacity"
                >
                                    <path
                    d={item.path}
                    fill={getFillColor(item.val)}
                    stroke={isSelected ? '#d97706' : isHovered ? '#f59e0b' : '#475569'}
                    strokeWidth={isSelected ? 2.5 : isHovered ? 2 : 0.9}
                  />
                  {!Number.isNaN(item.centroid[0]) && (
                    <text
                      x={item.centroid[0]}
                      y={item.centroid[1]}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={isSelected || isHovered ? '700' : '600'}
                      fill={item.val > 50 ? '#ffffff' : '#0f172a'}
                      className="hidden md:block pointer-events-none"
                    >
                      {item.name}
                    </text>
                  )}

                </g>
              );
            })}
          </svg>
          
        )}
                {/* Color Intensity Legend */}
        <div className="mt-2 grid grid-cols-2 xs:grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 rounded-lg bg-white/90 border border-slate-200/80 px-3 py-2 text-xs sm:text-sm">
          <span className="font-semibold text-slate-700">
                    National HIV Cases Intensity:
          </span>
          <div className="col-span-2 xs:col-span-3 grid grid-cols-2 xs:grid-cols-3 sm:flex sm:flex-wrap items-center gap-2">
            {colorBins.map((bin) => (
              <div key={bin.label} className="flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="inline-block w-3.5 h-3.5 rounded-xs border border-slate-400/60"
                  style={{ backgroundColor: bin.color }}
                />
                <span className="text-slate-600 font-medium">{bin.label}</span>
              </div>
            ))}
            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 whitespace-nowrap">
              <span className="inline-block w-3.5 h-3.5 rounded-xs border-2 border-amber-600 bg-transparent" />
              <span className="text-slate-600 font-medium">Selected</span>
            </div>
          </div>
        </div>

      </div>

      {activeStat && (
        <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
          <div className="flex flex-col-reverse sm:flex-row sm:items-start sm:justify-between gap-2 mb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">{activeStat.dzongkhag} Dzongkhag</h3>
              <p className="text-xs text-slate-500">{activeStat.region} Region</p>
            </div>
            <span className="text-xs font-semibold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full">
              Selected District
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div className="bg-white rounded-lg border border-blue-100 p-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium">National HIV Cases</p>
                <p className="text-lg font-bold text-blue-700">
                  {Number(activeStat.national_hiv_cases).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
