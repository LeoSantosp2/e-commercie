const SIZES = {
  xs: {
    cord: 'mt-2.5 -mb-7 h-[84px]',
    tag: '[--cut:44px] flex-1 gap-3.5 px-6 pt-5 pb-[18px]',
    hole: 'size-6 shadow-[0_0_0_5px_var(--rail)]',
  },
  sm: {
    cord: '-mb-[34px] h-24',
    tag: '[--cut:48px] gap-6 px-7 pt-7 pb-8',
    hole: 'size-7 shadow-[0_0_0_6px_var(--rail)]',
  },
  md: {
    cord: '-mb-[34px] h-24',
    tag: '[--cut:64px] gap-[18px] px-[clamp(24px,2.8vw,40px)] pt-7 pb-7',
    hole: 'size-8 shadow-[0_0_0_6px_var(--rail)]',
  },
  lg: {
    cord: '-mb-[34px] h-24',
    tag: '[--cut:64px] gap-6 px-[clamp(24px,3vw,44px)] pt-7 pb-9',
    hole: 'size-8 shadow-[0_0_0_6px_var(--rail)]',
  },
  xl: {
    cord: '-mb-[34px] h-24',
    tag: '[--cut:64px] gap-6 px-[clamp(24px,3.3vw,48px)] pt-7 pb-9',
    hole: 'size-8 shadow-[0_0_0_6px_var(--rail)]',
  },
};

interface HangingTagProps {
  size: keyof typeof SIZES;
  children: React.ReactNode;
}

/** Etiqueta de papel pendurada na arara por um barbante. */
export function HangingTag({ size, children }: HangingTagProps) {
  const { cord, tag, hole } = SIZES[size];

  return (
    <>
      <svg
        viewBox="0 0 200 96"
        fill="none"
        strokeWidth="2.5"
        aria-hidden="true"
        className={`stroke-foreground relative z-1 w-full ${cord}`}
      >
        <path d="M100 80C78 50 84 10 100 0c16 10 22 50 0 80z" />
      </svg>
      <div
        className={`bg-field flex flex-col [clip-path:polygon(var(--cut)_0,calc(100%-var(--cut))_0,100%_var(--cut),100%_100%,0_100%,0_var(--cut))] ${tag}`}
      >
        <div className={`mx-auto flex-none rounded-full bg-(--wall) ${hole}`} />
        {children}
      </div>
    </>
  );
}
