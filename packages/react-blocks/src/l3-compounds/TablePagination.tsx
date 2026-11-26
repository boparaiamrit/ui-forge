import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';

export interface TablePaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

export function TablePagination({ page, pageSize, total, onPageChange }: TablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground">
      <span>
        Showing <strong className="text-foreground">{from}</strong>–
        <strong className="text-foreground">{to}</strong> of{' '}
        <strong className="text-foreground">{total}</strong>
      </span>
      <div className="flex items-center gap-2">
        <Button size="sm" hierarchy="secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <Icon name="chevron-left" size={14} className="rtl:rotate-180" />
          Prev
        </Button>
        <span className="px-1.5 tabular-nums text-foreground">
          Page {page} / {totalPages}
        </span>
        <Button size="sm" hierarchy="secondary" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Next
          <Icon name="chevron-right" size={14} className="rtl:rotate-180" />
        </Button>
      </div>
    </div>
  );
}
