import { Metadata } from "next";
import Link from "next/link";
import {
  Star,
  MapPin,
  ShieldCheck,
  Crown,
  ChevronRight,
  Award,
  Search,
  ArrowRight,
} from "lucide-react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getEspecialidadSEO, ESPECIALIDADES_SEO } from "@/lib/especialidades-seo";
import { estaAbiertaEn } from "@/lib/ranking-engine";
import FooterPublico from "@/components/FooterPublico";
import Breadcrumbs from "@/components/Breadcrumbs";

interface OpticaTop {
  id: string;
  nombre: string;
  ciudad?: string;
  estado?: string;
  plan?: string;
  calificacionGoogle?: number;
  numResenas?: number;
  especialidades?: string[];
  especialidadesPersonalizadas?: string[];
  fotos?: Array<{ url: string }>;
  slug?: string;
  descripcion?: string;
  horarios?: Array<{
    dia: string;
    apertura: string;
    cierre: string;
    cerrado: boolean;
  }>;
  verificada?: boolean;
  urlGoogleMaps?: string;
}

// Generar rutas estáticas para las 6 especialidades globales
export async function generateStaticParams() {
  return ESPECIALIDADES_SEO.map((e) => ({ slug: e.slug }));
}

// Metadata dinámica
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const seo = getEspecialidadSEO(slug);
  const nombreLegible = seo?.nombre || slug.replace(/-/g, " ");
  return {
    title: seo?.h1 || `Ópticas especializadas en ${nombreLegible} | La Óptica Cerca de mí`,
    description:
      seo?.metaDescription ||
      `Encuentra ópticas especializadas en ${nombreLegible} en México.`,
  };
}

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

