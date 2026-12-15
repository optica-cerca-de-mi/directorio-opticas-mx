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
    <nav aria-label="Ruta de navegación" className={`flex items-center gap-1 text-sm ${className}`}>
      <Link
        href="/"
        className="flex items-center gap-1 text-gray-500 hover:text-navy-700 transition-colors"
      >
        <Home className="w-4 h-4" />
        <span>Inicio</span>
      </Link>
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1">
          <ChevronRight className="w-3 h-3 text-gray-400" />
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