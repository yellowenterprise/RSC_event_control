import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Users,
  ClipboardCheck,
  Waves,
  Anchor,
  Plus,
  BookOpen,
  ShieldCheck,
  Building2,
} from 'lucide-react';

const ROLES = [
  'All Roles',
  'Member Coordinator',
  'Officer of the Day (OOD)',
  'Beachmaster',
  'Race Officials (RJ)',
  'Open Events (DW)',
  'Club Office',
  'Galley Lead',
];

const INITIAL_EVENTS_RACI = [
  {
    id: 'cat-open-2027',
    name: 'Rutland Catamaran Open (17–18 Apr 2027)',
    coordinator: 'David Wilkins & Richard Johnson',
    ood: 'Archie Baker (OOD)',
    beachmaster: 'Dave Wilkins / Shore Lead',
    isLargeOrWinterEvent: true,
    tasks: [
      {
        id: 't1',
        phase: '1. Approval & Intake',
        title: 'Submit Event Request Form & secure AB/DW/FT majority vote',
        R: 'Member Coordinator',
        A: 'Open Events (DW)',
        C: 'Club Office',
        I: 'Race Officials (RJ)',
        status: 'done',
        blocker: '',
      },
      {
        id: 't2',
        phase: '1. Approval & Intake',
        title: 'Sync event dates & critical path with Club Office',
        R: 'Member Coordinator',
        A: 'Club Office',
        C: 'Open Events (DW)',
        I: 'Officer of the Day (OOD)',
        status: 'done',
        blocker: '',
      },
      {
        id: 't3',
        phase: '2. 6-Week Lock-In',
        title: 'Confirm 50% Host-Fleet Coxswain quota & DW RIB allocation',
        R: 'Open Events (DW)',
        A: 'Open Events (DW)',
        C: 'Member Coordinator',
        I: 'Officer of the Day (OOD)',
        status: 'in-progress',
        blocker: 'Awaiting 1 more catamaran fleet PB2 driver.',
      },
      {
        id: 't4',
        phase: '2. 6-Week Lock-In',
        title:
          'Check Anglian Water slipway levels & deploy beach matting if required',
        R: 'Beachmaster',
        A: 'Open Events (DW)',
        C: 'Club Office',
        I: 'Officer of the Day (OOD)',
        status: 'in-progress',
        blocker:
          'Monitoring reservoir level & matting liability with Anglian Water.',
      },
      {
        id: 't5',
        phase: '3. RJ Pre-Event Audit',
        title:
          'Complete Richard Johnson Pre-Event Readiness Checklist (NoR, SIs, Marks, Radios)',
        R: 'Race Officials (RJ)',
        A: 'Race Officials (RJ)',
        C: 'Member Coordinator',
        I: 'Officer of the Day (OOD)',
        status: 'todo',
        blocker: '',
      },
      {
        id: 't6',
        phase: '3. RJ Pre-Event Audit',
        title: 'Lock 7-day Galley pre-booked meal numbers & campervan bays',
        R: 'Member Coordinator',
        A: 'Galley Lead',
        C: 'Club Office',
        I: 'Officer of the Day (OOD)',
        status: 'todo',
        blocker: '',
      },
      {
        id: 't7',
        phase: '4. Weekend Live Ops',
        title:
          '08:30 Officer of the Day site briefing & Check, Clean, Dry biosecurity check',
        R: 'Officer of the Day (OOD)',
        A: 'Officer of the Day (OOD)',
        C: 'Race Officials (RJ)',
        I: 'Club Office',
        status: 'todo',
        blocker: '',
      },
      {
        id: 't8',
        phase: '4. Weekend Live Ops',
        title:
          'Manage slipway/pontoon traffic & preserve ordinary member water access',
        R: 'Beachmaster',
        A: 'Officer of the Day (OOD)',
        C: 'Open Events (DW)',
        I: 'Member Coordinator',
        status: 'todo',
        blocker: '',
      },
      {
        id: 't9',
        phase: '5. Wash-Up & P&L',
        title:
          'Sign off post-event fuel/wear-and-tear P&L & report to Sailing Committee',
        R: 'Member Coordinator',
        A: 'Open Events (DW)',
        C: 'Club Office',
        I: 'Officer of the Day (OOD)',
        status: 'todo',
        blocker: '',
      },
    ],
  },
  {
    id: 'lake-race-2027',
    name: 'Club One-Start Around-the-Lake Race (26–27 Jun 2027)',
    coordinator: 'Archie Baker & Fiona Tylecote',
    ood: 'Archie Baker (OOD)',
    beachmaster: 'Mandatory (Mass One-Start Launch)',
    isLargeOrWinterEvent: true,
    tasks: [
      {
        id: 'l1',
        phase: '1. Approval & Intake',
        title: 'Adapt Lake Race SIs & log AB/DW/FT Subcommittee approval',
        R: 'Member Coordinator',
        A: 'Officer of the Day (OOD)',
        C: 'Race Officials (RJ)',
        I: 'Club Office',
        status: 'done',
        blocker: '',
      },
      {
        id: 'l2',
        phase: '2. 6-Week Lock-In',
        title: 'Brief Club Office & publish critical path milestones',
        R: 'Member Coordinator',
        A: 'Club Office',
        C: 'Open Events (DW)',
        I: 'Race Officials (RJ)',
        status: 'in-progress',
        blocker: '',
      },
      {
        id: 'l3',
        phase: '3. RJ Pre-Event Audit',
        title: 'Complete RJ Pre-Event Checklist & safety boat sector map',
        R: 'Race Officials (RJ)',
        A: 'Race Officials (RJ)',
        C: 'Open Events (DW)',
        I: 'Officer of the Day (OOD)',
        status: 'todo',
        blocker: '',
      },
      {
        id: 'l4',
        phase: '4. Weekend Live Ops',
        title: 'Beachmaster control of mass launch & member slipway access',
        R: 'Beachmaster',
        A: 'Officer of the Day (OOD)',
        C: 'Open Events (DW)',
        I: 'Club Office',
        status: 'todo',
        blocker: '',
      },
    ],
  },
];

