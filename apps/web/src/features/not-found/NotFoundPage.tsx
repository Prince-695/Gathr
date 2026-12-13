import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui";

export function NotFoundPage() {
  return (
    <div className="flex min-h-[calc(100vh-144px)] flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#C6F36A]">404</p>
      <h1 className="mt-3 font-display text-4xl font-bold text-[#F5F3EE]">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-[#A1A7B4]">
        The route you requested does not exist or has moved. Return to NOCTURNE event discovery.
      </p>
      <Button className="mt-6" asChild>
        <Link to="/">
          <ArrowLeft className="h-4 w-4" />
          Back to Discover
        </Link>
      </Button>
    </div>
  );
}
