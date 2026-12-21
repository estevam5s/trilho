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
