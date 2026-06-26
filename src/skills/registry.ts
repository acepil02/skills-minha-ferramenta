import type { SkillManifest } from "./types";

// Descobre automaticamente todos os manifests em src/skills/*/manifest.ts.
// Adicionar uma nova skill = criar a pasta e o manifest; este arquivo não muda.
const modules = import.meta.glob("./*/manifest.ts", { eager: true }) as Record<
  string,
  { default: SkillManifest }
>;

export const skills: SkillManifest[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

export const skillsById: Record<string, SkillManifest> = Object.fromEntries(
  skills.map((s) => [s.id, s]),
);
