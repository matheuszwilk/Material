export default function Loading() {
  return (
    <div className="flex h-full w-full items-center justify-center p-8">
      <div className="flex flex-col items-center space-y-4 text-industrial-text-muted">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-primary border-t-transparent"></div>
        <p className="text-sm font-medium tracking-wide">Carregando...</p>
      </div>
    </div>
  );
}
