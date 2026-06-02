import { useQuery } from '@tanstack/react-query';
import { MdVerifiedUser, MdWarning } from 'react-icons/md';
import { Skeleton } from '../../../components/Skeleton';
import { dashboardService, type QueryParams } from '../../../services/dashboard';

interface SLAComplianceIndicatorProps {
  isLoading?: boolean;
  queryParams?: QueryParams;
}

export function SLAComplianceIndicator({ isLoading = false, queryParams = {} }: SLAComplianceIndicatorProps) {
  const { data, isLoading: queryIsLoading, error } = useQuery({
    queryKey: ['sla-compliance', queryParams],
    queryFn: () => dashboardService.getSLACompliance(queryParams).then(res => res.data),
    refetchInterval: 30000,
  });

  const loading = isLoading || queryIsLoading;

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <Skeleton variant="circular" className="w-12 h-12" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <div className="flex items-end gap-3 mb-2">
          <Skeleton className="h-12 w-24" />
        </div>
        <div className="mb-4">
          <Skeleton className="h-3 w-full rounded-full" />
        </div>
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-slate-100">
        <div className="text-red-500 text-center py-6">Erro ao carregar dados</div>
      </div>
    );
  }

  if (!data) return null;

  const formatDateStr = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-').map(Number);
    return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
  };

  const periodLabel = data.periodStart 
    ? `${formatDateStr(data.periodStart)} - ${formatDateStr(data.periodEnd || '')}`
    : `Últimos ${data.periodDays} dias`;

  const getComplianceInfo = (percentage: number) => {
    if (percentage >= 90) return { 
      label: 'Excelente', 
      color: 'bg-emerald-500', 
      bgColor: 'bg-emerald-500',
      textColor: 'text-emerald-600',
      barColor: 'bg-emerald-500'
    };
    if (percentage >= 70) return { 
      label: 'Bom', 
      color: 'bg-blue-500', 
      bgColor: 'bg-blue-500',
      textColor: 'text-blue-600',
      barColor: 'bg-blue-500'
    };
    if (percentage >= 50) return { 
      label: 'Atenção', 
      color: 'bg-amber-500', 
      bgColor: 'bg-amber-500',
      textColor: 'text-amber-600',
      barColor: 'bg-amber-500'
    };
    return { 
      label: 'Crítico', 
      color: 'bg-rose-500', 
      bgColor: 'bg-rose-500',
      textColor: 'text-rose-600',
      barColor: 'bg-rose-500'
    };
  };

  const info = getComplianceInfo(data.slaCompliance);

  return (
    <div className="group relative bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-lg hover:border-slate-200 transition-all duration-300">
      
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-xl ${info.color} shadow-lg shadow-slate-200`}>
            {data.slaCompliance >= 50 ? (
              <MdVerifiedUser className="w-5 h-5 text-white" />
            ) : (
              <MdWarning className="w-5 h-5 text-white" />
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Cumprimento de SLA</h3>
            <p className="text-xs text-slate-500">{periodLabel}</p>
          </div>
        </div>
      </div>

      <div className="flex items-end gap-3 mb-2">
        <span className={`text-5xl font-bold tracking-tight ${info.textColor}`}>{data.slaCompliance}%</span>
      </div>

      <div className="mb-4">
        <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
          <div 
            className={`h-full ${info.barColor} rounded-full transition-all duration-1000 ease-out`}
            style={{ width: `${data.slaCompliance}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-slate-100">
        <div className="text-xs text-slate-500">
          {data.withinSla} de {data.totalAnalyzed} dentro do prazo
        </div>
        <div className={`text-xs font-medium ${info.textColor} flex items-center gap-1`}>
          <span className={`w-1.5 h-1.5 ${info.bgColor} rounded-full`} />
          {info.label}
        </div>
      </div>
    </div>
  );
}