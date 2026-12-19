"use client";

import { useEffect, useState } from "react";
import { EMPTY_SEARCH_RESULTS, type SearchResults } from "@/lib/search-client";

type SearchState = {
  results: SearchResults;
  loading: boolean;
  error: string | null;
};

/** Debounced, abortable search shared by the hero field and the header dialog. */
export function useSearchResults(query: string, delay = 220): SearchState {
  const [state, setState] = useState<SearchState>({
    results: EMPTY_SEARCH_RESULTS,
    loading: false,
    error: null,
  });

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setState({ results: EMPTY_SEARCH_RESULTS, loading: false, error: null });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState((current) => ({ ...current, loading: true, error: null }));
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error(`Search failed: ${response.status}`);
        const data = (await response.json()) as SearchResults;
        setState({ results: data, loading: false, error: null });
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        setState({ results: EMPTY_SEARCH_RESULTS, loading: false, error: "Search is temporarily unavailable." });
      }
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, delay]);

  return state;
}
