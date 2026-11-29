import { useEffect, useState } from 'react';
import type { Job, Meta, Readout, Trial, TrialRow } from './types';

const cache = new Map<string, Promise<unknown>>();

function get<T>(path: string, kind: 'json' | 'text' = 'json'): Promise<T> {
  let hit = cache.get(path);
  if (!hit) {
    hit = fetch(`/data/${path}`).then((response) => {
      if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
      return kind === 'json' ? response.json() : response.text();
    });
    hit.catch(() => cache.delete(path));
    cache.set(path, hit);
  }
  return hit as Promise<T>;
}

export interface Core {
  readout: Readout;
  meta: Meta;
  trials: TrialRow[];
  jobs: Job[];
}

export const loadCore = (): Promise<Core> =>
  Promise.all([get<Readout>('readout.json'), get<Meta>('meta.json'), get<TrialRow[]>('trials.json'), get<Job[]>('jobs.json')]).then(
    ([readout, meta, trials, jobs]) => ({ readout, meta, trials, jobs }),
  );

export const loadTrial = (id: string) => get<Trial>(`trials/${encodeURIComponent(id)}.json`);
export const loadText = (name: string) => get<string>(name, 'text');

type State<T> = { data: T | null; error: Error | null };

function useAsync<T>(factory: () => Promise<T>, key: string): State<T> {
  const [state, setState] = useState<State<T> & { key: string }>({ data: null, error: null, key });
  useEffect(() => {
    let live = true;
    factory().then(
      (data) => live && setState({ data, error: null, key }),
      (error: Error) => live && setState({ data: null, error, key }),
    );
    return () => {
      live = false;
    };
    // The key identifies the request; the factory closes over the same inputs.
  }, [key]);
  return state.key === key ? state : { data: null, error: null };
}

export const useCore = () => useAsync(loadCore, 'core');
export const useTrial = (id: string | undefined) => useAsync(() => (id ? loadTrial(id) : Promise.reject(new Error('No trial id'))), `trial:${id}`);
export const useText = (name: string) => useAsync(() => loadText(name), `text:${name}`);
