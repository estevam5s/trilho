export function PageHead({ eyebrow, title, rest }: { eyebrow: string; title: string; rest: string }) {
  return (
    <section className="guides border-b border-line bg-[linear-gradient(180deg,#f6f9fc,#fff)]">
      <div className="relative z-10 mx-auto max-w-[1298px] px-5 pb-16 pt-16 sm:pt-24 lg:px-6">
        <p className="text-[14px] font-medium text-indigo">{eyebrow}</p>
        <h1 className="mt-4 max-w-[880px] text-[34px] font-[400] leading-[1.1] tracking-[-0.03em] sm:text-[46px]">
          <span className="text-ink">{title}</span> <span className="text-slate">{rest}</span>
        </h1>
      </div>
    </section>
  );
}

export function Block({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mx-auto grid max-w-[1298px] scroll-mt-20 gap-5 border-b border-line px-5 py-12 lg:grid-cols-[340px_minmax(0,1fr)] lg:px-6 [&>*]:min-w-0">
      <h2 className="text-[22px] leading-[1.25] tracking-[-0.02em] text-ink">{title}</h2>
      <div className="max-w-[760px] space-y-4 text-[16px] leading-7 text-slate [&_a]:text-indigo [&_code]:rounded [&_code]:bg-soft [&_code]:px-1.5 [&_code]:font-mono [&_code]:text-[13.5px] [&_code]:text-ink">{children}</div>
    </section>
  );
}
