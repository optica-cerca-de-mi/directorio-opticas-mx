import { Metadata } from "next";
import Link from "next/link";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ESPECIALIDADES_SEO } from "@/lib/especialidades-seo";
import { Award, Search, Star, Crown } from "lucide-react";
import FooterPublico from "@/components/FooterPublico";

export const metadata: Metadata = {
  title: "Todas las Especialidades | La Óptica Cerca de mí",
  description: "Explora todas las especialidades en salud visual. Encuentra ópticas especializadas en optometría, lentes de contacto, progresivos y más.",
};

function normalizarSlug(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export default async function EspecialidadesHubPage() {
  // Obtener especialidades personalizadas populares
  const snapshot = await getDocs(collection(db, "opticas"));
  const customCount: Record<string, number> = {};

  snapshot.forEach((doc) => {
    const data = doc.data();
    if (data.estado !== "inactiva" && data.estado !== "eliminada") {
      (data.especialidadesPersonalizadas || []).forEach((esp: string) => {
        if (esp && esp.trim()) {
          const name = esp.trim();
          customCount[name] = (customCount[name] || 0) + 1;
        }
      });
    }
  });

  // Filtrar las que tengan al menos 2 ópticas y no sean globales
  const globalNames = new Set(ESPECIALIDADES_SEO.map((e) => e.nombre));
  const popularCustom = Object.entries(customCount)
    .filter(([name, count]) => count >= 2 && !globalNames.has(name))
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({
      nombre: name,
      slug: normalizarSlug(name),
      count,
    }));

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="bg-gradient-to-br from-navy-900 via-navy-800 to-navy-900 text-white py-16 md:py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-navy-800 text-gold-400 px-4 py-2 rounded-full text-sm font-semibold mb-6">
            <Award className="w-4 h-4" />
            <span>Directorio de Especialistas</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-bold mb-6 font-display leading-tight">
            Todas las Especialidades en Salud Visual
          </h1>
          <p className="text-lg text-navy-100 max-w-2xl mx-auto">
            Explora nuestro directorio de ópticas especializadas. Desde optometría general hasta nichos específicos como ortokeratología o baja visión.
          </p>
        </div>
      </section>

      {/* Especialidades Globales */}
      <section className="py-12 md:py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl font-bold text-navy-900 font-display mb-8">Especialidades Principales</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {ESPECIALIDADES_SEO.map((esp) => (
              <Link
                key={esp.slug}
                href={`/especialidad/${esp.slug}`}
                className="group bg-white p-6 rounded-2xl border border-gray-200 hover:border-navy-900 hover:shadow-lg transition-all"
              >
                <h3 className="text-xl font-bold text-navy-900 mb-2 group-hover:text-navy-700">
                  {esp.nombre}
                </h3>
                <p className="text-sm text-gray-600 line-clamp-2">{esp.metaDescription}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Especialidades Populares (Personalizadas) */}
      {popularCustom.length > 0 && (
        <section className="py-12 md:py-16 px-4 bg-white border-t border-gray-200">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-2xl font-bold text-navy-900 font-display mb-8">
              Especialidades Populares
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {popularCustom.map((esp) => (
                <Link
                  key={esp.slug}
                  href={`/especialidad/${esp.slug}`}
                  className="group bg-gray-50 p-6 rounded-2xl border border-gray-200 hover:border-gold-400 hover:shadow-lg transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xl font-bold text-navy-900 group-hover:text-gold-700">
                      {esp.nombre}
                    </h3>
                    <span className="text-xs font-semibold bg-gold-100 text-gold-700 px-2 py-1 rounded-full">
                      {esp.count} ópticas
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">Encuentra especialistas en esta área.</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <FooterPublico />
    </main>
  );
}