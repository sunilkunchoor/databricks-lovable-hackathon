import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { GlobalSearch } from "@/components/GlobalSearch";
import { CopilotWidget } from "@/components/CopilotWidget";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="glass-panel max-w-md rounded-lg p-8 text-center">
        <p className="text-[10px] tracking-[0.3em] text-toxic-dim">ERR // 404</p>
        <h1 className="mt-2 text-3xl font-bold tracking-widest text-toxic">SIGNAL LOST</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          The classified resource you requested is not in the AEGIS index.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded border border-toxic/40 bg-toxic/10 px-4 py-2 text-xs tracking-widest text-toxic hover:bg-toxic/20"
        >
          RETURN TO COMMAND
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="glass-panel max-w-md rounded-lg p-8 text-center">
        <p className="text-[10px] tracking-[0.3em] text-threat">SECURE CHANNEL FAULT</p>
        <h1 className="mt-2 text-xl font-bold tracking-wider text-foreground">
          Uplink to Databricks failed
        </h1>
        <p className="mt-2 text-xs text-muted-foreground">{error.message}</p>
        <button
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="mt-6 inline-flex items-center justify-center rounded border border-toxic/40 bg-toxic/10 px-4 py-2 text-xs tracking-widest text-toxic hover:bg-toxic/20"
        >
          RE-ESTABLISH LINK
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Project AEGIS · Extraterrestrial Threat & Intelligence Terminal" },
      {
        name: "description",
        content:
          "Classified AEGIS terminal: live alien-contact telemetry, signal decryption, and MLOps observability powered by Databricks Unity Catalog.",
      },
      { name: "author", content: "AEGIS Command" },
      { property: "og:title", content: "Project AEGIS · Extraterrestrial Threat & Intelligence Terminal" },
      {
        property: "og:description",
        content:
          "Operational terminal for the Alien Contact program. Threat maps, SIGINT decryption, and pipeline observability.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "Project AEGIS · Extraterrestrial Threat & Intelligence Terminal" },
      { name: "description", content: "Powered by Databricks, Project AEGIS is a tactical intelligence terminal featuring live UFO tracking, AI decryption, and an interactive 3D galaxy threat map." },
      { property: "og:description", content: "Powered by Databricks, Project AEGIS is a tactical intelligence terminal featuring live UFO tracking, AI decryption, and an interactive 3D galaxy threat map." },
      { name: "twitter:description", content: "Powered by Databricks, Project AEGIS is a tactical intelligence terminal featuring live UFO tracking, AI decryption, and an interactive 3D galaxy threat map." },
      { property: "og:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/aa79a46a-37ab-4229-94eb-3a0c33a04ad7" },
      { name: "twitter:image", content: "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/aa79a46a-37ab-4229-94eb-3a0c33a04ad7" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <SidebarProvider>
        <div className="flex min-h-screen w-full">
          <AppSidebar />
          <div className="flex flex-1 flex-col">
            <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-toxic/20 bg-background/80 px-4 backdrop-blur">
              <SidebarTrigger className="text-toxic hover:text-toxic" />
              <div className="flex items-center gap-2 border-r border-toxic/20 pr-3">
                <span className="pulse-dot inline-block h-2 w-2 rounded-full bg-toxic" />
                <span className="text-[10px] tracking-[0.3em] text-toxic-dim">
                  CLASSIFICATION: TS//AEGIS//NOFORN
                </span>
              </div>
              <span className="hidden text-[10px] tracking-[0.25em] text-muted-foreground md:inline">
                STATION: GROOM LAKE · OPERATOR: lovable-integration-sp
              </span>
              <div className="ml-auto flex items-center gap-2">
                <GlobalSearch />
                <SyncTelemetryButton />
              </div>
            </header>
            <main className="relative flex-1">
              <Outlet />
            </main>
          </div>
          <Toaster theme="dark" position="top-right" />
          <CopilotWidget />

        </div>
      </SidebarProvider>
    </QueryClientProvider>
  );
}

function SyncTelemetryButton() {
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      await queryClient.invalidateQueries({ refetchType: "active" });
      toast.success("Secure Link Established: Databricks telemetry updated.");
    } catch (e) {
      toast.error("Sync failed. Re-establish uplink.");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <button
      onClick={handleSync}
      disabled={syncing}
      className="group inline-flex items-center gap-2 rounded border border-toxic/30 bg-toxic/5 px-3 py-1.5 text-[10px] tracking-[0.25em] text-toxic backdrop-blur transition-all hover:border-emerald-400 hover:bg-toxic/10 hover:shadow-[0_0_12px_rgba(52,211,153,0.55)] disabled:opacity-80"
    >
      <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
      <span>{syncing ? "SYNCING..." : "SYNC TELEMETRY"}</span>
    </button>
  );
}
