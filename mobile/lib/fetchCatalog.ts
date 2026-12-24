import AsyncStorage from '@react-native-async-storage/async-storage';

import { getSupabase, readSupabasePublicConfig } from '@/lib/supabase';
import {
  hydrateFromLive,
  type MaterialRow,
  type ProgrammeRow,
} from '@/lib/hydrateCatalog';
import type { Course, Department, Material } from '@/data/mockCatalog';

const PAGE = 1000;
const CACHE_KEY = 'brainbank.catalog.live.v1';

/** Fields the mobile screens actually use after hydrate. Skip bulky unused columns. */
export const MATERIAL_SELECT =
  'id,title,course_code,department,level,material_type,file_path,source,download_count';

type CatalogCache = {
  savedAt: string;
  rows: MaterialRow[];
  programmes: ProgrammeRow[];
};

async function fetchAllMaterials(): Promise<MaterialRow[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const out: MaterialRow[] = [];
  for (let from = 0; from < 20000; from += PAGE) {
    const to = from + PAGE - 1;
    const { data, error } = await sb
      .from('materials')
      .select(MATERIAL_SELECT)
      .eq('published', true)
      .order('created_at', { ascending: false })
      .range(from, to);
    if (error) throw error;
    const batch = (data || []) as MaterialRow[];
    out.push(...batch);
    if (batch.length < PAGE) break;
  }
  return out;
}

async function fetchProgrammes(): Promise<ProgrammeRow[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb
    .from('programmes')
    .select('id,name,short_name,code,sort_order')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });
  if (error) throw error;
  return (data || []) as ProgrammeRow[];
}

export type LiveCatalog = {
  departments: Department[];
  courses: Course[];
  materials: Material[];
  materialCount: number;
};

function hydrateCatalog(rows: MaterialRow[], programmes: ProgrammeRow[]): LiveCatalog {
  const { url } = readSupabasePublicConfig();
  const hydrated = hydrateFromLive(rows, programmes, url);
  return {
    ...hydrated,
    materialCount: hydrated.materials.length,
  };
}

export async function readCatalogCache(): Promise<LiveCatalog | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CatalogCache;
    if (!parsed?.rows?.length) return null;
    return hydrateCatalog(parsed.rows, parsed.programmes || []);
  } catch {
    return null;
  }
}

async function writeCatalogCache(rows: MaterialRow[], programmes: ProgrammeRow[]) {
  try {
    const payload: CatalogCache = {
      savedAt: new Date().toISOString(),
      rows,
      programmes,
    };
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Cache is best-effort; a full disk should not block browsing.
  }
}

/** Load published catalog via anon key. Throws on network/API errors. */
export async function fetchLiveCatalog(): Promise<LiveCatalog> {
  const [rows, programmes] = await Promise.all([
    fetchAllMaterials(),
    fetchProgrammes(),
  ]);
  if (rows.length) {
    await writeCatalogCache(rows, programmes);
  }
  return hydrateCatalog(rows, programmes);
}
