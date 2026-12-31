import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MapPin,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  Route as RouteIcon,
  X,
} from 'lucide-react';
import { MediaFrame } from '../../components/MediaFrame.tsx';
import { ENV_CONFIG } from '../../lib/envConfig.ts';
import { soundEngine } from '../../lib/soundEngine.ts';
import type { MediaAssetDoc, MemoryDoc, SceneDoc } from '../../types/universe.ts';

interface LatLngPoint {
  lat: number;
  lng: number;
}

interface PolylineHandle {
  setMap: (map: unknown | null) => void;
  setPath: (path: LatLngPoint[]) => void;
}

interface AdvancedMarkerHandle {
  position: LatLngPoint | null;
  map: unknown | null;
  append?: (node: Node) => void;
}

interface RouteLegRaw {
  path?: Array<LatLngPoint | { lat: () => number; lng: () => number }>;
  distanceMeters?: number;
  durationMillis?: number;
  startLocation?: LatLngPoint | { lat: () => number; lng: () => number };
  endLocation?: LatLngPoint | { lat: () => number; lng: () => number };
}

interface RouteComputeResult {
  routes?: Array<{
    path?: Array<LatLngPoint | { lat: () => number; lng: () => number }>;
    legs?: RouteLegRaw[];
    distanceMeters?: number;
    durationMillis?: number;
    viewport?: unknown;
  }>;
}

interface JourneyLegData {
  id: string;
  shortLabel: string;
  title: string;
  dateNote: string;
  fromName: string;
  toName: string;
  path: LatLngPoint[];
  distanceKm: number;
  durationText: string;
  startPos: LatLngPoint;
  endPos: LatLngPoint;
}

interface JourneyStop {
  key: string;
  label: string;
  color: string;
  glyph: string;
  pos: LatLngPoint;
}

const LEG_META = [
  {
    id: 'leg-isb-bwn',
    shortLabel: 'ISB → BWN',
    title: 'Islamabad to Bahawalnagar',
    dateNote: '3 Nov 2025 · Turning distance real',
    fromName: 'Islamabad',
    toName: 'Bahawalnagar',
    durationSec: 4.6,
  },
  {
    id: 'leg-bwn-bwp',
    shortLabel: 'BWN → BWP',
    title: 'Bahawalnagar to Bahawalpur',
    dateNote: '16–18 Nov 2025 · Time in BWP',
    fromName: 'Bahawalnagar',
    toName: 'Bahawalpur',
    durationSec: 3.4,
  },
  {
    id: 'leg-bwp-isb',
    shortLabel: 'BWP → ISB',
    title: 'Bahawalpur to Islamabad',
    dateNote: '23 Nov 2025 · 6th Meetup & return',
    fromName: 'Bahawalpur',
    toName: 'Islamabad',
    durationSec: 4.6,
  },
  {
    id: 'leg-isb-murree',
    shortLabel: 'ISB → Murree',
    title: 'Islamabad to Murree',
    dateNote: 'Favourite mountain escape together',
    fromName: 'Islamabad',
    toName: 'Murree',
    durationSec: 3.0,
  },
];

function formatDuration(durationMillis?: number | null): string {
  if (!durationMillis || !Number.isFinite(durationMillis)) return '';
  const totalMinutes = Math.round(durationMillis / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours <= 0) return `${mins} min`;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

function isQuotaError(err: unknown): boolean {
  const msg = String(
    (err as { message?: string; status?: string; code?: string | number })?.message ||
      (err as { status?: string })?.status ||
      err ||
      ''
  );
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('OverQuotaMapError') ||
    msg.includes('429')
  );
}

function toLatLngLiteral(
  pt: LatLngPoint | { lat: () => number; lng: () => number }
): LatLngPoint {
  const anyPt = pt as { lat: number | (() => number); lng: number | (() => number) };
  return {
    lat: typeof anyPt.lat === 'function' ? anyPt.lat() : anyPt.lat,
    lng: typeof anyPt.lng === 'function' ? anyPt.lng() : anyPt.lng,
  };
}

function sqDist(a: LatLngPoint, b: LatLngPoint): number {
  const dl = a.lat - b.lat;
  const dg = a.lng - b.lng;
  return dl * dl + dg * dg;
}

