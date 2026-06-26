// Skill de exemplo — demonstra o caminho completo:
//   auth → GET /api/skill/clientes (escopo aplicado no backend) → UI
//
// Para criar uma nova skill: copie esta pasta, renomeie e edite manifest.ts + index.tsx.
// O sidebar a detecta automaticamente via registry. Não edite registry.ts nem as rotas.
import { useEffect, useState } from "react";
import { skillApi } from "../../lib/skill-api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";

interface Cliente {
  id?: number;
  codigo: string;
  nome: string;
  cidade?: string;
  uf?: string;
  vendedor1_codigo?: string;
  vendedor1_nome?: string;
}

export default function MinhaCarteira() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    skillApi
      .getClientes()
      .then((data) => setClientes(data.clientes ?? []))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground p-8">
        Carregando clientes...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full p-8">
        <p className="text-destructive">Erro: {error}</p>
      </div>
    );
  }

  const exibidos = clientes.slice(0, 100);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Minha Carteira em Resumo</h2>
        <p className="text-muted-foreground mt-1">
          Dados reais do banco de teste — filtrados pelo escopo do seu usuário.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Total de clientes: {clientes.length}</CardTitle>
          <CardDescription>
            Admin vê todos · Gerente vê o time · Vendedor vê apenas a própria carteira.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead>Cidade / UF</TableHead>
                <TableHead>Vendedor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {exibidos.map((c) => (
                <TableRow key={c.codigo}>
                  <TableCell className="font-mono text-xs">{c.codigo}</TableCell>
                  <TableCell>{c.nome}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {[c.cidade, c.uf].filter(Boolean).join(" / ") || "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {c.vendedor1_nome || c.vendedor1_codigo || "—"}
                  </TableCell>
                </TableRow>
              ))}
              {clientes.length > 100 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground text-xs py-4">
                    Mostrando 100 de {clientes.length} clientes
                  </TableCell>
                </TableRow>
              )}
              {clientes.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                    Nenhum cliente na sua carteira.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
