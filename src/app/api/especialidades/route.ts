import { NextResponse } from "next/server";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ESPECIALIDADES_SEO } from "@/lib/especialidades-seo";

// Forzar caché en lugar de comportamiento dinámico
export const dynamic = "force-static";
export const revalidate = 3600;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") || "";

  try {
    const snapshot = await getDocs(collection(db, "opticas"));
    const personalizadasSet = new Set<string>();

    snapshot.forEach((doc) => {
      const data = doc.data();
      if (data.estado !== "inactiva" && data.estado !== "eliminada") {
        (data.especialidadesPersonalizadas || []).forEach((esp: string) => {
          if (esp && esp.trim()) {
            personalizadasSet.add(esp.trim());
          }
        });
      }
    });

    const todasEspecialidades = [
      ...ESPECIALIDADES_SEO.map((e) => e.nombre),
      ...Array.from(personalizadasSet),
    ];

    const filtradas = query.trim()
      ? todasEspecialidades.filter((esp) =>
          esp.toLowerCase().includes(query.toLowerCase())
        )
      : todasEspecialidades.slice(0, 10);

    const resultados = filtradas.slice(0, 10).map((nombre) => ({
      nombre,
      slug: nombre
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, ""),
    }));

    const response = NextResponse.json(resultados);
    response.headers.set(
      "Cache-Control",
      "s-maxage=3600, stale-while-revalidate=86400"
    );
    return response;
  } catch (error) {
    console.error("Error al obtener especialidades:", error);
    const response = NextResponse.json([], { status: 500 });
    response.headers.set(
      "Cache-Control",
      "s-maxage=60, stale-while-revalidate=300"
    );
    return response;
  }
}