import Image from 'next/image';
import Link from 'next/link';

export function Logo() {
  return (
    <Link href="/" className="inline-flex min-h-11 items-center">
      <Image
        src="/logo.png"
        alt="PayCommercie, página inicial"
        width={430}
        height={70}
        preload
        unoptimized
        className="border-foreground w-[clamp(114px,100vw-238px,137px)] border-2 min-[481px]:w-[clamp(174px,13.2vw+42px,207px)]"
      />
    </Link>
  );
}
