import { useState, useEffect } from "react";
import { Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { Header } from "./components/Header";
import { DashboardView } from "./views/DashboardView";
import { EventsView } from "./views/EventsView";
import { AthletesView } from "./views/AthletesView";
import { TeamsView } from "./views/TeamsView";
import { EntriesView } from "./views/EntriesView";
import { HeatsView } from "./views/HeatsView";
import { FinalsView } from "./views/FinalsView";
import { ReportsView } from "./views/ReportsView";
import { SettingsView } from "./views/SettingsView";
import { SubmissionsView } from "./views/SubmissionsView";
import { PublicResultsView } from "./views/PublicResultsView";
import { StandalonePublicResults } from "./views/StandalonePublicResults";
import { RegistrationForm } from "./views/RegistrationForm";
import { EditSubmissionView } from "./views/EditSubmissionView";
import { DataProvider } from "./context/DataContext";
import { ThemeProvider } from "./context/ThemeContext";
import { TabType } from "./types";

function AppContent() {
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // Set active tab based on location
    const path = location.pathname.slice(1) || "dashboard";
    const validTabs: TabType[] = ["dashboard", "events", "athletes", "teams", "entries", "heats", "finals", "reports", "submissions", "settings", "public-results"];
    if (validTabs.includes(path as TabType)) {
      setActiveTab(path as TabType);
    }
  }, [location.pathname]);

  const renderActiveView = () => {
    switch (activeTab) {
      case "dashboard":
        return <DashboardView />;
      case "events":
        return <EventsView />;
      case "athletes":
        return <AthletesView />;
      case "teams":
        return <TeamsView />;
      case "entries":
        return <EntriesView />;
      case "heats":
        return <HeatsView />;
      case "finals":
        return <FinalsView />;
      case "reports":
        return <ReportsView />;
      case "submissions":
        return <SubmissionsView />;
      case "settings":
        return <SettingsView />;
      case "public-results":
        return <PublicResultsView standalone={false} />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="container mx-auto px-4 py-8">
        {renderActiveView()}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <DataProvider>
        <Routes>
          <Route path="/public/*" element={<StandalonePublicResults />} />
          <Route path="/registration" element={<RegistrationForm />} />
          <Route path="/edit-submission" element={<EditSubmissionView />} />
          <Route path="/*" element={<AppContent />} />
        </Routes>
      </DataProvider>
    </ThemeProvider>
  );
}