const COORDINATOR_PACK = [
  {
    step: 'Step 1: Before Booking (No Recurring Roll-Overs)',
    detail:
      'Complete the Open Event Request Form on the club website. No event—even a long-standing annual open—is confirmed until a Member Coordinator is named and the AB/DW/FT Subcommittee votes by majority.',
  },
  {
    step: 'Step 2: Office & Critical Path Sync',
    detail:
      'Once approved, ensure the Club Office has your confirmed dates, entry fee structure, campervan limits, and critical path milestones (6-week lock-in, 14-day entry cut-off, 7-day galley cut-off).',
  },
  {
    step: 'Step 3: Resources & RJ Pre-Event Checklist',
    detail:
      'Coordinate with David Wilkins (DW) for RIB/coxswain allocation (providing 50% from your host fleet) and complete Richard Johnson’s (RJ) Pre-Event Checklist.',
  },
  {
    step: 'Step 4: Weekend Accountability (OOD & Beachmaster)',
    detail:
      'Confirm who is acting as Officer of the Day (OOD) for overall site responsibility, and appoint a dedicated Beachmaster for any large or winter/low-water event so ordinary club members retain slipway/pontoon access.',
  },
];

export default function App() {
  const [events, setEvents] = useState(INITIAL_EVENTS_RACI);
  const [selectedEventId, setSelectedEventId] = useState(
    INITIAL_EVENTS_RACI[0].id
  );
  const [activeView, setActiveView] = useState('dashboard'); // dashboard | my-raci | guide
  const [selectedRole, setSelectedRole] = useState('All Roles');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskRole, setNewTaskRole] = useState('Member Coordinator');

  const currentEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || events[0],
    [events, selectedEventId]
  );

  const stats = useMemo(() => {
    const total = currentEvent.tasks.length;
    const done = currentEvent.tasks.filter((t) => t.status === 'done').length;
    const inProgress = currentEvent.tasks.filter(
      (t) => t.status === 'in-progress'
    ).length;
    const blocked = currentEvent.tasks.filter(
      (t) => t.blocker && t.status !== 'done'
    ).length;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    return { total, done, inProgress, blocked, pct };
  }, [currentEvent]);

  const cycleTaskStatus = (taskId) => {
    const nextMap = {
      todo: 'in-progress',
      'in-progress': 'done',
      done: 'todo',
    };
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== currentEvent.id) return ev;
        return {
          ...ev,
          tasks: ev.tasks.map((t) =>
            t.id === taskId ? { ...t, status: nextMap[t.status] } : t
          ),
        };
      })
    );
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const newTask = {
      id: `task-${Date.now()}`,
      phase: '3. RJ Pre-Event Audit',
      title: newTaskTitle.trim(),
      R: newTaskRole,
      A: 'Officer of the Day (OOD)',
      C: 'Member Coordinator',
      I: 'Club Office',
      status: 'todo',
      blocker: '',
    };
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === currentEvent.id
          ? { ...ev, tasks: [...ev.tasks, newTask] }
          : ev
      )
    );
    setNewTaskTitle('');
  };

  const filteredTasks = useMemo(() => {
    if (selectedRole === 'All Roles') return currentEvent.tasks;
    return currentEvent.tasks.filter(
      (t) =>
        t.R === selectedRole ||
        t.A === selectedRole ||
        t.C === selectedRole ||
        t.I === selectedRole
    );
  }, [currentEvent, selectedRole]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-16">
      {/* Header */}
      <header className="bg-[#0C2340] text-white border-b-4 border-[#C8102E] shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-[#1D4ED8] flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-300">
                Rutland Sailing Club • Event Delivery & RACI
              </span>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                Live Event Progress & RACI Tracker
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="bg-[#08172b] text-white border border-white/20 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name}
                </option>
              ))}
            </select>

            <nav className="flex bg-[#08172b] p-1 rounded-lg">
              {[
                { id: 'dashboard', label: 'Progress & RACI' },
                { id: 'my-raci', label: 'My Role View' },
                { id: 'guide', label: 'Coordinator Pack' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveView(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition ${
                    activeView === tab.id
                      ? 'bg-[#C8102E] text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 space-y-6">
        {/* Leadership & Accountability Strip (Per 16 Nov Minutes) */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-slate-400 block uppercase font-semibold">
              Member Coordinator
            </span>
            <span className="text-sm font-bold text-[#0C2340]">
              {currentEvent.coordinator}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block uppercase font-semibold">
              Officer of the Day (OOD)
            </span>
            <span className="text-sm font-bold text-[#1D4ED8] flex items-center gap-1">
              <ShieldCheck className="w-4 h-4" /> {currentEvent.ood}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block uppercase font-semibold">
              Beachmaster (Slipway Control)
            </span>
            <span className="text-sm font-bold text-[#0C2340] flex items-center gap-1">
              <Waves className="w-4 h-4 text-amber-600" />{' '}
              {currentEvent.beachmaster}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block uppercase font-semibold">
              Event Readiness
            </span>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex-1 bg-slate-200 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-600 h-2.5"
                  style={{ width: `${stats.pct}%` }}
                />
              </div>
              <span className="text-sm font-bold text-emerald-700">
                {stats.pct}%
              </span>
            </div>
          </div>
        </div>

        {/* VIEW 1 & 2: RACI MATRIX & ROLE FILTER */}
        {(activeView === 'dashboard' || activeView === 'my-raci') && (
          <div className="space-y-4">
            {/* Role Filter & Quick Add */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-slate-500 mr-1">
                  Filter by Role:
                </span>
                {ROLES.map((role) => (
                  <button
                    key={role}
                    onClick={() => setSelectedRole(role)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition ${
                      selectedRole === role
                        ? 'bg-[#0C2340] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>

              <form onSubmit={handleAddTask} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add RJ checklist or event task..."
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs w-48 sm:w-60"
                />
                <select
                  value={newTaskRole}
                  onChange={(e) => setNewTaskRole(e.target.value)}
                  className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white"
                >
                  {ROLES.filter((r) => r !== 'All Roles').map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="bg-[#1D4ED8] text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </form>
            </div>

            {/* RACI Task Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-xs uppercase text-slate-600">
                      <th className="py-3 px-4">Status (Tap to Cycle)</th>
                      <th className="py-3 px-4">Phase & Deliverable</th>
                      <th className="py-3 px-3">R (Responsible)</th>
                      <th className="py-3 px-3">A (Accountable)</th>
                      <th className="py-3 px-3">
                        C / I (Consulted / Informed)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTasks.map((task) => (
                      <tr key={task.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <button
                            onClick={() => cycleTaskStatus(task.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                              task.status === 'done'
                                ? 'bg-emerald-100 text-emerald-800'
                                : task.status === 'in-progress'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {task.status === 'done' && (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            {task.status === 'in-progress' && (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            {task.status === 'todo' && (
                              <AlertCircle className="w-3.5 h-3.5" />
                            )}
                            {task.status === 'done'
                              ? 'Complete'
                              : task.status === 'in-progress'
                              ? 'In Progress'
                              : 'To Do'}
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-[11px] font-bold uppercase text-[#1D4ED8] block">
                            {task.phase}
                          </span>
                          <span
                            className={`font-semibold ${
                              task.status === 'done'
                                ? 'line-through text-slate-400'
                                : 'text-slate-900'
                            }`}
                          >
                            {task.title}
                          </span>
                          {task.blocker && task.status !== 'done' && (
                            <span className="mt-1 block text-xs text-[#C8102E] font-medium">
                              ⚠ {task.blocker}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-1 rounded bg-blue-50 text-[#0C2340] font-bold text-xs">
                            {task.R}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-1 rounded bg-red-50 text-[#C8102E] font-bold text-xs">
                            {task.A}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-500">
                          <div>
                            <strong>C:</strong> {task.C}
                          </div>
                          <div>
                            <strong>I:</strong> {task.I}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: MEMBER COORDINATOR GUIDANCE PACK */}
        {activeView === 'guide' && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <BookOpen className="w-5 h-5 text-[#1D4ED8]" />
              <div>
                <h2 className="text-lg font-bold text-[#0C2340]">
                  Member Coordinator Guidance Pack (AB / DW Framework)
                </h2>
                <p className="text-xs text-slate-500">
                  Standard operating playbook for club members volunteering to
                  run an Open Event.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {COORDINATOR_PACK.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <h3 className="text-sm font-bold text-[#0C2340] mb-1">
                    {item.step}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
