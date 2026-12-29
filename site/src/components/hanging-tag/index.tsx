const SIZES = {
  sm: { tag: '[--cut:48px] gap-6 px-7 pb-8', hole: 'size-7' },
  md: {
    tag: '[--cut:64px] gap-[18px] px-[clamp(24px,2.8vw,40px)] pb-7',
    hole: 'size-8',
  },
  lg: {
    tag: '[--cut:64px] gap-6 px-[clamp(24px,3vw,44px)] pb-9',
    hole: 'size-8',
  },
  xl: {
    tag: '[--cut:64px] gap-6 px-[clamp(24px,3.3vw,48px)] pb-9',
    hole: 'size-8',
  },
};

interface HangingTagProps {
  size: keyof typeof SIZES;
  children: React.ReactNode;
}

/** Etiqueta de papel pendurada na arara por um barbante. */
export function HangingTag({ size, children }: HangingTagProps) {
  const { tag, hole } = SIZES[size];

  return (
    <>
      <svg
        viewBox="0 0 200 96"
        fill="none"
        strokeWidth="2.5"
        aria-hidden="true"
        className="stroke-foreground relative z-1 -mb-[34px] h-24 w-full"
      >
        <path d="M100 80C78 50 84 10 100 0c16 10 22 50 0 80z" />
      </svg>
      <div
        className={`bg-field flex flex-col pt-7 [clip-path:polygon(var(--cut)_0,calc(100%-var(--cut))_0,100%_var(--cut),100%_100%,0_100%,0_var(--cut))] ${tag}`}
      >
        <div
          className={`mx-auto rounded-full bg-(--wall) shadow-[0_0_0_6px_var(--rail)] ${hole}`}
        />
        {children}
      </div>
    </>
  );
}
