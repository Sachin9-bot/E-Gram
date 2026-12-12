import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DemoModeProvider } from "@/app/DemoModeContext";
import { AppRouter } from "@/app/AppRouter";
import "@/i18n";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <DemoModeProvider>
        <AppRouter />
      </DemoModeProvider>
    </QueryClientProvider>
  );
}
