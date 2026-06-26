import { createRouter, createRootRoute, createRoute, redirect } from "@tanstack/react-router";
import { RootLayout } from "./routes/__root";
import { LoginPage } from "./routes/login";
import { SkillsLayout } from "./routes/skills";
import { SkillsIndex } from "./routes/skills.index";
import { SkillPage } from "./routes/skills.$skillId";

const rootRoute = createRootRoute({ component: RootLayout });

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/skills" });
  },
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

const skillsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/skills",
  // Guard: redireciona para login se não há token.
  beforeLoad: ({ location }) => {
    if (!localStorage.getItem("token")) {
      throw redirect({ to: "/login", search: { redirect: location.href } });
    }
  },
  component: SkillsLayout,
});

const skillsIndexRoute = createRoute({
  getParentRoute: () => skillsRoute,
  path: "/",
  component: SkillsIndex,
});

const skillPageRoute = createRoute({
  getParentRoute: () => skillsRoute,
  path: "$skillId",
  component: SkillPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  skillsRoute.addChildren([skillsIndexRoute, skillPageRoute]),
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
