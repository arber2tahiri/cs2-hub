export default function Loading() {
  return (
    <div className="container-page py-10">
      <div className="mb-8 space-y-3">
        <div className="skeleton h-3 w-24" />
        <div className="skeleton h-9 w-64" />
        <div className="skeleton h-4 w-full max-w-2xl" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 9 }).map((_, index) => (
          <div key={index} className="card p-4">
            <div className="skeleton mb-3 h-5 w-2/3" />
            <div className="skeleton mb-2 h-3 w-1/2" />
            <div className="skeleton h-3 w-1/3" />
            <div className="mt-4 flex gap-2">
              <div className="skeleton h-6 w-16" />
              <div className="skeleton h-6 w-16" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
