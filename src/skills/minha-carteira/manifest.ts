import { Users } from "lucide-react";
import type { SkillManifest } from "../types";

const manifest: SkillManifest = {
  id: "minha-carteira",
  title: "Minha Carteira em Resumo",
  description: "Lista e conta os clientes da sua carteira (dados reais de teste).",
  icon: Users,
  order: 1,
  load: () => import("./index"),
};

export default manifest;
