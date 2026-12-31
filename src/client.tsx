import { StrictMode, startTransition } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { StartClient } from "@tanstack/react-start/client";

startTransition(() => {
  const app = (
    <StrictMode>
      <StartClient />
    </StrictMode>
  );
  // The static SPA shell intentionally prerenders no workspace HTML: every product
  // route is client-only and mounts from localStorage. Hydrating the root's masked
  // metadata with an actual URL produced a recoverable React mismatch on first load.
  // Mount the client tree instead for the static build; retain Vite dev hydration.
  if (import.meta.env.PROD) createRoot(document).render(app);
  else hydrateRoot(document, app);
});
