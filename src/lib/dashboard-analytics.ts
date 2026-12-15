/**
 * CAPA DE DATOS ANALÍTICOS DEL DASHBOARD
 *
 * FASE 1: los KPIs de COMPLETITUD se calculan leyendo el documento real
 * de la óptica. La POSICIÓN en Franklin se calcula reutilizando
 * ranking-engine.ts (fuente única de score), en un ranking local por
 * ciudad con contexto neutro.
 *
 * FASE 2 (pendiente): métricas de TRÁFICO (visitas, clics WhatsApp,
 * evolución, origen) requieren la colección `eventos` y /api/track.
 * Mientras no exista tracking, devuelven arrays vacíos / null y el UI
 * las oculta.
 */

import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getPlanConfig, PlanType } from "@/lib/plans-config";
import { calcularScoreOptica } from "@/lib/ranking-engine";
import { Optica } from "@/types/optica";

export interface KPIData {
  relevanciaScore: number;
  relevanciaVariacion: number;
  visitas30d: number | null;
  visitasVariacion: number | null;
  clicsWhatsApp30d: number | null;
  clicsVariacion: number | null;
  posicionPromedio: number | null;
  posicionVariacion: number | null;
}

export interface PuntoEvolucion {
  fecha: string;
  visitas: number;
  whatsapp: number;
}

export interface OrigenVisitas {
  origen: string;
  cantidad: number;
  porcentaje: number;
  color: string;
}

export interface UsoPlan {
  recurso: string;
  usado: number;
  maximo: number;
  etiqueta: string;
}

export interface EstadoFicha {
  excelente: number;
  bueno: number;
  porMejorar: number;
}

export interface PosicionFranklin {
  posicion: number;
  total: number;
  ciudad: string;
}

// ─────────────────────────────────────────────────────────────────
// HELPER: clasificación de campos de la ficha (REAL)
// ─────────────────────────────────────────────────────────────────
type EstadoCampo = "excelente" | "bueno" | "porMejorar";

function clasificarCampos(optica: any): EstadoCampo[] {
  const plan = (optica.plan || "free") as PlanType;
  const limites = getPlanConfig(plan).limites;
  const r: EstadoCampo[] = [];

  const descLen = (optica.descripcion || "").length;
  if (limites.maxCaracteresDescripcion > 0) {
    if (descLen >= limites.maxCaracteresDescripcion * 0.5) r.push("excelente");
    else if (descLen > 0) r.push("bueno");
    else r.push("porMejorar");
  }

  const fotos = (optica.fotos || []).length;
  if (limites.maxFotos > 0) {
    if (fotos >= limites.maxFotos * 0.7) r.push("excelente");
    else if (fotos > 0) r.push("bueno");
    else r.push("porMejorar");
  }

  const esp = (optica.especialidades || []).length;
  if (esp >= 3) r.push("excelente");
  else if (esp > 0) r.push("bueno");
  else r.push("porMejorar");

  const espP = (optica.especialidadesPersonalizadas || []).length;
  if (limites.maxEspecialidadesPersonalizadas > 0) {
    if (espP >= limites.maxEspecialidadesPersonalizadas * 0.5) r.push("excelente");
    else if (espP > 0) r.push("bueno");
    else r.push("porMejorar");
  }

  r.push(optica.telefono ? "excelente" : "porMejorar");
  r.push(optica.whatsapp ? "excelente" : "porMejorar");

  const horarios = optica.horarios || [];
  const abierto = horarios.some((h: any) => !h.cerrado);
  if (abierto) r.push("excelente");
  else if (horarios.length > 0) r.push("bueno");
  else r.push("porMejorar");

  if (optica.direccion && optica.ciudad) r.push("excelente");
  else if (optica.ciudad) r.push("bueno");
  else r.push("porMejorar");

  r.push(optica.logo ? "excelente" : "porMejorar");

  const redes = [optica.facebook, optica.instagram, optica.sitioWeb].filter(Boolean).length;
  if (redes >= 2) r.push("excelente");
  else if (redes === 1) r.push("bueno");
  else r.push("porMejorar");

  const vids = (optica.videos || []).length + (optica.videoCloudinary ? 1 : 0);
  if (limites.maxVideos > 0) {
    r.push(vids > 0 ? "excelente" : "porMejorar");
  }

  return r;
}

function scoreCompletitud(optica: any): { score: number; estado: EstadoFicha } {
  const r = clasificarCampos(optica);
  const total = r.length || 1;
  const ex = r.filter((x) => x === "excelente").length;
  const bu = r.filter((x) => x === "bueno").length;
  const pm = r.filter((x) => x === "porMejorar").length;
  return {
    score: Math.round(((ex + bu * 0.5) / total) * 100),
    estado: {
      excelente: Math.round((ex / total) * 100),
      bueno: Math.round((bu / total) * 100),
      porMejorar: Math.round((pm / total) * 100),
    },
  };
}

