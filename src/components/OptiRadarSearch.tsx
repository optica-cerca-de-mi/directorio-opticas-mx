"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

interface Sugerencia {
  nombre: string;
  slug: string;
}

export default function OptiRadarSearch() {
  const [query, setQuery] = useState("");
  const [sugerencias, setSugerencias] = useState<Sugerencia[]>([]);
  const [mostrando, setMostrando] = useState(false);
  const [seleccionado, setSeleccionado] = useState(-1);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const contenedorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const buscar = async () => {
      if (query.trim().length < 2) {
        setSugerencias([]);
        setMostrando(false);
        return;
      }

      try {
        const res = await fetch(`/api/especialidades?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setSugerencias(data);
        setMostrando(data.length > 0);
        setSeleccionado(-1);
      } catch (error) {
        console.error("Error en búsqueda OptiRadar:", error);
      }
    };

    const timeout = setTimeout(buscar, 300);
    return () => clearTimeout(timeout);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        setMostrando(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSeleccion = (slug: string) => {
    setQuery("");
    setMostrando(false);
    router.push(`/especialidad/${slug}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSeleccionado((prev) => Math.min(prev + 1, sugerencias.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSeleccionado((prev) => Math.max(prev - 1, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (seleccionado >= 0 && sugerencias[seleccionado]) {
        handleSeleccion(sugerencias[seleccionado].slug);
      } else if (query.trim()) {
        // Si no hay sugerencias seleccionadas, buscar directamente
        const slug = query
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9\s-]/g, "")
          .replace(/\s+/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "");
        handleSeleccion(slug);
      }
    } else if (e.key === "Escape") {
      setMostrando(false);
    }
  };

  return (
    <div ref={contenedorRef} className="relative">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => sugerencias.length > 0 && setMostrando(true)}
          placeholder="¿Buscas otra especialidad? Escribe aquí..."
          className="w-full pl-12 pr-12 py-4 bg-white border-2 border-gray-200 rounded-xl text-lg focus:outline-none focus:border-navy-500 focus:ring-2 focus:ring-navy-100 transition-all"
        />
        {query && (
          <button
            onClick={() => {
              setQuery("");
              setSugerencias([]);
              setMostrando(false);
              inputRef.current?.focus();
            }}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {mostrando && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl z-50 max-h-80 overflow-y-auto">
          {sugerencias.map((sug, i) => (
            <button
              key={sug.slug}
              onClick={() => handleSeleccion(sug.slug)}
              className={`w-full text-left px-6 py-3 hover:bg-navy-50 transition-colors ${
                i === seleccionado ? "bg-navy-50" : ""
              } ${i > 0 ? "border-t border-gray-100" : ""}`}
            >
              <span className="font-medium text-navy-900">{sug.nombre}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}