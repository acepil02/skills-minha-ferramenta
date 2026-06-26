import React, { Suspense, useMemo } from "react";
import { useParams } from "@tanstack/react-router";
import { skillsById } from "../skills/registry";

export function SkillPage() {
  const params = useParams({ strict: false }) as { skillId?: string };
  const skill = params.skillId ? skillsById[params.skillId] : undefined;

  // useMemo evita recriar o lazy component a cada re-render;
  // só recria quando o id da skill muda (troca de rota).
  const LazySkill = useMemo(
    () => (skill ? React.lazy(skill.load) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [skill?.id],
  );

  if (!skill || !LazySkill) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground p-8">
        <p className="text-sm">
          Skill <code className="font-mono">{params.skillId}</code> não encontrada.
        </p>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-full text-muted-foreground">
          <p className="text-sm">Carregando skill...</p>
        </div>
      }
    >
      <LazySkill />
    </Suspense>
  );
}
