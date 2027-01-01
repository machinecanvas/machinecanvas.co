export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="text-5xl sm:text-6xl">{title}</h1>
      {children && <p className="mt-2 max-w-[60ch] text-chalk-dim">{children}</p>}
    </header>
  );
}
