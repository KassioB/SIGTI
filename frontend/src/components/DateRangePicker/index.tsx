import { useState } from 'react';
import { PiCalendarBlankBold, PiCaretDownBold } from 'react-icons/pi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { dateRangePresets, type DateRange } from '../../hooks/useDateRange';

interface DateRangePickerProps {
  dateRange: DateRange;
  selectedPreset: string;
  onPresetChange: (preset: string) => void;
  onCustomDateChange: (start: string | null, end: string | null) => void;
}

const formatDisplayDate = (dateStr: string) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
};

export function DateRangePicker({ dateRange, selectedPreset, onPresetChange, onCustomDateChange }: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [tempStart, setTempStart] = useState(dateRange.startDate || '');
  const [tempEnd, setTempEnd] = useState(dateRange.endDate || '');

  // Ao abrir, os campos personalizados partem do período em vigor
  const handleOpenChange = (open: boolean) => {
    if (open) {
      setTempStart(dateRange.startDate || '');
      setTempEnd(dateRange.endDate || '');
    }
    setIsOpen(open);
  };

  const displayText = (() => {
    if (selectedPreset === 'custom') {
      if (dateRange.startDate && dateRange.endDate) {
        return `${formatDisplayDate(dateRange.startDate)} a ${formatDisplayDate(dateRange.endDate)}`;
      }
      if (dateRange.startDate) return `De ${formatDisplayDate(dateRange.startDate)}`;
      if (dateRange.endDate) return `Até ${formatDisplayDate(dateRange.endDate)}`;
      return 'Personalizado';
    }
    return dateRangePresets.find((p) => p.value === selectedPreset)?.label || 'Selecionar';
  })();

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="bg-white" aria-label={`Período: ${displayText}`}>
          <PiCalendarBlankBold className="text-slate-500" aria-hidden="true" />
          <span className="tabular-nums">{displayText}</span>
          <PiCaretDownBold className={cn('text-slate-400 transition-transform', isOpen && 'rotate-180')} aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0">
        <div className="border-b border-slate-100 p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Período</p>
          <div className="flex flex-wrap gap-1.5">
            {dateRangePresets.slice(0, -1).map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => {
                  onPresetChange(preset.value);
                  setIsOpen(false);
                }}
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20',
                  selectedPreset === preset.value ? 'bg-primary text-primary-foreground' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 border-b border-slate-100 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Personalizado</p>
          <div className="grid gap-1.5">
            <Label htmlFor="periodo-inicio" className="text-xs font-normal text-slate-500">Data inicial</Label>
            <Input id="periodo-inicio" type="date" value={tempStart} onChange={(e) => setTempStart(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="periodo-fim" className="text-xs font-normal text-slate-500">Data final</Label>
            <Input id="periodo-fim" type="date" value={tempEnd} onChange={(e) => setTempEnd(e.target.value)} />
          </div>
        </div>

        <div className="flex justify-end p-3">
          <Button
            size="sm"
            onClick={() => {
              onCustomDateChange(tempStart || null, tempEnd || null);
              setIsOpen(false);
            }}
          >
            Aplicar
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
