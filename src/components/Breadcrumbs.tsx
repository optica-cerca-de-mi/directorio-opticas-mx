import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export default function Breadcrumbs({ items, className = "" }: BreadcrumbsProps) {
  return (
    <nav
      aria-label="Ruta de navegación"
      className={`flex flex-wrap items-center gap-1.5 text-sm leading-none ${className}`}
    >
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-gray-500 hover:text-navy-700 transition-colors"
      >
        <Home className="w-4 h-4 shrink-0" />
        <span>Inicio</span>
      </Link>

      {items.map((item, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-gray-400" />
          {item.href ? (
            <Link
              href={item.href}
              className="text-gray-500 hover:text-navy-700 transition-colors"
            >
              {item.label}
            </Link>
          ) : (
            <span className="text-navy-900 font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}