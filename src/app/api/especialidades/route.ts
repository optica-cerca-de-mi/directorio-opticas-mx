import { NextResponse } from "next/server";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ESPECIALIDADES_SEO } from "@/lib/especialidades-seo";

// ISR: revalidar cada 1 hora (3600 segundos)
export const revalidate = 3600;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") || "";

  try {
    // Obtener todas las ópticas para extraer especialidades personalizadas únicas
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

    // Combinar las 6 globales con las personalizadas
    const todasEspecialidades = [
      ...ESPECIALIDADES_SEO.map((e) => e.nombre),
      ...Array.from(personalizadasSet),
    ];

    // Filtrar por query (búsqueda case-insensitive)
    const filtradas = query.trim()
      ? todasEspecialidades.filter((esp) =>
          esp.toLowerCase().includes(query.toLowerCase())
        )
      : todasEspecialidades.slice(0, 10);

    // Normalizar a slugs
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

    return NextResponse.json(resultados);
  } catch (error) {
    console.error("Error al obtener especialidades:", error);
    return NextResponse.json([], { status: 500 });
  }
}