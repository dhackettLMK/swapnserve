import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import CupHome from "./pages/cup/CupHome.tsx";
import ControlCentre from "./pages/cup/ControlCentre";
import CupAdmin from "./pages/cup/CupAdmin.tsx";
import CupTournament from "./pages/cup/CupTournament.tsx";
import CupFormat from "./pages/cup/CupFormat.tsx";
import PageViewTracker from "./components/PageViewTracker";
import Volunteer from "./pages/Volunteer";
import Mission from "./pages/Mission";
import VolunteerPropose from "./pages/VolunteerPropose";
import PressHome from "./pages/press/PressHome";
import PressPerson from "./pages/press/PressPerson";
import PressBlog from "./pages/press/PressBlog";
import PressArticle from "./pages/press/PressArticle";
import PressCup from "./pages/press/PressCup";
import PressKit from "./pages/press/PressKit";
import PressAbout from "./pages/press/PressAbout";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <PageViewTracker />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/mission" element={<Mission />} />
          <Route path="/volunteer" element={<Volunteer />} />
          <Route path="/volunteer/propose" element={<VolunteerPropose />} />
          <Route path="/cup" element={<CupHome />} />
          <Route path="/admin" element={<CupAdmin />} />
          <Route path="/cup/admin" element={<CupAdmin />} />
          <Route path="/cup/control" element={<ControlCentre />} />
          <Route path="/cup/tournament" element={<CupTournament />} />
          <Route path="/cup/format" element={<CupFormat />} />
          <Route path="/press" element={<PressHome />} />
          <Route path="/press/people/:slug" element={<PressPerson />} />
          <Route path="/press/blog" element={<PressBlog />} />
          <Route path="/press/blog/:slug" element={<PressArticle />} />
          <Route path="/press/cup" element={<PressCup />} />
          <Route path="/press/kit" element={<PressKit />} />
          <Route path="/press/about" element={<PressAbout />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
