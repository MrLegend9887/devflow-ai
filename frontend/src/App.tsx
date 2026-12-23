import { Routes, Route, Navigate } from "react-router-dom";

import Providers from "@/pages/Providers";
import AppShell from "@/components/layout/AppShell";
import Overview from "@/pages/Overview";
import Projects from "@/pages/Projects";
import ProjectDetail from "@/pages/ProjectDetail";

function PendingPage({ title }: { title: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This module has not been implemented yet.
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        It is planned for a future development milestone.
      </p>
    </div>
  );
}

function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <h1 className="text-2xl font-semibold">404</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Page not found.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Overview />} />

        <Route path="projects" element={<Projects />} />
        <Route path="projects/:id" element={<ProjectDetail />} />

        <Route path="tasks" element={<PendingPage title="Tasks" />} />
        <Route path="agents" element={<PendingPage title="Agents" />} />
        <Route path="providers" element={<Providers />} />
        <Route path="executions" element={<PendingPage title="Executions" />} />
        <Route path="executions/:id" element={<PendingPage title="Execution Details" />} />
        <Route path="memory" element={<PendingPage title="Project Memory" />} />
        <Route path="approvals" element={<PendingPage title="Approvals" />} />
        <Route path="logs" element={<PendingPage title="Activity Logs" />} />
        <Route path="settings" element={<PendingPage title="Settings" />} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
