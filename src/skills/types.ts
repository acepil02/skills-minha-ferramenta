import type { ComponentType } from "react";
import type { LucideIcon } from "lucide-react";

// Contrato de uma skill. Cada pasta em src/skills/ exporta um default deste tipo.
export interface SkillManifest {
  id: string;           // url-safe, único, deve ser igual ao nome da pasta
  title: string;        // rótulo no sidebar
  description: string;  // uma linha
  icon: LucideIcon;     // ícone de lucide-react
  order?: number;       // ordem no sidebar (menor = primeiro)
  load: () => Promise<{ default: ComponentType }>; // componente lazy
}
