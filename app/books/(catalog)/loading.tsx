import { BookGridSkeleton, Skeleton } from "@/components/states";

export default function Loading() {
  return (
    <div>
      <Skeleton className="mb-3 h-9 w-72" />
      <Skeleton className="mb-8 h-5 w-40" />
      <BookGridSkeleton />
    </div>
  );
}
