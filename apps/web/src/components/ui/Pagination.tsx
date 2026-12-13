import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationMeta } from "@nocturne/shared";
import { Button } from "./Button";

interface PaginationProps {
  meta?: PaginationMeta;
  onPageChange: (page: number) => void;
}

export function Pagination({ meta, onPageChange }: PaginationProps) {
  if (!meta || meta.totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.09] pt-6"
    >
      <p className="text-xs text-[#A1A7B4] tabular-nums">
        Page <span className="font-semibold text-[#F5F3EE]">{meta.page}</span> of{" "}
        <span className="font-semibold text-[#F5F3EE]">{meta.totalPages}</span> ({meta.totalItems}{" "}
        total)
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={!meta.hasPrevPage}
          onClick={() => onPageChange(meta.page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={!meta.hasNextPage}
          onClick={() => onPageChange(meta.page + 1)}
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  );
}
