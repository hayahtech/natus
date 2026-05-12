import { type ReactNode } from "react";
import { Pencil, Trash2, MoreHorizontal } from "lucide-react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

// ── Column definition ─────────────────────────────────────────────────────────

export interface Column<T> {
  key: keyof T | string;
  header: string;
  width?: string;
  align?: "left" | "center" | "right";
  render?: (row: T) => ReactNode;
}

export interface RowAction<T> {
  label: string;
  icon?: ReactNode;
  variant?: "default" | "destructive";
  onClick: (row: T) => void;
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface DataTableProps<T extends { id: string }> {
  data: T[];
  columns: Column<T>[];
  actions?: RowAction<T>[];
  loading?: boolean;
  emptyMessage?: string;
  emptyIcon?: ReactNode;
  rowClassName?: (row: T) => string;
  onRowClick?: (row: T) => void;
  caption?: string;
}

// ── Skeleton row ─────────────────────────────────────────────────────────────

function SkeletonRows({ cols }: { cols: number }) {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <TableRow key={i}>
          {Array.from({ length: cols }).map((__, j) => (
            <TableCell key={j}>
              <Skeleton className="h-4 w-full rounded" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export function DataTable<T extends { id: string }>({
  data,
  columns,
  actions,
  loading = false,
  emptyMessage = "Nenhum item encontrado.",
  emptyIcon,
  rowClassName,
  onRowClick,
  caption,
}: DataTableProps<T>) {
  const totalCols = columns.length + (actions?.length ? 1 : 0);

  function getCellValue(row: T, col: Column<T>): ReactNode {
    if (col.render) return col.render(row);
    const raw = row[col.key as keyof T];
    if (raw === null || raw === undefined) return <span className="text-muted-foreground">—</span>;
    return String(raw);
  }

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table>
        {caption && <caption className="mt-2 text-sm text-muted-foreground">{caption}</caption>}
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            {columns.map((col) => (
              <TableHead
                key={String(col.key)}
                style={{ width: col.width }}
                className={
                  col.align === "right" ? "text-right" :
                  col.align === "center" ? "text-center" : ""
                }
              >
                {col.header}
              </TableHead>
            ))}
            {actions?.length ? (
              <TableHead className="w-12 text-right">Ações</TableHead>
            ) : null}
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading ? (
            <SkeletonRows cols={totalCols} />
          ) : data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={totalCols} className="text-center py-12 text-muted-foreground">
                <div className="flex flex-col items-center gap-2">
                  {emptyIcon ?? <Badge variant="outline" className="text-xs">Vazio</Badge>}
                  <span className="text-sm">{emptyMessage}</span>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            data.map((row) => (
              <TableRow
                key={row.id}
                className={[
                  onRowClick ? "cursor-pointer" : "",
                  rowClassName?.(row) ?? "",
                ].join(" ")}
                onClick={() => onRowClick?.(row)}
              >
                {columns.map((col) => (
                  <TableCell
                    key={String(col.key)}
                    className={
                      col.align === "right" ? "text-right" :
                      col.align === "center" ? "text-center" : ""
                    }
                  >
                    {getCellValue(row, col)}
                  </TableCell>
                ))}

                {actions?.length ? (
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {actions.map((action, idx) => (
                          <DropdownMenuItem
                            key={idx}
                            onClick={() => action.onClick(row)}
                            className={action.variant === "destructive" ? "text-destructive focus:text-destructive" : ""}
                          >
                            {action.icon ?? (action.variant === "destructive"
                              ? <Trash2 className="h-4 w-4 mr-2" />
                              : <Pencil className="h-4 w-4 mr-2" />)}
                            {action.label}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                ) : null}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

export default DataTable;
