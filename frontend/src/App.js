import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import "@/index.css";

import Navbar from "@/components/Navbar";
import Landing from "@/pages/Landing";
import Founder from "@/pages/Founder";
import RoleSelection from "@/pages/RoleSelection";
import Business from "@/pages/Business";
import Dashboard from "@/pages/Dashboard";
import Report from "@/pages/Report";
import { Toaster } from "sonner";

function RoutesWrapper() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Landing />} />
        <Route path="/founder" element={<Founder />} />
        <Route path="/roles" element={<RoleSelection />} />
        <Route path="/business" element={<Business />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/analytics" element={<Dashboard />} />
        <Route path="/incubator" element={<Dashboard />} />
        <Route path="/portfolio" element={<Dashboard />} />
        <Route path="/finance" element={<Dashboard />} />
        <Route path="/growth" element={<Dashboard />} />
        <Route path="/report" element={<Report />} />
        <Route path="/reports" element={<Report />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-senate-bg text-senate-text">
      <BrowserRouter>
        <Navbar />
        <RoutesWrapper />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#F1F1EF",
              border: "1.5px solid #242424",
              borderRadius: "16px",
              color: "#111111",
              boxShadow: "4px 4px 0 0 #242424",
              fontFamily: "Inter",
              fontWeight: 600,
            },
          }}
        />
      </BrowserRouter>
    </div>
  );
}
