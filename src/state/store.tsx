import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { WatchState } from '../types';
import { allEpisodesSorted, getShow, shows } from '../data/shows';
import { supabase } from '../lib/supabase';
import { useAuth } from './auth';

function emptyState(): WatchState {
  return { watched: {}, lastWatched: {}, following: [], ratings: {} };
}

interface StoreValue {
  state: WatchState;
  loading: boolean;
  isWatched: (showId: string, episodeId: string) => boolean;
  toggleEpisode: (showId: string, episodeId: string) => void;
  markSeasonWatched: (showId: string, seasonNumber: number, watched: boolean) => void;
  isFollowing: (showId: string) => boolean;
  toggleFollow: (showId: string) => void;
  rateShow: (showId: string, rating: number) => void;
  clearAllData: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user!.id;
  const [state, setState] = useState<WatchState>(emptyState);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    async function load() {
      const [followsRes, watchedRes, ratingsRes] = await Promise.all([
        supabase.from('follows').select('show_id').eq('user_id', userId),
        supabase.from('watched_episodes').select('show_id, episode_id, watched_at').eq('user_id', userId),
        supabase.from('ratings').select('show_id, rating').eq('user_id', userId),
      ]);
      if (cancelled) return;

      const watched: Record<string, string[]> = {};
      const lastWatched: Record<string, string> = {};
      for (const row of watchedRes.data ?? []) {
        (watched[row.show_id] ??= []).push(row.episode_id);
        if (!lastWatched[row.show_id] || row.watched_at > lastWatched[row.show_id]) {
          lastWatched[row.show_id] = row.watched_at;
        }
      }
      const ratings: Record<string, number> = {};
      for (const row of ratingsRes.data ?? []) ratings[row.show_id] = row.rating;

      setState({
        watched,
        lastWatched,
        following: (followsRes.data ?? []).map((r) => r.show_id),
        ratings,
      });
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const isWatched = useCallback(
    (showId: string, episodeId: string) => state.watched[showId]?.includes(episodeId) ?? false,
    [state.watched],
  );

  const toggleEpisode = useCallback(
    (showId: string, episodeId: string) => {
      const wasWatched = state.watched[showId]?.includes(episodeId) ?? false;
      const nowIso = new Date().toISOString();

      setState((prev) => {
        const current = prev.watched[showId] ?? [];
        const next = current.includes(episodeId)
          ? current.filter((id) => id !== episodeId)
          : [...current, episodeId];
        return {
          ...prev,
          watched: { ...prev.watched, [showId]: next },
          lastWatched: { ...prev.lastWatched, [showId]: nowIso },
        };
      });

      const query = wasWatched
        ? supabase.from('watched_episodes').delete().eq('user_id', userId).eq('episode_id', episodeId)
        : supabase.from('watched_episodes').insert({ user_id: userId, show_id: showId, episode_id: episodeId });
      query.then(({ error }) => {
        if (error) console.error('Failed to sync watched episode', error);
      });
    },
    [state.watched, userId],
  );

  const markSeasonWatched = useCallback(
    (showId: string, seasonNumber: number, watched: boolean) => {
      const show = getShow(showId);
      if (!show) return;
      const season = show.seasons.find((s) => s.number === seasonNumber);
      if (!season) return;
      const ids = season.episodes.map((e) => e.id);
      const nowIso = new Date().toISOString();

      setState((prev) => {
        const current = new Set(prev.watched[showId] ?? []);
        if (watched) ids.forEach((id) => current.add(id));
        else ids.forEach((id) => current.delete(id));
        return {
          ...prev,
          watched: { ...prev.watched, [showId]: Array.from(current) },
          lastWatched: { ...prev.lastWatched, [showId]: nowIso },
        };
      });

      const query = watched
        ? supabase.from('watched_episodes').upsert(ids.map((episode_id) => ({ user_id: userId, show_id: showId, episode_id })))
        : supabase.from('watched_episodes').delete().eq('user_id', userId).in('episode_id', ids);
      query.then(({ error }) => {
        if (error) console.error('Failed to sync season watch state', error);
      });
    },
    [userId],
  );

  const isFollowing = useCallback((showId: string) => state.following.includes(showId), [state.following]);

  const toggleFollow = useCallback(
    (showId: string) => {
      const wasFollowing = state.following.includes(showId);
      setState((prev) => ({
        ...prev,
        following: wasFollowing ? prev.following.filter((id) => id !== showId) : [...prev.following, showId],
      }));

      const query = wasFollowing
        ? supabase.from('follows').delete().eq('user_id', userId).eq('show_id', showId)
        : supabase.from('follows').insert({ user_id: userId, show_id: showId });
      query.then(({ error }) => {
        if (error) console.error('Failed to sync follow state', error);
      });
    },
    [state.following, userId],
  );

  const rateShow = useCallback(
    (showId: string, rating: number) => {
      setState((prev) => ({ ...prev, ratings: { ...prev.ratings, [showId]: rating } }));
      supabase
        .from('ratings')
        .upsert({ user_id: userId, show_id: showId, rating, updated_at: new Date().toISOString() })
        .then(({ error }) => {
          if (error) console.error('Failed to sync rating', error);
        });
    },
    [userId],
  );

  const clearAllData = useCallback(() => {
    setState(emptyState());
    Promise.all([
      supabase.from('follows').delete().eq('user_id', userId),
      supabase.from('watched_episodes').delete().eq('user_id', userId),
      supabase.from('ratings').delete().eq('user_id', userId),
    ]).then((results) => {
      const failed = results.find((r) => r.error);
      if (failed?.error) console.error('Failed to clear data', failed.error);
    });
  }, [userId]);

  const value = useMemo<StoreValue>(
    () => ({
      state,
      loading,
      isWatched,
      toggleEpisode,
      markSeasonWatched,
      isFollowing,
      toggleFollow,
      rateShow,
      clearAllData,
    }),
    [state, loading, isWatched, toggleEpisode, markSeasonWatched, isFollowing, toggleFollow, rateShow, clearAllData],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}

export function watchedCount(state: WatchState, showId: string): number {
  return state.watched[showId]?.length ?? 0;
}

export function totalEpisodes(showId: string): number {
  const show = getShow(showId);
  if (!show) return 0;
  return show.seasons.reduce((sum, s) => sum + s.episodes.length, 0);
}

export function nextUnwatchedEpisode(state: WatchState, showId: string) {
  const show = getShow(showId);
  if (!show) return undefined;
  const watchedIds = new Set(state.watched[showId] ?? []);
  const eps = allEpisodesSorted(show).filter((e) => e.airDate <= '2026-07-03');
  return eps.find((e) => !watchedIds.has(e.id));
}

export function totalWatchedMinutes(state: WatchState): number {
  let minutes = 0;
  for (const show of shows) {
    const watchedIds = new Set(state.watched[show.id] ?? []);
    for (const season of show.seasons) {
      for (const ep of season.episodes) {
        if (watchedIds.has(ep.id)) minutes += ep.runtime;
      }
    }
  }
  return minutes;
}

export function totalWatchedEpisodes(state: WatchState): number {
  return Object.values(state.watched).reduce((sum, arr) => sum + arr.length, 0);
}

export function completedShowsCount(state: WatchState): number {
  return shows.filter((show) => {
    const total = show.seasons.reduce((sum, s) => sum + s.episodes.length, 0);
    const watched = state.watched[show.id]?.length ?? 0;
    return show.status === 'Ended' && total > 0 && watched === total;
  }).length;
}
