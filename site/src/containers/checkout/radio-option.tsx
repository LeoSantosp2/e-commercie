interface RadioOptionProps {
  id?: string;
  /** O mesmo em todas as opções do grupo. */
  name: string;
  title: string;
  /** À direita, como o preço. */
  aside?: string;
  isSelected: boolean;
  onSelect: () => void;
  children?: React.ReactNode;
}

/** As opções de um grupo são separadas por uma linha tracejada. */
export const RADIO_GROUP_CLASSES =
  'flex flex-col divide-y-2 divide-dashed divide-(--rail)';

export function RadioOption({
  id,
  name,
  title,
  aside,
  isSelected,
  onSelect,
  children,
}: RadioOptionProps) {
  return (
    <label className="flex cursor-pointer items-start gap-3.5 py-3.5">
      <input
        type="radio"
        id={id}
        name={name}
        checked={isSelected}
        onChange={onSelect}
        className="accent-accent mt-px size-[22px] flex-none cursor-pointer"
      />
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span className="text-input block leading-[1.4] font-semibold">
          {title}
        </span>
        {children}
      </span>
      {aside && (
        <span className="font-semibold whitespace-nowrap">{aside}</span>
      )}
    </label>
  );
}
