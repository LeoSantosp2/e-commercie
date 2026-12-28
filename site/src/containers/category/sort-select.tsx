'use client';

import { useRouter } from 'next/navigation';
import { startTransition, useOptimistic } from 'react';

interface SortSelectProps {
  value: string;
  options: { value: string; label: string; href: string }[];
}

export function SortSelect({ value, options }: SortSelectProps) {
  const router = useRouter();
  const [selected, setSelected] = useOptimistic(value);

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const option = options.find((item) => item.value === event.target.value);

    if (!option) return;

    startTransition(() => {
      setSelected(option.value);
      router.push(option.href, { scroll: false });
    });
  }

  return (
    <label className="inline-flex items-center gap-2.5 font-medium">
      Ordenar
      <select
        value={selected}
        onChange={handleChange}
        className="border-muted bg-field h-11 cursor-pointer rounded-full border px-3.5"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
