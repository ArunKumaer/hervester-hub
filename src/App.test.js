// src/App.jsx
import React, { useState } from "react";

// ✅ Import components (make sure they exist in src/components)
import TopBar from "./components/TopBar";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import Jobs from "./components/Jobs";
import Fleet from "./components/Fleet";
import MapView from "./components/MapView";
import Card from "./components/Card";
import Collaboration from "./components/Collaboration";
import Settings from "./components/Settings";
import AssignModal from "./components/AssignModal";
import RequestModal from "./components/RequestModal";

// ✅ Import mock data
import { MOCK_MACHINES, MOCK_JOBS, MOCK_MESSAGES } from "./data/mockdata";

export default function App() {
  // ✅ React states
  const [machines, setMachines] = useState(MOCK_MACHINES);
  const [jobs, setJobs] = useState(MOCK_JOBS);
  const [messages, setMessages] = useState(MOCK_MESSAGES);

  const [assignOpen, setAssignOpen] = useState(false);
  const [assignJob, setAssignJob] = useState(null);
  const [reqOpen, setReqOpen] = useState(false);

  // ✅ Handlers (modern arrow functions)
  const handleAssignClick = (job) => {
    setAssignJob(job);
    setAssignOpen(true);
  };

  const handleAssign = (jobId, machineId) => {
    setAssignOpen(false);
    setJobs((prev) =>
      prev.map((j) =>
        j.id === jobId ? { ...j, status: "assigned", machineId } : j
      )
    );
  };

  const quickRequest = () => setReqOpen(true);

  const createRequest = (request) => {
    setReqOpen(false);
    setJobs((prev) => [...prev, { id: Date.now(), ...request }]);
  };

  const toggleStatus = (id) => {
    setMachines((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, active: !m.active } : m
      )
    );
  };

  const sendMessage = (msg) => {
    if (!msg.trim()) return;
    setMessages((prev) => [...prev, { id: Date.now(), text: msg }]);
  };

  // ✅ Layout
  return (
    <div className="flex h-screen bg-gray-100 text-gray-800">
      {/* Sidebar */}
      <Sidebar />

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top navigation */}
        <TopBar onQuickRequest={quickRequest} />

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          <Dashboard jobs={jobs} machines={machines} />
          <Jobs jobs={jobs} onAssignClick={handleAssignClick} />
          <Fleet machines={machines} onToggle={toggleStatus} />
          <MapView />

          <Card>
            <Collaboration messages={messages} onSend={sendMessage} />
          </Card>

          <Settings />
        </main>

        {/* Footer */}
        <footer className="text-center py-4 text-sm text-gray-500 border-t">
          🚜 HarvesterHub • Built with React + Tailwind • {new Date().getFullYear()}
        </footer>
      </div>

      {/* Modals */}
      <AssignModal
        open={assignOpen}
        job={assignJob}
        machines={machines}
        onAssign={handleAssign}
        onClose={() => setAssignOpen(false)}
      />
      <RequestModal
        open={reqOpen}
        onCreate={createRequest}
        onClose={() => setReqOpen(false)}
      />
    </div>
  );
}
