import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { dateRangePresets, type DateRange } from '../../hooks/useDateRange';

const DEFAULT_PRESET = '30days';
const PERIOD_KEYS = ['periodo', 'inicio', 'fim'];

/**
 * Período do painel guardado na URL (?periodo=7days ou ?periodo=custom&inicio=...&fim=...),
 * para valer em todas as abas e poder ser compartilhado por link.
 */
export function usePeriodParams() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('periodo') ?? DEFAULT_PRESET;
  const selectedPreset = dateRangePresets.some((p) => p.value === requested) ? requested : DEFAULT_PRESET;
  const inicio = params.get('inicio');
  const fim = params.get('fim');

  const dateRange = useMemo((): DateRange => {
    if (selectedPreset === 'custom') return { startDate: inicio, endDate: fim };
    return dateRangePresets.find((p) => p.value === selectedPreset)!.getDates();
  }, [selectedPreset, inicio, fim]);

  const setPreset = useCallback(
    (preset: string) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('inicio');
          next.delete('fim');
          if (preset === DEFAULT_PRESET) next.delete('periodo');
          else next.set('periodo', preset);
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const setCustomDates = useCallback(
    (start: string | null, end: string | null) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('periodo', 'custom');
          if (start) next.set('inicio', start);
          else next.delete('inicio');
          if (end) next.set('fim', end);
          else next.delete('fim');
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const queryParams = useMemo(() => {
    const query: Record<string, string> = {};
    if (dateRange.startDate) query.startDate = dateRange.startDate;
    if (dateRange.endDate) query.endDate = dateRange.endDate;
    return query;
  }, [dateRange]);

  /** "?periodo=..." para levar o mesmo período ao trocar de aba */
  const periodSearch = useMemo(() => {
    const kept = new URLSearchParams();
    for (const key of PERIOD_KEYS) {
      const value = params.get(key);
      if (value) kept.set(key, value);
    }
    const text = kept.toString();
    return text ? `?${text}` : '';
  }, [params]);

  return { dateRange, selectedPreset, setPreset, setCustomDates, queryParams, periodSearch };
}