function findNearestIndex(path: LatLngPoint[], target: LatLngPoint, startIdx = 0): number {
  let bestIdx = startIdx;
  let bestD = Infinity;
  for (let i = startIdx; i < path.length; i += 1) {
    const d = sqDist(path[i], target);
    if (d < bestD) {
      bestD = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function computeBearingDeg(a: LatLngPoint, b: LatLngPoint): number {
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function createCarMarkerNode(): { root: HTMLDivElement; rotator: HTMLDivElement } {
  const root = document.createElement('div');
  root.style.position = 'relative';
  root.style.width = '40px';
  root.style.height = '40px';
  root.style.display = 'flex';
  root.style.alignItems = 'center';
  root.style.justifyContent = 'center';
  root.style.pointerEvents = 'none';

  const halo = document.createElement('div');
  halo.style.position = 'absolute';
  halo.style.inset = '2px';
  halo.style.borderRadius = '9999px';
  halo.style.background =
    'radial-gradient(circle, rgba(236,214,168,0.58) 0%, rgba(229,152,170,0.22) 55%, transparent 74%)';
  root.appendChild(halo);

  const rotator = document.createElement('div');
  rotator.style.width = '28px';
  rotator.style.height = '28px';
  rotator.style.display = 'flex';
  rotator.style.alignItems = 'center';
  rotator.style.justifyContent = 'center';
  rotator.style.transition = 'transform 60ms linear';
  rotator.style.filter = 'drop-shadow(0 0 8px rgba(236,214,168,0.85))';

  // Top-down sleek champagne car silhouette pointing UP (0° = North)
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 28 36');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '28');

  const body = document.createElementNS(svgNS, 'rect');
  body.setAttribute('x', '5');
  body.setAttribute('y', '3');
  body.setAttribute('width', '18');
  body.setAttribute('height', '30');
  body.setAttribute('rx', '6');
  body.setAttribute('fill', '#ecd6a8');
  body.setAttribute('stroke', '#130b1f');
  body.setAttribute('stroke-width', '1.8');
  svg.appendChild(body);

  const windshield = document.createElementNS(svgNS, 'rect');
  windshield.setAttribute('x', '7.5');
  windshield.setAttribute('y', '9');
  windshield.setAttribute('width', '13');
  windshield.setAttribute('height', '8');
  windshield.setAttribute('rx', '2.5');
  windshield.setAttribute('fill', '#1c122d');
  svg.appendChild(windshield);

  const rearGlass = document.createElementNS(svgNS, 'rect');
  rearGlass.setAttribute('x', '8');
  rearGlass.setAttribute('y', '22');
  rearGlass.setAttribute('width', '12');
  rearGlass.setAttribute('height', '5');
  rearGlass.setAttribute('rx', '2');
  rearGlass.setAttribute('fill', '#1c122d');
  svg.appendChild(rearGlass);

  const headlightL = document.createElementNS(svgNS, 'rect');
  headlightL.setAttribute('x', '7');
  headlightL.setAttribute('y', '3');
  headlightL.setAttribute('width', '4');
  headlightL.setAttribute('height', '2.2');
  headlightL.setAttribute('rx', '1');
  headlightL.setAttribute('fill', '#fffdf0');
  svg.appendChild(headlightL);

  const headlightR = document.createElementNS(svgNS, 'rect');
  headlightR.setAttribute('x', '17');
  headlightR.setAttribute('y', '3');
  headlightR.setAttribute('width', '4');
  headlightR.setAttribute('height', '2.2');
  headlightR.setAttribute('rx', '1');
  headlightR.setAttribute('fill', '#fffdf0');
  svg.appendChild(headlightR);

  rotator.appendChild(svg);
  root.appendChild(rotator);
  return { root, rotator };
}

function JourneyLayer({
  isPlaying,
  reducedMotion,
  activeLegIdx,
  replayKey,
  onLegsLoaded,
  onActiveLegChange,
  onProgress,
  onError,
  onLoading,
  onSelectCity,
}: {
  isPlaying: boolean;
  reducedMotion: boolean;
  activeLegIdx: number;
  replayKey: number;
  onLegsLoaded: (legs: JourneyLegData[]) => void;
  onActiveLegChange: (idx: number) => void;
  onProgress: (ratio: number) => void;
  onError: (msg: string) => void;
  onLoading: (loading: boolean) => void;
  onSelectCity: (stop: JourneyStop) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes') as unknown as {
    Route?: {
      computeRoutes: (req: Record<string, unknown>) => Promise<RouteComputeResult>;
    };
  } | null;
  const mapsLib = useMapsLibrary('maps') as unknown as {
    Polyline?: new (opts: Record<string, unknown>) => PolylineHandle;
  } | null;
  const markerLib = useMapsLibrary('marker') as unknown as {
    AdvancedMarkerElement?: new (opts: Record<string, unknown>) => AdvancedMarkerHandle;
  } | null;
  const coreLib = useMapsLibrary('core') as unknown as {
    LatLngBounds?: new () => { extend: (pt: LatLngPoint) => void };
  } | null;

  const [legs, setLegs] = useState<JourneyLegData[]>([]);
  const [stops, setStops] = useState<JourneyStop[]>([]);

  const ghostLineRef = useRef<PolylineHandle | null>(null);
  const glowLineRef = useRef<PolylineHandle | null>(null);
  const activeLineRef = useRef<PolylineHandle | null>(null);
  const carMarkerRef = useRef<AdvancedMarkerHandle | null>(null);
  const carRotatorRef = useRef<HTMLDivElement | null>(null);
  const inFlightRef = useRef<Promise<void> | null>(null);
  const fetchedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const animStateRef = useRef<{ legIdx: number; legProgress: number; pauseMs: number }>({
    legIdx: 0,
    legProgress: 0,
    pauseMs: 0,
  });
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const onLegsLoadedRef = useRef(onLegsLoaded);
  const onActiveLegChangeRef = useRef(onActiveLegChange);
  const onProgressRef = useRef(onProgress);
  const onErrorRef = useRef(onError);
  const onLoadingRef = useRef(onLoading);
  onLegsLoadedRef.current = onLegsLoaded;
  onActiveLegChangeRef.current = onActiveLegChange;
  onProgressRef.current = onProgress;
  onErrorRef.current = onError;
  onLoadingRef.current = onLoading;

  const buildCombinedPathUpTo = useCallback(
    (allLegs: JourneyLegData[], legIdx: number, legFraction: number): LatLngPoint[] => {
      const out: LatLngPoint[] = [];
      for (let i = 0; i < legIdx; i += 1) {
        out.push(...allLegs[i].path);
      }
      const cur = allLegs[legIdx];
      if (!cur || cur.path.length === 0) return out;
      const maxIdx = Math.max(0, Math.min(cur.path.length - 1, Math.floor(legFraction * (cur.path.length - 1))));
      for (let j = 0; j <= maxIdx; j += 1) {
        out.push(cur.path[j]);
      }
      return out;
    },
    []
  );

  // 1) Fetch entire 4-leg road journey in a single Routes API request
  useEffect(() => {
    if (!map || !routesLib?.Route || !mapsLib?.Polyline || fetchedRef.current) return;
    if (inFlightRef.current) return;
    let cancelled = false;
    const RouteApi = routesLib.Route;

    onLoadingRef.current(true);
    onErrorRef.current('');

    const promise = RouteApi.computeRoutes({
      origin: 'Islamabad, Pakistan',
      destination: 'Murree, Pakistan',
      intermediates: [
        { location: 'Bahawalnagar, Pakistan' },
        { location: 'Bahawalpur, Pakistan' },
        { location: 'Islamabad, Pakistan' },
      ],
      travelMode: 'DRIVING',
      fields: ['path', 'legs', 'distanceMeters', 'durationMillis', 'viewport'],
    })
      .then((res) => {
        if (cancelled) return;
        fetchedRef.current = true;
        const route = res.routes?.[0];
        if (!route || !route.path || route.path.length === 0) {
          throw new Error('Route not found.');
        }

        const fullPath = route.path.map(toLatLngLiteral);
        const rawLegs = route.legs || [];
        let cursor = 0;

        const parsedLegs: JourneyLegData[] = LEG_META.map((meta, idx) => {
          const raw = rawLegs[idx];
          let legPath: LatLngPoint[] = [];
          if (raw?.path && raw.path.length > 1) {
            legPath = raw.path.map(toLatLngLiteral);
          } else if (raw?.startLocation && raw?.endLocation) {
            const sPt = toLatLngLiteral(raw.startLocation);
            const ePt = toLatLngLiteral(raw.endLocation);
            const sIdx = findNearestIndex(fullPath, sPt, cursor);
            const eIdx = findNearestIndex(fullPath, ePt, sIdx);
            legPath = fullPath.slice(sIdx, Math.max(sIdx + 2, eIdx + 1));
            cursor = Math.max(cursor, eIdx);
          } else {
            const chunk = Math.ceil(fullPath.length / LEG_META.length);
            legPath = fullPath.slice(idx * chunk, Math.min(fullPath.length, (idx + 1) * chunk + 1));
          }
          if (legPath.length === 0) {
            legPath = [fullPath[0], fullPath[fullPath.length - 1]];
          }
          return {
            id: meta.id,
            shortLabel: meta.shortLabel,
            title: meta.title,
            dateNote: meta.dateNote,
            fromName: meta.fromName,
            toName: meta.toName,
            path: legPath,
            distanceKm: Math.round((raw?.distanceMeters || 0) / 1000),
            durationText: formatDuration(raw?.durationMillis),
            startPos: legPath[0],
            endPos: legPath[legPath.length - 1],
          };
        });

        // Build 4 city pins from actual route leg endpoints (no hardcoded lat/lng!)
        const cityStops: JourneyStop[] = [
          {
            key: 'isb',
            label: 'Islamabad',
            color: '#d8b46e',
            glyph: '1',
            pos: parsedLegs[0].startPos,
          },
          {
            key: 'bwn',
            label: 'Bahawalnagar',
            color: '#e598aa',
            glyph: '2',
            pos: parsedLegs[0].endPos,
          },
          {
            key: 'bwp',
            label: 'Bahawalpur',
            color: '#c7b4e8',
            glyph: '3',
            pos: parsedLegs[1].endPos,
          },
          {
            key: 'murree',
            label: 'Murree',
            color: '#8ee3cf',
            glyph: '4',
            pos: parsedLegs[3].endPos,
          },
        ];

        setLegs(parsedLegs);
        setStops(cityStops);
        onLegsLoadedRef.current(parsedLegs);
        onLoadingRef.current(false);

        const mapWithFit = map as unknown as {
          fitBounds: (bounds: unknown, padding?: Record<string, number>) => void;
        };
        if (route.viewport) {
          mapWithFit.fitBounds(route.viewport, { top: 96, right: 34, bottom: 196, left: 34 });
        } else if (coreLib?.LatLngBounds) {
          const bounds = new coreLib.LatLngBounds();
          fullPath.forEach((pt) => bounds.extend(pt));
          mapWithFit.fitBounds(bounds, { top: 96, right: 34, bottom: 196, left: 34 });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        fetchedRef.current = true;
        onLoadingRef.current(false);
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          onErrorRef.current('Map route limit reached for today.');
        } else {
          onErrorRef.current('Unable to load route right now.');
        }
      })
      .finally(() => {
        inFlightRef.current = null;
      });

    inFlightRef.current = promise;
    return () => {
      cancelled = true;
    };
  }, [map, routesLib, mapsLib, coreLib]);

  // 2) Create imperative polylines & car AdvancedMarkerElement once legs arrive
  useEffect(() => {
    if (!map || !mapsLib?.Polyline || legs.length === 0) return;
    const PolylineCtor = mapsLib.Polyline;
    const allPts = legs.flatMap((l) => l.path);

    const ghost = new PolylineCtor({
      path: allPts,
      strokeColor: '#ecd6a8',
      strokeOpacity: 0.25,
      strokeWeight: 3,
      geodesic: true,
      map,
    });
    const glow = new PolylineCtor({
      path: reducedMotion ? allPts : [allPts[0]],
      strokeColor: '#ecd6a8',
      strokeOpacity: 0.36,
      strokeWeight: 10,
      map,
    });
    const active = new PolylineCtor({
      path: reducedMotion ? allPts : [allPts[0]],
      strokeColor: '#e598aa',
      strokeOpacity: 0.96,
      strokeWeight: 4,
      map,
    });

    ghostLineRef.current = ghost;
    glowLineRef.current = glow;
    activeLineRef.current = active;

    if (markerLib?.AdvancedMarkerElement) {
      const { root, rotator } = createCarMarkerNode();
      const marker = new markerLib.AdvancedMarkerElement({
        map,
        position: legs[0].startPos,
        title: 'Our journey car',
        zIndex: 999,
      });
      if (marker.append) {
        marker.append(root);
      }
      carMarkerRef.current = marker;
      carRotatorRef.current = rotator;
    }

    return () => {
      ghost.setMap(null);
      glow.setMap(null);
      active.setMap(null);
      if (carMarkerRef.current) {
        carMarkerRef.current.map = null;
        carMarkerRef.current = null;
      }
      ghostLineRef.current = null;
      glowLineRef.current = null;
      activeLineRef.current = null;
    };
  }, [map, mapsLib, markerLib, legs, reducedMotion]);

  // 3) Reset animation when user taps Replay
  useEffect(() => {
    if (legs.length === 0) return;
    animStateRef.current = { legIdx: 0, legProgress: 0, pauseMs: 0 };
    onActiveLegChangeRef.current(0);
    onProgressRef.current(0);
    if (glowLineRef.current && activeLineRef.current) {
      glowLineRef.current.setPath([legs[0].startPos]);
      activeLineRef.current.setPath([legs[0].startPos]);
    }
    if (carMarkerRef.current) {
      carMarkerRef.current.position = legs[0].startPos;
    }
  }, [replayKey, legs]);

  // 4) When user taps a specific leg chip, snap car & fit bounds cleanly to that leg
  useEffect(() => {
    if (!map || legs.length === 0) return;
    const clampedIdx = Math.max(0, Math.min(legs.length - 1, activeLegIdx));
    if (animStateRef.current.legIdx !== clampedIdx) {
      animStateRef.current = { legIdx: clampedIdx, legProgress: 0, pauseMs: 0 };
      const leg = legs[clampedIdx];
      const drawn = buildCombinedPathUpTo(legs, clampedIdx, 0);
      glowLineRef.current?.setPath(drawn);
      activeLineRef.current?.setPath(drawn);
      if (carMarkerRef.current) {
        carMarkerRef.current.position = leg.startPos;
      }
      const mapWithFit = map as unknown as {
        fitBounds: (bounds: unknown, padding?: Record<string, number>) => void;
      };
      if (coreLib?.LatLngBounds) {
        const bounds = new coreLib.LatLngBounds();
        leg.path.forEach((pt) => bounds.extend(pt));
        mapWithFit.fitBounds(bounds, { top: 105, right: 36, bottom: 205, left: 36 });
      }
    }
  }, [activeLegIdx, legs, map, coreLib, buildCombinedPathUpTo]);

  // 5) 60fps requestAnimationFrame loop driving the car & drawing the glowing line
  useEffect(() => {
    if (legs.length === 0 || reducedMotion) return;
    let lastTime = performance.now();
    let lastProgressReport = 0;

    const tick = (now: number) => {
      const dtMs = Math.min(80, Math.max(0, now - lastTime));
      lastTime = now;

      if (isPlayingRef.current) {
        const st = animStateRef.current;
        if (st.pauseMs > 0) {
          st.pauseMs = Math.max(0, st.pauseMs - dtMs);
        } else {
          const curLeg = legs[st.legIdx];
          const durMs = (LEG_META[st.legIdx]?.durationSec || 4) * 1000;
          st.legProgress += dtMs / durMs;

          if (st.legProgress >= 1) {
            st.legProgress = 1;
            const completedPath = buildCombinedPathUpTo(legs, st.legIdx, 1);
            glowLineRef.current?.setPath(completedPath);
            activeLineRef.current?.setPath(completedPath);
            if (carMarkerRef.current) carMarkerRef.current.position = curLeg.endPos;

            if (st.legIdx < legs.length - 1) {
              soundEngine.playSparkle();
              st.legIdx += 1;
              st.legProgress = 0;
              st.pauseMs = 900;
              onActiveLegChangeRef.current(st.legIdx);
            } else {
              // Brief pause at Murree, then gracefully loop from Islamabad
              st.pauseMs = 2200;
              st.legIdx = 0;
              st.legProgress = 0;
              onActiveLegChangeRef.current(0);
            }
          } else {
            const path = curLeg.path;
            const exact = st.legProgress * Math.max(1, path.length - 1);
            const idx = Math.min(path.length - 2, Math.floor(exact));
            const frac = exact - idx;
            const p0 = path[idx];
            const p1 = path[Math.min(path.length - 1, idx + 1)];
            const interp: LatLngPoint = {
              lat: p0.lat + (p1.lat - p0.lat) * frac,
              lng: p0.lng + (p1.lng - p0.lng) * frac,
            };

            const drawn = buildCombinedPathUpTo(legs, st.legIdx, st.legProgress);
            drawn.push(interp);
            glowLineRef.current?.setPath(drawn);
            activeLineRef.current?.setPath(drawn);

            if (carMarkerRef.current) {
              carMarkerRef.current.position = interp;
            }
            if (carRotatorRef.current && sqDist(p0, p1) > 0) {
              const deg = computeBearingDeg(p0, p1);
              carRotatorRef.current.style.transform = `rotate(${deg}deg)`;
            }
          }

          if (now - lastProgressReport > 140) {
            lastProgressReport = now;
            const overall = (st.legIdx + st.legProgress) / legs.length;
            onProgressRef.current(Math.min(1, Math.max(0, overall)));
          }
        }
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [legs, reducedMotion, buildCombinedPathUpTo]);

  return (
    <>
      {stops.map((s) => (
        <AdvancedMarker
          key={s.key}
          position={s.pos}
          title={`Tap to view ${s.label} memories`}
          onClick={() => onSelectCity(s)}
        >
          <Pin
            background={s.color}
            borderColor="#fff9ee"
            glyphColor="#08050d"
            glyphText={s.glyph}
            scale={0.95}
          />
        </AdvancedMarker>
      ))}
    </>
  );
}

interface DistanceMapSceneProps {
  scene: SceneDoc;
  memories: MemoryDoc[];
  media?: MediaAssetDoc[];
  reducedMotion: boolean;
  onSelectMedia?: (asset: MediaAssetDoc) => void;
}

export function DistanceMapScene({
  scene,
  memories,
  media = [],
  reducedMotion,
  onSelectMedia,
}: DistanceMapSceneProps) {
  const apiKey = ENV_CONFIG.googleMapsApiKey;
  const isStill = reducedMotion || scene.animationPreset === 'still';

  const [legs, setLegs] = useState<JourneyLegData[]>([]);
  const [activeLegIdx, setActiveLegIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(!isStill);
  const [replayKey, setReplayKey] = useState(0);
  const [overallProgress, setOverallProgress] = useState(0);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [routeError, setRouteError] = useState('');
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [selectedStop, setSelectedStop] = useState<JourneyStop | null>(null);

  const cityMedia = useMemo(() => {
    if (!selectedStop) return [];
    const tokens: Record<string, string[]> = {
      isb: ['islamabad', 'isb'],
      bwn: ['bahawalnagar', 'bwn'],
      bwp: ['bahawalpur', 'bwp'],
      murree: ['murree', 'muree'],
    };
    const keys = tokens[selectedStop.key] || [selectedStop.label.toLowerCase()];
    return media.filter((m) => {
      const hay = `${m.location} ${m.caption} ${(m.tags || []).join(' ')} ${m.fileName}`.toLowerCase();
      return keys.some((k) => hay.includes(k));
    });
  }, [selectedStop, media]);

  const activeLeg = legs[activeLegIdx] || null;
  const activeMeta = LEG_META[activeLegIdx] || LEG_META[0];

  const distanceTimeline = useMemo(() => {
    const preferredIds = new Set([
      'mem_start_talking',
      'mem_online_nikah',
      'mem_nov_3_bwn',
      'mem_bwp_days',
      'mem_nov_23_isb',
      'mem_dec_12_bwn',
      'mem_dec_13_meetup',
      'mem_aug_12_2026',
    ]);
    const picked = memories.filter((m) => preferredIds.has(m.id));
    return picked.length >= 3 ? picked : memories.slice(0, 8);
  }, [memories]);

  const directionsExternalUrl =
    'https://www.google.com/maps/dir/?api=1&origin=Islamabad%2C+Pakistan&destination=Murree%2C+Pakistan&waypoints=Bahawalnagar%2C+Pakistan%7CBahawalpur%2C+Pakistan%7CIslamabad%2C+Pakistan&travelmode=driving';

  const handleSelectLeg = (idx: number) => {
    soundEngine.unlock();
    soundEngine.playSparkle();
    setActiveLegIdx(idx);
    setOverallProgress(idx / LEG_META.length);
  };

  const handleReplay = () => {
    soundEngine.unlock();
    soundEngine.playSparkle();
    setReplayKey((k) => k + 1);
    setActiveLegIdx(0);
    setIsPlaying(true);
  };

  return (
    <div className="relative z-10 w-full h-full overflow-hidden">
      {/* Full-bleed Live Google Map Background */}
      <div
        data-swipe-ignore="true"
        className="absolute inset-0 w-full h-full bg-[#0e0817]"
      >
        {apiKey ? (
          <APIProvider apiKey={apiKey} language="en" region="PK">
            <GoogleMap
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              defaultCenter={{ lat: 31.6, lng: 73.1 }}
              defaultZoom={6}
              gestureHandling="greedy"
              disableDefaultUI
              zoomControl={false}
              colorScheme="DARK"
              style={{ width: '100%', height: '100%' }}
            >
              <JourneyLayer
                isPlaying={isPlaying}
                reducedMotion={isStill}
                activeLegIdx={activeLegIdx}
                replayKey={replayKey}
                onLegsLoaded={setLegs}
                onActiveLegChange={setActiveLegIdx}
                onProgress={setOverallProgress}
                onError={setRouteError}
                onLoading={setLoadingRoute}
                onSelectCity={(stop) => {
                  soundEngine.unlock();
                  soundEngine.playSparkle();
                  setSelectedStop(stop);
                }}
              />
            </GoogleMap>
          </APIProvider>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center bg-gradient-to-b from-[#170e26] to-[#0d0716]">
            <Navigation className="w-8 h-8 text-[#d8b46e] mb-2" />
            <p className="font-display-serif text-2xl text-[#fff9ee]">
              ISB → BWN → BWP → ISB → Murree
            </p>
            <p className="text-xs text-[#c7b4e8]/75 mt-1 max-w-[260px]">
              Google Maps API key is required to play the live animated road journey.
            </p>
          </div>
        )}
      </div>

      {/* Subtle cinematic top & bottom scrims so text reads effortlessly over map */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-44 bg-gradient-to-b from-[#08050d]/92 via-[#08050d]/55 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 h-64 bg-gradient-to-t from-[#08050d]/96 via-[#08050d]/72 to-transparent"
      />

      {/* Top Floating Title */}
      <div className="pointer-events-none absolute top-14 md:top-16 inset-x-0 px-5 text-center z-20">
        <p className="text-[10.5px] md:text-xs tracking-[0.24em] uppercase text-[#d8b46e]/95">
          {scene.chapterLabel || 'Chapter 02'}
        </p>
        <h2 className="font-display-serif text-3xl md:text-4xl lg:text-5xl text-[#fff9ee] tracking-wide drop-shadow-[0_2px_14px_rgba(0,0,0,0.75)]">
          {scene.title}
        </h2>
        <div className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#08050d]/78 backdrop-blur-md border border-[#d8b46e]/30 text-[10.5px] md:text-xs text-[#fff9ee]">
          <RouteIcon className="w-3 h-3 text-[#d8b46e]" />
          {loadingRoute ? (
            <span>Loading full 4-leg route…</span>
          ) : routeError ? (
            <span className="text-[#e598aa]">{routeError}</span>
          ) : activeLeg ? (
            <span className="tabular-nums-clean">
              {activeLeg.shortLabel}
              {activeLeg.distanceKm > 0 ? ` · ${activeLeg.distanceKm} km` : ''}
              {activeLeg.durationText ? ` · ${activeLeg.durationText}` : ''}
            </span>
          ) : (
            <span>ISB → BWN → BWP → ISB → Murree</span>
          )}
        </div>
      </div>

      {/* Bottom Floating Journey Controller Card */}
      <div
        data-swipe-ignore="true"
        className="absolute bottom-[78px] md:bottom-[84px] inset-x-3.5 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-[min(92vw,720px)] z-20 rounded-2xl border border-[#d8b46e]/30 bg-[#0d0716]/88 backdrop-blur-md p-3 md:p-4 shadow-[0_14px_40px_rgba(0,0,0,0.65)]"
      >
        {/* Active leg heading + Play/Pause/Replay */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="min-w-0">
            <p className="font-display-serif text-lg text-[#ecd6a8] leading-tight truncate">
              {activeMeta.title}
            </p>
            <p className="text-[10.5px] text-[#c7b4e8]/80 truncate">{activeMeta.dateNote}</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {!isStill && (
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? 'Pause journey' : 'Play journey'}
                className="w-8 h-8 rounded-full bg-[#d8b46e] text-[#08050d] flex items-center justify-center hover:bg-[#ecd6a8] transition-colors"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
              </button>
            )}
            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay car journey"
              className="w-8 h-8 rounded-full border border-[#d8b46e]/35 text-[#ecd6a8] flex items-center justify-center hover:bg-[#d8b46e]/12 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Continuous progress bar */}
        <div className="h-[3px] w-full rounded-full bg-white/15 overflow-hidden mb-2.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#d8b46e] via-[#e598aa] to-[#c7b4e8] transition-all duration-150"
            style={{ width: `${Math.round((isStill ? 1 : overallProgress) * 100)}%` }}
          />
        </div>

        {/* 4 Leg Jump Chips */}
        <div className="grid grid-cols-4 gap-1 mb-2">
          {LEG_META.map((meta, idx) => (
            <button
              key={meta.id}
              type="button"
              onClick={() => handleSelectLeg(idx)}
              className={`py-1 px-1 rounded-lg text-[9.5px] font-medium truncate transition-colors ${
                activeLegIdx === idx
                  ? 'bg-[#d8b46e] text-[#08050d]'
                  : 'bg-[#170f26]/80 text-[#c7b4e8]/80 border border-[#c7b4e8]/15 hover:border-[#d8b46e]/40'
              }`}
            >
              {idx + 1}. {meta.shortLabel.replace(' → ', '→')}
            </button>
          ))}
        </div>

        {/* Expandable Long-Distance Timeline Drawer Toggle */}
        <div className="flex items-center justify-between pt-1.5 border-t border-[#c7b4e8]/12">
          <button
            type="button"
            onClick={() => setTimelineOpen((o) => !o)}
            className="inline-flex items-center gap-1 text-[10.5px] text-[#ecd6a8]/90 hover:text-[#fff9ee] transition-colors"
          >
            <MapPin className="w-3 h-3 text-[#e598aa]" />
            <span>Long-Distance Timeline</span>
            {timelineOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          </button>
          <a
            href={directionsExternalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[10px] text-[#c7b4e8]/75 hover:text-[#ecd6a8] transition-colors"
          >
            Open Maps
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <AnimatePresence>
          {timelineOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28 }}
              className="overflow-hidden"
            >
              <div className="pt-2.5 mt-2 border-t border-[#c7b4e8]/12 max-h-[160px] overflow-y-auto flex flex-col gap-1.5 pr-1">
                {distanceTimeline.map((item) => (
                  <div key={item.id} className="flex items-baseline justify-between gap-2 text-[10.5px]">
                    <span className="text-[#fff9ee]/92 truncate">{item.title}</span>
                    <span className="text-[#ecd6a8]/85 tabular-nums-clean shrink-0">
                      {item.dateLabel}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* #14 City Memory Pin Popup */}
      <AnimatePresence>
        {selectedStop && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedStop(null)}
            className="absolute inset-0 z-35 bg-[#08050d]/82 backdrop-blur-md flex items-center justify-center p-5"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[320px] md:max-w-lg rounded-2xl border border-[#d8b46e]/35 bg-[#140b22] p-4 md:p-6 shadow-2xl flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] tracking-[0.2em] uppercase text-[#d8b46e]">City Memories</p>
                  <h3 className="font-display-serif text-2xl md:text-3xl text-[#fff9ee]">{selectedStop.label}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStop(null)}
                  aria-label="Close city memories"
                  className="p-1.5 rounded-full text-[#c7b4e8]/75 hover:text-white hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {cityMedia.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-3 max-h-[260px] md:max-h-[340px] overflow-y-auto">
                  {cityMedia.map((asset) => (
                    <MediaFrame
                      key={asset.id}
                      asset={asset}
                      aspectClass="aspect-[4/5] rounded-xl"
                      onClick={() => onSelectMedia?.(asset)}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-[#c7b4e8]/18 bg-[#0c0615] p-5 text-center">
                  <MapPin className="w-5 h-5 text-[#e598aa] mx-auto mb-2" />
                  <p className="text-xs text-[#fff9ee]/90">
                    No photos tagged “{selectedStop.label}” yet.
                  </p>
                  <p className="text-[10.5px] text-[#c7b4e8]/65 mt-1">
                    Add photos in Admin Studio → Media and set location to {selectedStop.label} to show them here automatically.
                  </p>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