export default async function EspecialidadPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const SITE_URL = process.env.SITE_URL || "https://directorio-opticas-mx.vercel.app";
  const seo = getEspecialidadSEO(slug);

  // Cargar todas las ópticas
  const snapshot = await getDocs(collection(db, "opticas"));
  const todasOpticas: OpticaTop[] = [];

  snapshot.forEach((doc) => {
    const data = doc.data();
    if (data.estado !== "inactiva" && data.estado !== "eliminada") {
      todasOpticas.push({
        id: doc.id,
        nombre: data.nombre || data.nombreComercial || "Sin nombre",
        ciudad: data.ciudad,
        estado: data.estado,
        plan: data.plan || "free",
        calificacionGoogle: data.calificacionGoogle,
        numResenas: data.numResenas,
        especialidades: data.especialidades || [],
        especialidadesPersonalizadas: data.especialidadesPersonalizadas || [],
        fotos: data.fotos || [],
        slug: data.slug || doc.id,
        descripcion: data.descripcion,
        horarios: data.horarios || [],
        verificada: data.verificado || data.plan !== "free",
        urlGoogleMaps: data.urlGoogleMaps,
      } as OpticaTop);
    }
  });

  // Filtrar ópticas que tengan esta especialidad (en globales o personalizadas)
  const slugNormalizado = slug.toLowerCase();
  const opticasFiltradas = todasOpticas.filter((optica) => {
    const tieneGlobal = (optica.especialidades || []).some(
      (esp) => normalizarSlug(esp) === slugNormalizado
    );
    const tienePersonalizada = (optica.especialidadesPersonalizadas || []).some(
      (esp) => normalizarSlug(esp) === slugNormalizado
    );
    return tieneGlobal || tienePersonalizada;
  });

  // Ordenar por OptiRank (simplificado: plan > calificación > verificada)
  const opticasOrdenadas = opticasFiltradas.sort((a, b) => {
    const planScore = (p: string) =>
      p === "premium_plus" ? 3 : p === "premium" ? 2 : 1;
    if (planScore(b.plan || "free") !== planScore(a.plan || "free")) {
      return planScore(b.plan || "free") - planScore(a.plan || "free");
    }
    if ((b.calificacionGoogle || 0) !== (a.calificacionGoogle || 0)) {
      return (b.calificacionGoogle || 0) - (a.calificacionGoogle || 0);
    }
    return (b.verificada ? 1 : 0) - (a.verificada ? 1 : 0);
  });

  // Top 6
  const top6 = opticasOrdenadas.slice(0, 6);

  const nombreEspecialidad = seo?.nombre || slug.replace(/-/g, " ");

  // Schema.org MedicalSpecialty para SEO (URLs dinámicas vía SITE_URL)
  const schemaOrg = {
    "@context": "https://schema.org",
    "@type": "MedicalSpecialty",
    "name": nombreEspecialidad,
    "description": seo?.metaDescription || `Especialistas en ${nombreEspecialidad} en México`,
    "url": `${SITE_URL}/especialidad/${slug}`,
    "provider": top6.map((optica) => ({
      "@type": "MedicalOrganization",
      "name": optica.nombre,
      "url": `${SITE_URL}/opticas/${optica.slug || optica.id}`,
      "address": {
        "@type": "PostalAddress",
        "addressLocality": optica.ciudad,
        "addressRegion": optica.estado,
        "addressCountry": "MX",
      },
      "aggregateRating": optica.calificacionGoogle
        ? {
            "@type": "AggregateRating",
            "ratingValue": optica.calificacionGoogle,
            "reviewCount": optica.numResenas || 0,
          }
        : undefined,
    })),
  };

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Schema.org JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaOrg) }}
      />

      {/* Breadcrumbs */}
      <section className="bg-white border-b border-gray-200 py-4 px-4">
        <div className="max-w-7xl mx-auto">
          <Breadcrumbs
            items={[
              { label: "Especialidades", href: "/especialidades" },
              { label: nombreEspecialidad },
            ]}
          />
        </div>
      </section>

      {/* Hero */}
      <section className="bg-gradient-to-br from-navy-900 via-navy-800 to-navy-900 text-white py-16 md:py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-navy-800 text-gold-400 px-4 py-2 rounded-full text-sm font-semibold mb-6">
            <Award className="w-4 h-4" />
            <span>OptiRadar · Especialistas verificados</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-bold mb-6 font-display leading-tight">
            {seo?.h1 || `Ópticas especializadas en ${nombreEspecialidad} en México`}
          </h1>
          {seo?.intro && (
            <p className="text-lg text-navy-100 max-w-3xl mx-auto leading-relaxed">
              {seo.intro}
            </p>
          )}
        </div>
      </section>

      {/* Resultados */}
      <section className="py-12 md:py-16 px-4">
        <div className="max-w-7xl mx-auto">
          {top6.length > 0 ? (
            <>
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-navy-900 font-display mb-2">
                  Top 6 ópticas especializadas en {nombreEspecialidad}
                </h2>
                <p className="text-gray-600">
                  Ordenadas por OptiRank: calificación, ubicación y completitud de ficha.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {top6.map((optica, index) => {
                  const imagenPrincipal = optica.fotos?.[0]?.url;
                  const { abierta } = estaAbiertaEn(optica.horarios || []);

                  return (
                    <div
                      key={optica.id}
                      className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-300 border border-gray-200 flex flex-col"
                    >
                      <Link
                        href={`/opticas/${optica.slug || optica.id}`}
                        className="block relative aspect-[4/3] bg-gray-200 overflow-hidden"
                      >
                        {imagenPrincipal ? (
                          <img
                            src={imagenPrincipal}
                            alt={optica.nombre}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-navy-100 to-navy-200">
                            <MapPin className="w-16 h-16 text-navy-400" />
                          </div>
                        )}

                        {/* Badge de posición */}
                        <div className="absolute top-4 left-4 bg-gold-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg">
                          #{index + 1} en OptiRank
                        </div>

                        {/* Badge de plan */}
                        {(optica.plan === "premium_plus" ||
                          optica.plan === "premium") && (
                          <div className="absolute top-4 right-4">
                            <span
                              className={`px-2 py-1 text-white text-[10px] font-bold rounded-full flex items-center gap-1 shadow-sm ${
                                optica.plan === "premium_plus"
                                  ? "bg-amber-500"
                                  : "bg-navy-900"
                              }`}
                            >
                              {optica.plan === "premium_plus" ? (
                                <Crown className="w-2.5 h-2.5" />
                              ) : (
                                <Star className="w-2.5 h-2.5" />
                              )}
                              {optica.plan === "premium_plus"
                                ? "PREMIUM+"
                                : "PREMIUM"}
                            </span>
                          </div>
                        )}
                      </Link>

                      <div className="p-6 flex-1 flex flex-col">
                        <Link href={`/opticas/${optica.slug || optica.id}`}>
                          <h3 className="font-bold text-navy-900 text-xl mb-2 font-display group-hover:text-navy-700 transition-colors">
                            {optica.nombre}
                          </h3>
                        </Link>
                        <p className="text-sm text-gray-600 mb-3 flex items-center gap-1">
                          <MapPin className="w-3 h-3 flex-shrink-0" />{" "}
                          {optica.ciudad}
                          {optica.estado ? `, ${optica.estado}` : ""}
                        </p>

                        {optica.calificacionGoogle && (
                          <div className="flex items-center gap-1 mb-3">
                            <div className="flex">
                              {[1, 2, 3, 4, 5].map((i) => (
                                <Star
                                  key={i}
                                  className={`w-4 h-4 ${
                                    i <= Math.floor(optica.calificacionGoogle!)
                                      ? "fill-yellow-400 text-yellow-400"
                                      : "text-gray-300"
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-sm text-gray-600 ml-1">
                              {optica.calificacionGoogle} (
                              {optica.numResenas})
                            </span>
                          </div>
                        )}

                        {optica.descripcion && (
                          <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                            {optica.descripcion}
                          </p>
                        )}

                        <div className="flex items-center justify-between pt-4 border-t border-gray-100 mt-auto">
                          <Link
                            href={`/opticas/${optica.slug || optica.id}`}
                            className="text-sm font-semibold text-navy-700 flex items-center gap-1 group-hover:gap-2 transition-all"
                          >
                            Ver ficha completa{" "}
                            <ChevronRight className="w-4 h-4" />
                          </Link>
                          <div className="flex items-center gap-1">
                            {abierta ? (
                              <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                                <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>{" "}
                                Abierta
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>{" "}
                                Cerrada
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* CTA para ver más */}
              {opticasFiltradas.length > 6 && (
                <div className="text-center mt-12">
                  <Link
                    href={`/opticas?especialidad=${slug}`}
                    className="inline-flex items-center gap-2 px-8 py-4 bg-navy-900 hover:bg-navy-800 text-white font-semibold rounded-lg transition-colors shadow-lg"
                  >
                    Ver las {opticasFiltradas.length} ópticas especializadas{" "}
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                </div>
              )}
            </>
          ) : (
            // Sin resultados
            <div className="text-center py-16">
              <Search className="w-24 h-24 text-gray-300 mx-auto mb-6" />
              <h2 className="text-3xl font-bold text-navy-900 font-display mb-4">
                Aún no hay ópticas con la especialidad "{nombreEspecialidad}"
              </h2>
              <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
                Prueba con <strong>Franklin</strong>, nuestro asistente inteligente, para encontrar ópticas cercanas que puedan atenderte.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href="/"
                  className="px-8 py-4 bg-navy-900 hover:bg-navy-800 text-white font-bold rounded-xl transition-colors shadow-lg"
                >
                  Ir al inicio y usar Franklin
                </Link>
                <Link
                  href="/registro"
                  className="px-8 py-4 bg-gold-500 hover:bg-gold-400 text-white font-bold rounded-xl transition-colors shadow-lg"
                >
                  ¿Tienes esta especialidad? Registra tu óptica
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <FooterPublico />
    </main>
  );
}