// ─────────────────────────────────────────────────────────────────
// FUNCIONES DE ACCESO A DATOS
// ─────────────────────────────────────────────────────────────────

/** KPIs. Relevancia = completitud real. Tráfico = null (Fase 2). */
export async function getKPIData(optica: any): Promise<KPIData> {
  const { score } = scoreCompletitud(optica);
  return {
    relevanciaScore: score,
    relevanciaVariacion: 0,
    visitas30d: null,
    visitasVariacion: null,
    clicsWhatsApp30d: null,
    clicsVariacion: null,
    posicionPromedio: null,
    posicionVariacion: null,
  };
}

/**
 * Posición de la óptica entre las de su ciudad, usando el score de
 * ranking-engine.ts (fuente única). Contexto neutro: perfil explorador,
 * sin geolocalización. Es un ranking local de calidad de ficha + plan +
 * calificación, no la posición exacta de cada búsqueda del paciente.
 */
export async function getPosicionFranklin(
  optica: any
): Promise<PosicionFranklin | null> {
  const ciudad = (optica.ciudad || "").trim();
  if (!ciudad) return null;

  const norm = (s: string) =>
    (s || "")
      .toString()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

  try {
    // Intento 1: query acotada por ciudad
    const q = query(collection(db, "opticas"), where("ciudad", "==", ciudad));
    const snap = await getDocs(q);
    let docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    // Intento 2 (fallback): si la query no devolvió resultados
    // (diferencia de tildes/espacios o índice), leer la colección
    // completa y filtrar en memoria con normalización.
    if (docs.length === 0) {
      const all = await getDocs(collection(db, "opticas"));
      docs = all.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((o: any) => norm(o.ciudad) === norm(ciudad));
    }

    const conScore = docs
      .filter((o: any) => o.estado !== "inactiva" && o.estado !== "eliminada")
      .map((o: any) => calcularScoreOptica(o as Optica, {}))
      .filter((o): o is NonNullable<typeof o> => o !== null)
      .sort((a, b) => b.score - a.score);

    const idx = conScore.findIndex((o) => o.id === optica.id);
    if (idx === -1) {
      console.warn("[PosicionFranklin] óptica no encontrada en ranking", {
        opticaId: optica.id,
        ciudad,
        totalEnCiudad: conScore.length,
      });
      return null;
    }

    return { posicion: idx + 1, total: conScore.length, ciudad };
  } catch (error) {
    console.error("[PosicionFranklin] error en query:", error);
    return null;
  }
}

/** TODO Fase 2: agregar desde colección `eventos`. */
export async function getEvolucionVisitas(
  _optica: any,
  _dias: number = 30
): Promise<PuntoEvolucion[]> {
  return [];
}

/** TODO Fase 2: agregar desde colección `eventos` (referrer). */
export async function getOrigenVisitas(_optica: any): Promise<OrigenVisitas[]> {
  return [];
}

/** Uso de recursos REAL: cuenta los elementos del documento. */
export async function getUsoPlan(optica: any): Promise<UsoPlan[]> {
  const plan = (optica.plan || "free") as PlanType;
  const limites = getPlanConfig(plan).limites;
  return [
    {
      recurso: "fotos",
      usado: (optica.fotos || []).length,
      maximo: limites.maxFotos,
      etiqueta: "Fotos de galería",
    },
    {
      recurso: "especialidades",
      usado: (optica.especialidades || []).length,
      maximo: limites.maxEspecialidades,
      etiqueta: "Especialidades",
    },
    {
      recurso: "especialidadesPersonalizadas",
      usado: (optica.especialidadesPersonalizadas || []).length,
      maximo: limites.maxEspecialidadesPersonalizadas,
      etiqueta: "Especialidades personalizadas",
    },
    {
      recurso: "seguros",
      usado: (optica.segurosAceptados || []).length,
      maximo: limites.maxSeguros,
      etiqueta: "Seguros aceptados",
    },
    {
      recurso: "videos",
      usado: (optica.videos || []).length + (optica.videoCloudinary ? 1 : 0),
      maximo: limites.maxVideos,
      etiqueta: "Videos",
    },
    {
      recurso: "productosDestacados",
      usado: (optica.productosDestacados || []).length,
      maximo: limites.maxProductosDestacados,
      etiqueta: "Productos destacados",
    },
  ].filter((u) => u.maximo > 0);
}

/** Estado de ficha REAL: clasificación de campos por completitud. */
export async function getEstadoFicha(optica: any): Promise<EstadoFicha> {
  return scoreCompletitud(optica).estado;
}