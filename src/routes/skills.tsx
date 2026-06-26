import { Outlet, Link, useParams } from "@tanstack/react-router";
import { skillApi } from "../lib/skill-api";
import { skills } from "../skills/registry";
import { cn } from "../lib/utils";

export function SkillsLayout() {
  // useParams com strict:false retorna params de qualquer rota pai/filha ativa.
  const params = useParams({ strict: false }) as { skillId?: string };
  const activeId = params.skillId;

  async function logout() {
    try { await skillApi.logout(); } catch { /* ignora erro de rede no logout */ }
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");
    window.location.href = "/login";
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Segundo sidebar — lista as skills do registry */}
      <aside className="w-60 shrink-0 border-r border-border flex flex-col">
        <div className="px-4 py-5 border-b border-border">
          <span className="font-semibold text-sm text-foreground">Acepil Skills</span>
        </div>

        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
          {skills.length === 0 && (
            <p className="px-3 py-2 text-xs text-muted-foreground">
              Nenhuma skill registrada.
            </p>
          )}
          {skills.map((skill) => {
            const Icon = skill.icon;
            const isActive = activeId === skill.id;
            return (
              <Link
                key={skill.id}
                to="/skills/$skillId"
                params={{ skillId: skill.id }}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors w-full",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{skill.title}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <button
            onClick={logout}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Sair
          </button>
        </div>
      </aside>

      {/* Área de conteúdo da skill */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
