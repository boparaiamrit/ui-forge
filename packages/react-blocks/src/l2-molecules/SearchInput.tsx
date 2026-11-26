import { Icon } from '../l1-atoms/Icon';
import { Input } from '../l1-atoms/Input';
import { Button } from '../l1-atoms/Button';

export interface SearchInputProps {
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}

export function SearchInput({ value, placeholder = 'Search...', onChange }: SearchInputProps) {
  return (
    <div className="relative flex w-full max-w-sm items-center">
      <Icon name="search" size={16} className="pointer-events-none absolute start-2.5 text-muted-foreground" />
      <Input
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={onChange}
        className="ps-8 pe-8"
      />
      {value ? (
        <div className="absolute end-1">
          <Button
            size="sm"
            hierarchy="tertiary"
            ariaLabel="Clear search"
            onClick={() => onChange('')}
            className="h-7 w-7 px-0"
          >
            <Icon name="x" size={14} />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
