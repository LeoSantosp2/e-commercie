import Image from 'next/image';

/** Desenhos em `public/garments`. */
interface WallSideProps {
  top: [string, string];
  middle: [string, string];
  /** Peças dobradas sobre a prateleira. */
  folded: string;
}

function Garment({ name, className }: { name: string; className: string }) {
  return (
    <Image
      src={`/garments/${name}.svg`}
      alt=""
      width={200}
      height={180}
      unoptimized
      className={className}
    />
  );
}

function GarmentPair({ names }: { names: [string, string] }) {
  return (
    <div className="grid grid-cols-2">
      {names.map((name) => (
        <Garment key={name} name={name} className="w-full" />
      ))}
    </div>
  );
}

/** Coluna decorativa ao lado da etiqueta, que some em telas estreitas. */
export function WallSide({ top, middle, folded }: WallSideProps) {
  return (
    <div className="hidden min-w-0 flex-1 flex-col justify-between min-[1081px]:flex">
      <GarmentPair names={top} />
      <div>
        <div className="h-2.5 bg-(--rail)" />
        <GarmentPair names={middle} />
      </div>
      <div className="pb-14">
        <Garment
          name={folded}
          className="mx-auto -mt-10 w-[220px] max-w-[80%]"
        />
        <div className="h-3.5 bg-(--rail)" />
      </div>
    </div>
  );
}
