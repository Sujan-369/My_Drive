import { Check } from 'lucide-react';

interface SelectBoxProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  className?: string;
}

export function SelectBox({ checked, onChange, label, className = '' }: SelectBoxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={`flex size-5 shrink-0 items-center justify-center rounded border transition-colors ${
        checked ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background/60 text-transparent hover:border-primary/60'
      } ${className}`}
    >
      <Check className="size-3.5" />
    </button>
  );
}