import { onRequest as __api___path___js_onRequest } from "/Users/frio/Documents/AI/ghost-pancake/functions/api/[[path]].js"
import { onRequest as __ws___path___js_onRequest } from "/Users/frio/Documents/AI/ghost-pancake/functions/ws/[[path]].js"

export const routes = [
    {
      routePath: "/api/:path*",
      mountPath: "/api",
      method: "",
      middlewares: [],
      modules: [__api___path___js_onRequest],
    },
  {
      routePath: "/ws/:path*",
      mountPath: "/ws",
      method: "",
      middlewares: [],
      modules: [__ws___path___js_onRequest],
    },
  ]