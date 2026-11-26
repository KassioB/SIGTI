import { SkeletonKpiCard, SkeletonChart } from '../../../components/Skeleton';

export function SectionSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <SkeletonKpiCard key={i} />
        ))}
      </div>
      <SkeletonChart />
    </div>
  );
}
