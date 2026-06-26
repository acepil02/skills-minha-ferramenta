// Cliente de dados para skills. Fala com o backend slim via /api/..., anexando o JWT.
//
// Em produção, este módulo é trocado pelo api-client real do acepil-crm,
// mantendo a mesma interface (login, getConfig, getClientes, ...).
// Para adicionar um método: implemente aqui e especifique o endpoint
// correspondente na sua entrega ao Eric para que ele implemente no backend real.

async function api(path: string, init?: RequestInit) {
  const token = localStorage.getItem("token");
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`API ${path} -> ${res.status}`);
  return res.json();
}

export const skillApi = {
  // Autenticação — usa email (campo real do acepil-crm).
  login: (email: string, senha: string) =>
    api("/auth/login", { method: "POST", body: JSON.stringify({ email, senha }) }),

  logout: () =>
    api("/auth/logout", { method: "POST" }),

  // Config e perfil do usuário logado (sem credenciais ERP).
  getConfig: () => api("/skill/config"),

  // Lista de clientes já filtrada pelo escopo do usuário (Admin/Gerente/Vendedor).
  getClientes: () => api("/skill/clientes"),
};
