/**
 * ============================================================================
 * APP:     rsc_event_control — LEPT (Race & Safety Control)
 * VERSION: v2.0.0 (Hard Pre-Event Official Readiness Blockers, Beachmaster Handover & iPhone Safari Lock)
 * UPDATED: 8 December 2026
 * DB:      rsc-events-database (Collections: rsc_event_raci, rsc_open_events, rsc_resources, rsc_duty_rosters, rsc_system_lists)
 * ============================================================================
 */
const APP_VERSION = 'v2.0.0';

import React, { useState, useEffect, useMemo } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
} from 'firebase/firestore';
import { signInAnonymously, onAuthStateChanged, signOut } from 'firebase/auth';
import { db, auth } from './firebase';
import {
  Home,
  CheckCircle2,
  Clock,
  AlertCircle,
  ClipboardCheck,
  Waves,
  Plus,
  BookOpen,
  ShieldCheck,
  Lock,
  LogOut,
  Database,
  Menu,
  X,
  AlertTriangle,
  Settings,
  Trash2,
  Edit3,
  Save,
  Radio,
  LifeBuoy,
  RefreshCw,
  Anchor,
  Wrench,
  Mail,
  Link2,
  Copy,
  Check,
  UserCheck,
  ArrowRight,
  DownloadCloud,
  Utensils,
  Award,
} from 'lucide-react';

// --- DEFAULT ROLE-ASSIGNED PINS (SHARED WITH LEPT PLANNER) ---
const DEFAULT_ROLE_PINS = [
  { roleId: 'admin', label: 'Club Office / Admin', badge: 'Full Control', pin: 'RSC-OFFICE' },
  { roleId: 'ood', label: 'Officer of the Day (OOD) / Coordinator', badge: 'RACI + Assignments', pin: 'RSC-OOD' },
  { roleId: 'open-team', label: 'Open Events Subcommittee', badge: 'RACI + Fleet View', pin: 'RSC-OPEN' },
  { roleId: 'race-org', label: 'Race Officials (RJ)', badge: 'Rules & Pre-Event Checklist', pin: 'RSC-RACE' },
  { roleId: 'coxswains', label: 'Bosun / Coxswain Leader', badge: 'Fleet Green/Amber/Red', pin: 'RSC-COX' },
  { roleId: 'facilities', label: 'Facilities & Galley Lead', badge: 'Site & Galley Readiness', pin: 'RSC-FAC' },
  { roleId: 'committee', label: 'Full Sailing Committee', badge: 'Read-Only Oversight', pin: 'RSC-SC' },
  { roleId: 'observer', label: 'Committee / Member Observer', badge: 'Read-Only View', pin: 'RSC2027' },
];

function isOfficialUnassigned(val) {
  const s = (val || '').trim().toLowerCase();
  return !s || s === 'tbc' || s.startsWith('tbc');
}

// --- BRAND EMBLEM: RUTLAND SAILING CLUB BURGEE ---
function RscFlagEmblem({ className = 'w-11 h-11' }) {
  const [imgError, setImgError] = useState(false);

  if (!imgError) {
    return (
      <img
        src="/RSC_flag_logo.jpg"
        alt="Rutland Sailing Club Burgee"
        onError={() => setImgError(true)}
        className={`${className} object-contain rounded-md bg-white p-0.5 shadow-sm border border-yellow-400/50`}
      />
    );
  }

  return (
    <svg viewBox="0 0 120 100" className={`${className} shrink-0 drop-shadow`} aria-label="Rutland Sailing Club Burgee">
      <line x1="12" y1="8" x2="22" y2="94" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
      <circle cx="12" cy="8" r="3.5" fill="#FACC15" />
      <path d="M16 14 Q52 4 112 36 Q68 56 21 76 Z" fill="#FACC15" stroke="#1E293B" strokeWidth="2" />
      <path d="M42 46 C38 34, 44 20, 56 20 C68 20, 74 34, 70 46" fill="none" stroke="#15803D" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M55 25 L55 43 L45 43 Z" fill="#15803D" />
      <path d="M57 27 L64 43 L57 43 Z" fill="#166534" />
      <text x="56" y="57" textAnchor="middle" fill="#0F172A" fontSize="11" fontWeight="900" fontFamily="serif" letterSpacing="1">RSC</text>
    </svg>
  );
}

const DEFAULT_CLUB_RESOURCES = [
  { id: 'res-cb-1', name: 'Committee Boat 1 (Rutland Start)', category: 'On-Water Fleet', status: 'ready', note: 'Fuelled & VHF checked.', ownerRole: 'Head Coxswain' },
  { id: 'res-ml-1', name: 'Mark Layer 1', category: 'On-Water Fleet', status: 'ready', note: 'Inflatable & ground tackle loaded.', ownerRole: 'Head Coxswain' },
  { id: 'res-rib-1', name: 'Safety RIB 1', category: 'On-Water Fleet', status: 'ready', note: 'Ready for duty.', ownerRole: 'Head Coxswain' },
  { id: 'res-rib-2', name: 'Safety RIB 2', category: 'On-Water Fleet', status: 'ready', note: 'Ready for duty.', ownerRole: 'Head Coxswain' },
  { id: 'res-rib-3', name: 'Safety RIB 3', category: 'On-Water Fleet', status: 'restricted', note: 'Trim gauge intermittent — fine for inner harbour / inshore cover.', ownerRole: 'Head Coxswain' },
  { id: 'res-rib-4', name: 'Safety RIB 4', category: 'On-Water Fleet', status: 'ready', note: 'Ready for duty.', ownerRole: 'Head Coxswain' },
  { id: 'res-racebox', name: 'Main Race Box / Crow’s Nest', category: 'Ashore & Facilities', status: 'ready', note: 'Hooter, flags & base VHF operational.', ownerRole: 'Race Officials (RJ)' },
  { id: 'res-galley', name: 'Clubhouse Main Hall & Galley', category: 'Ashore & Facilities', status: 'ready', note: 'Available for briefings & prize-giving.', ownerRole: 'Galley Lead' },
  { id: 'res-slipway', name: 'Main Slipways & Beach Matting', category: 'Ashore & Facilities', status: 'ready', note: 'Clear access; Check-Clean-Dry station active.', ownerRole: 'Beachmaster' },
];

const SEED_DUTY_ROSTERS = [
  { id: 'duty-cat-ro', date: '17–18 Apr 2027', session: 'All Day', eventName: 'Rutland Catamaran Open (17–18 Apr 2027)', dutyRole: 'Race Officer (RO)', volunteerName: 'David Thorne', email: 'd.thorne@example.org', dutyStatus: 'confirmed', actionToken: 'CATRO2027', lastUpdatedNote: 'Confirmed via mobile action link' },
  { id: 'duty-cat-cox', date: '17–18 Apr 2027', session: 'All Day', eventName: 'Rutland Catamaran Open (17–18 Apr 2027)', dutyRole: 'Lead Coxswain', volunteerName: 'Mark Henderson', email: 'm.henderson@example.org', dutyStatus: 'pending', actionToken: 'CATCOX2027', lastUpdatedNote: '' },
];

const DEFAULT_SYSTEM_LISTS = {
  roles: ['Member Coordinator', 'Officer of the Day (OOD)', 'Beachmaster', 'Race Officials (RJ)', 'Open Events (DW)', 'Head Coxswain', 'Club Office (Rutland 1)', 'Galley Lead'],
  phases: ['1. Handover & Intake', '2. T-6m / T-1m Rules Review', '3. T-2w RJ Pre-Event Audit', '4. Weekend Shore & Launch Ops', '5. Weekend Water & Safety Ops', '6. Close-Out & Wash-Up'],
  masterTaskTemplates: [
    { id: 'tpl-1', phase: '1. Handover & Intake', title: 'Confirm Sailing Committee ratification, Member Coordinator & critical path dates', R: 'Member Coordinator', A: 'Open Events (DW)', C: 'Club Office (Rutland 1)', I: 'Race Officials (RJ)' },
    { id: 'tpl-2', phase: '2. T-6m / T-1m Rules Review', title: 'Complete 6-month NoR & 1-month Sailing Instructions Rules Review', R: 'Race Officials (RJ)', A: 'Officer of the Day (OOD)', C: 'Member Coordinator', I: 'Club Office (Rutland 1)' },
    { id: 'tpl-3', phase: '2. T-6m / T-1m Rules Review', title: 'Confirm Host-Fleet Coxswain quota & Head Coxswain RIB allocation', R: 'Head Coxswain', A: 'Open Events (DW)', C: 'Member Coordinator', I: 'Officer of the Day (OOD)' },
    { id: 'tpl-4', phase: '3. T-2w RJ Pre-Event Audit', title: 'Complete Richard Johnson Pre-Event Readiness Checklist & final 2-week Rules Review', R: 'Race Officials (RJ)', A: 'Race Officials (RJ)', C: 'Member Coordinator', I: 'Officer of the Day (OOD)' },
    { id: 'tpl-5', phase: '3. T-2w RJ Pre-Event Audit', title: 'Lock 7-day Galley meal numbers, campervan bays & gate passes with Office', R: 'Member Coordinator', A: 'Galley Lead', C: 'Club Office (Rutland 1)', I: 'Officer of the Day (OOD)' },
    { id: 'tpl-6', phase: '4. Weekend Shore & Launch Ops', title: 'Beachmaster slipway/boat park control & Check-Clean-Dry biosecurity check', R: 'Beachmaster', A: 'Officer of the Day (OOD)', C: 'Open Events (DW)', I: 'Club Office (Rutland 1)' },
    { id: 'tpl-7', phase: '5. Weekend Water & Safety Ops', title: 'Safety on the Water v22.1 briefing (VHF Ch 37/M1/P1, buoyancy aids, U15 guardian rule)', R: 'Officer of the Day (OOD)', A: 'Officer of the Day (OOD)', C: 'Head Coxswain', I: 'Race Officials (RJ)' },
    { id: 'tpl-8', phase: '6. Close-Out & Wash-Up', title: 'End-of-cover water sweep, incident/near-miss log & P&L actuals handover', R: 'Member Coordinator', A: 'Open Events (DW)', C: 'Club Office (Rutland 1)', I: 'Officer of the Day (OOD)' },
  ],
  coordinatorPack: [
    { id: 'cp-1', step: 'Step 1: Governance Handover (No Recurring Roll-Overs)', detail: 'Delivery begins once the Full Sailing Committee confirms calendar dates in LEPT Planner and a named RSC Member Coordinator is assigned.' },
    { id: 'cp-2', step: 'Step 2: Rules Review & Critical Path (T-6m / T-1m / T-2w)', detail: 'Sync entry limits, campervan spaces, and critical path milestones with the Club Office (Rutland 1): 6-month NoR review, 1-month SI review, 2-week final Rules Review, and 7-day Galley meal cut-off.' },
    { id: 'cp-3', step: 'Step 3: Resources & RJ Pre-Event Checklist', detail: 'Coordinate with Open Events (DW) and the Head Coxswain on RIB allocation and complete Richard Johnson’s (RJ) Pre-Event Checklist.' },
    { id: 'cp-4', step: 'Step 4: Weekend Command (OOD, Lead Coxswain & Mandatory Beachmaster)', detail: 'Confirm named Officer of the Day (OOD), Lead DW Coxswain, and dedicated Beachmaster (mandatory for 60+ boats, winter, or low-water events) before the event goes live.' },
    { id: 'cp-5', step: 'Policy Guardrail: Safety on the Water (v22.1) & Safeguarding', detail: 'VHF Net: Ch 37 / M1 / P1 (Rutland 1). Coxswains provide a safety facility (NOT rescue cover). Buoyancy aids are compulsory on water and pontoons. All juniors aged 15 and under must be accompanied on site and afloat by a parent/guardian. Club Welfare Officers: welfare@rutlandsailingclub.co.uk | Office: 01780 720 292.' },
  ],
};

const SEED_EVENTS_RACI = [
  {
    id: 'cat-open-2027',
    name: 'Rutland Catamaran Open (17–18 Apr 2027)',
    coordinator: 'David Wilkins & Richard Johnson',
    ood: 'Archie Baker (OOD)',
    beachmasterRequired: true,
    beachmaster: 'Dave Wilkins',
    leadCoxswain: 'Mark Henderson',
    facilitiesPlanNote: 'East & West slipways; main galley supper confirmed.',
    isLargeOrWinterEvent: true,
    allocatedResourceIds: ['res-cb-1', 'res-ml-1', 'res-rib-1', 'res-rib-2', 'res-rib-3', 'res-galley', 'res-slipway'],
    tasks: [
      { id: 't1', phase: '1. Handover & Intake', title: 'Submit Event Request Form & secure Open Team / Sailing Committee confirmation', R: 'Member Coordinator', A: 'Open Events (DW)', C: 'Club Office (Rutland 1)', I: 'Race Officials (RJ)', status: 'done', blocker: '' },
      { id: 't2', phase: '1. Handover & Intake', title: 'Sync event dates & critical path with Club Office (Rutland 1)', R: 'Member Coordinator', A: 'Club Office (Rutland 1)', C: 'Open Events (DW)', I: 'Officer of the Day (OOD)', status: 'done', blocker: '' },
      { id: 't3', phase: '2. T-6m / T-1m Rules Review', title: 'Confirm 50% Host-Fleet Coxswain quota & Head Coxswain RIB allocation', R: 'Head Coxswain', A: 'Open Events (DW)', C: 'Member Coordinator', I: 'Officer of the Day (OOD)', status: 'in-progress', blocker: 'Awaiting 1 more catamaran fleet PB2 driver.' },
      { id: 't4', phase: '2. T-6m / T-1m Rules Review', title: 'Check Anglian Water slipway levels & deploy beach matting if required', R: 'Beachmaster', A: 'Open Events (DW)', C: 'Club Office (Rutland 1)', I: 'Officer of the Day (OOD)', status: 'in-progress', blocker: 'Monitoring reservoir level & matting liability with Anglian Water.' },
      { id: 't5', phase: '3. T-2w RJ Pre-Event Audit', title: 'Complete Richard Johnson Pre-Event Readiness Checklist (NoR, SIs, Marks, Radios)', R: 'Race Officials (RJ)', A: 'Race Officials (RJ)', C: 'Member Coordinator', I: 'Officer of the Day (OOD)', status: 'todo', blocker: '' },
      { id: 't6', phase: '3. T-2w RJ Pre-Event Audit', title: 'Lock 7-day Galley pre-booked meal numbers & campervan bays', R: 'Member Coordinator', A: 'Galley Lead', C: 'Club Office (Rutland 1)', I: 'Officer of the Day (OOD)', status: 'todo', blocker: '' },
      { id: 't7', phase: '4. Weekend Shore & Launch Ops', title: 'Manage slipway/pontoon traffic, Check-Clean-Dry & preserve member water access', R: 'Beachmaster', A: 'Officer of the Day (OOD)', C: 'Open Events (DW)', I: 'Member Coordinator', status: 'todo', blocker: '' },
      { id: 't8', phase: '5. Weekend Water & Safety Ops', title: '08:30 OOD briefing (VHF Ch 37/M1/P1, Safety on the Water v22.1 & U15 rule)', R: 'Officer of the Day (OOD)', A: 'Officer of the Day (OOD)', C: 'Head Coxswain', I: 'Club Office (Rutland 1)', status: 'todo', blocker: '' },
      { id: 't9', phase: '6. Close-Out & Wash-Up', title: 'Sign off post-event fuel/wear-and-tear P&L & report to Sailing Committee', R: 'Member Coordinator', A: 'Open Events (DW)', C: 'Club Office (Rutland 1)', I: 'Officer of the Day (OOD)', status: 'todo', blocker: '' },
    ],
  },
  {
    id: 'lake-race-2027',
    name: 'Club One-Start Around-the-Lake Race (26–27 Jun 2027)',
    coordinator: 'Archie Baker & Fiona Tylecote',
    ood: 'Archie Baker (OOD)',
    beachmasterRequired: true,
    beachmaster: 'TBC',
    leadCoxswain: 'Pauline Mercer',
    facilitiesPlanNote: 'Clubhouse wet bar & galley open for afternoon recovery.',
    isLargeOrWinterEvent: true,
    allocatedResourceIds: ['res-cb-1', 'res-rib-1', 'res-rib-2', 'res-rib-4', 'res-racebox', 'res-slipway'],
    tasks: [
      { id: 'l1', phase: '1. Handover & Intake', title: 'Adapt Lake Race SIs & log Sailing Committee / Subcommittee approval', R: 'Member Coordinator', A: 'Officer of the Day (OOD)', C: 'Race Officials (RJ)', I: 'Club Office (Rutland 1)', status: 'done', blocker: '' },
      { id: 'l2', phase: '2. T-6m / T-1m Rules Review', title: 'Brief Club Office (Rutland 1) & publish critical path milestones', R: 'Member Coordinator', A: 'Club Office (Rutland 1)', C: 'Open Events (DW)', I: 'Race Officials (RJ)', status: 'in-progress', blocker: '' },
      { id: 'l3', phase: '3. T-2w RJ Pre-Event Audit', title: 'Complete RJ Pre-Event Checklist & safety boat sector map', R: 'Race Officials (RJ)', A: 'Race Officials (RJ)', C: 'Open Events (DW)', I: 'Officer of the Day (OOD)', status: 'todo', blocker: '' },
      { id: 'l4', phase: '4. Weekend Shore & Launch Ops', title: 'Beachmaster control of mass launch & member slipway access', R: 'Beachmaster', A: 'Officer of the Day (OOD)', C: 'Open Events (DW)', I: 'Club Office (Rutland 1)', status: 'todo', blocker: '' },
    ],
  },
];

export default function App() {
  const urlParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const dutyParamId = urlParams.get('duty');
  const dutyParamToken = urlParams.get('token');

  // Auth & Role-Assigned PIN State
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [rolePins, setRolePins] = useState(DEFAULT_ROLE_PINS);
  const [activeRole, setActiveRole] = useState(() => sessionStorage.getItem('rsc_assigned_role_ctrl') || 'observer');

  // Tier 2 Zero-Login Duty Card State
  const [dutyCardData, setDutyCardData] = useState(null);
  const [dutyCardStatus, setDutyCardStatus] = useState('loading');
  const [dutyNoteInput, setDutyNoteInput] = useState('');

  // Firestore Live State
  const [events, setEvents] = useState([]);
  const [confirmedOpenEvents, setConfirmedOpenEvents] = useState([]);
  const [resources, setResources] = useState([]);
  const [dutyRosters, setDutyRosters] = useState([]);
  const [systemLists, setSystemLists] = useState(DEFAULT_SYSTEM_LISTS);
  const [dbStatus, setDbStatus] = useState('connecting');
  const [dbError, setDbError] = useState('');

  // Navigation State
  const [selectedEventId, setSelectedEventId] = useState('');
  const [activeView, setActiveView] = useState('home'); // home | dashboard | resources | duties | guide | admin
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState('All Roles');
  const [importToast, setImportToast] = useState('');

  // Duty Link Generator State
  const [copiedDutyId, setCopiedDutyId] = useState(null);
  const [newDutyDate, setNewDutyDate] = useState('');
  const [newDutySession, setNewDutySession] = useState('All Day');
  const [newDutyRole, setNewDutyRole] = useState('Race Officer (RO)');
  const [newDutyName, setNewDutyName] = useState('');
  const [newDutyEmail, setNewDutyEmail] = useState('');

  // Task & Leadership Editing State
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPhase, setNewTaskPhase] = useState(DEFAULT_SYSTEM_LISTS.phases[2]);
  const [newTaskRole, setNewTaskRole] = useState('Member Coordinator');
  const [editingLeaders, setEditingLeaders] = useState(false);
  const [leaderForm, setLeaderForm] = useState({
    coordinator: '',
    ood: '',
    beachmasterRequired: false,
    beachmaster: '',
    leadCoxswain: '',
    facilitiesPlanNote: '',
  });

  // Resource Readiness State
  const [showAddAssetBar, setShowAddAssetBar] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [newResName, setNewResName] = useState('');
  const [newResCategory, setNewResCategory] = useState('On-Water Fleet');
  const [newResOwner, setNewResOwner] = useState('Head Coxswain');

  // Lists & Templates Admin State
  const [newRoleName, setNewRoleName] = useState('');
  const [newTemplateTitle, setNewTemplateTitle] = useState('');
  const [newTemplatePhase, setNewTemplatePhase] = useState(DEFAULT_SYSTEM_LISTS.phases[2]);
  const [newTemplateR, setNewTemplateR] = useState('Member Coordinator');
  const [newTemplateA, setNewTemplateA] = useState('Officer of the Day (OOD)');
  const [newPackStep, setNewPackStep] = useState('');
  const [newPackDetail, setNewPackDetail] = useState('');

  // New Event Plan State
  const [showNewEventForm, setShowNewEventForm] = useState(false);
  const [newEventName, setNewEventName] = useState('');
  const [newEventCoord, setNewEventCoord] = useState('');
  const [newEventOod, setNewEventOod] = useState('');
  const [newEventBeachmaster, setNewEventBeachmaster] = useState('');

  const currentRoleInfo = useMemo(
    () => rolePins.find((r) => r.roleId === activeRole) || rolePins[rolePins.length - 1],
    [rolePins, activeRole]
  );

  const can = useMemo(() => {
    const isAdmin = activeRole === 'admin';
    return {
      editRaci: isAdmin || activeRole === 'ood' || activeRole === 'race-org' || activeRole === 'coxswains' || activeRole === 'facilities' || activeRole === 'open-team',
      editLeaders: isAdmin || activeRole === 'ood' || activeRole === 'open-team' || activeRole === 'race-org' || activeRole === 'coxswains',
      editFleet: isAdmin || activeRole === 'coxswains' || activeRole === 'ood',
      editFacilities: isAdmin || activeRole === 'facilities' || activeRole === 'ood',
      manageDuties: isAdmin || activeRole === 'ood' || activeRole === 'coxswains',
      manageAdminTemplates: isAdmin || activeRole === 'race-org',
    };
  }, [activeRole]);

  // --- TIER 2 ZERO-LOGIN DUTY LINK BOOTSTRAP ---
  useEffect(() => {
    if (!dutyParamId || !dutyParamToken) return;
    let unsubDuty = null;
    (async () => {
      try {
        if (!auth.currentUser) await signInAnonymously(auth);
        const dutyDocRef = doc(db, 'rsc_duty_rosters', dutyParamId);
        unsubDuty = onSnapshot(dutyDocRef, (snap) => {
          if (!snap.exists()) { setDutyCardStatus('invalid'); return; }
          const data = snap.data();
          if ((data.actionToken || '').toUpperCase() !== dutyParamToken.toUpperCase()) { setDutyCardStatus('invalid'); return; }
          setDutyCardData({ id: snap.id, ...data });
          setDutyNoteInput(data.lastUpdatedNote || '');
          setDutyCardStatus('ready');
        });
      } catch (err) {
        setDutyCardStatus('invalid');
      }
    })();
    return () => { if (unsubDuty) unsubDuty(); };
  }, [dutyParamId, dutyParamToken]);

  const handleTier2DutyAction = async (nextStatus) => {
    if (!dutyCardData) return;
    const timestamp = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    await updateDoc(doc(db, 'rsc_duty_rosters', dutyCardData.id), {
      dutyStatus: nextStatus,
      lastUpdatedNote: dutyNoteInput.trim() || `Updated via mobile link at ${timestamp}`,
    });
    setDutyCardStatus('saved');
    setTimeout(() => setDutyCardStatus('ready'), 2000);
  };

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!user || (dutyParamId && dutyParamToken)) return;

    const raciRef = collection(db, 'rsc_event_raci');
    const openEventsRef = collection(db, 'rsc_open_events');
    const resourcesRef = collection(db, 'rsc_resources');
    const dutiesRef = collection(db, 'rsc_duty_rosters');
    const listsDocRef = doc(db, 'rsc_system_lists', 'app2_master_lists');
    const pinsRef = doc(db, 'rsc_system_lists', 'role_pins');

    const unsubEvents = onSnapshot(
      raciRef,
      async (snapshot) => {
        setDbStatus('live');
        setDbError('');
        if (snapshot.empty) {
          for (const ev of SEED_EVENTS_RACI) await setDoc(doc(db, 'rsc_event_raci', ev.id), ev);
        } else {
          const loaded = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          setEvents(loaded);
          if (!selectedEventId && loaded.length > 0) setSelectedEventId(loaded[0].id);
        }
      },
      (err) => {
        setDbStatus('error');
        setDbError(err.message || 'Unable to connect to Cloud Firestore');
      }
    );

    const unsubOpenEvents = onSnapshot(openEventsRef, (snapshot) => {
      const confirmed = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((ev) => ev.status === 'Confirmed');
      setConfirmedOpenEvents(confirmed);
    });

    const unsubResources = onSnapshot(resourcesRef, async (snapshot) => {
      if (snapshot.empty) {
        for (const res of DEFAULT_CLUB_RESOURCES) await setDoc(doc(db, 'rsc_resources', res.id), res);
      } else {
        setResources(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.category + a.name).localeCompare(b.category + b.name)));
      }
    });

    const unsubDuties = onSnapshot(dutiesRef, async (snapshot) => {
      if (snapshot.empty) {
        for (const d of SEED_DUTY_ROSTERS) await setDoc(doc(db, 'rsc_duty_rosters', d.id), d);
      } else {
        setDutyRosters(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    });

    const unsubLists = onSnapshot(listsDocRef, async (docSnap) => {
      if (!docSnap.exists()) await setDoc(listsDocRef, DEFAULT_SYSTEM_LISTS);
      else setSystemLists({ ...DEFAULT_SYSTEM_LISTS, ...docSnap.data() });
    });

    const unsubPins = onSnapshot(pinsRef, async (docSnap) => {
      if (!docSnap.exists()) await setDoc(pinsRef, { pins: DEFAULT_ROLE_PINS });
      else if (docSnap.data().pins) setRolePins(docSnap.data().pins);
    });

    return () => {
      unsubEvents();
      unsubOpenEvents();
      unsubResources();
      unsubDuties();
      unsubLists();
      unsubPins();
    };
  }, [user, dutyParamId, dutyParamToken]);

  const handlePinUnlock = async (e) => {
    e.preventDefault();
    setPinError('');
    const entered = pinInput.trim().toUpperCase();
    const matchedRole = rolePins.find((r) => r.pin.trim().toUpperCase() === entered);

    if (!matchedRole) {
      setPinError('Unrecognised Access PIN. Please use the role PIN issued by the Club Office.');
      return;
    }

    try {
      await signInAnonymously(auth);
      setActiveRole(matchedRole.roleId);
      sessionStorage.setItem('rsc_assigned_role_ctrl', matchedRole.roleId);
      setActiveView('home');
      setPinInput('');
    } catch (err) {
      setPinError('Firebase Anonymous Auth is not enabled yet. Check Firebase Console.');
    }
  };

  const handleLockPortal = async () => {
    await signOut(auth);
    sessionStorage.removeItem('rsc_assigned_role_ctrl');
    setEvents([]);
    setResources([]);
  };

  // --- IMPORT RATIFIED OPEN EVENT FROM LEPT PLANNER ---
  const unimportedConfirmedEvents = useMemo(() => {
    const existingSourceIds = new Set(events.map((e) => e.sourceOpenEventId).filter(Boolean));
    const existingNames = new Set(events.map((e) => (e.name || '').toLowerCase()));
    return confirmedOpenEvents.filter(
      (cev) =>
        !existingSourceIds.has(cev.id) &&
        !existingNames.has(`${cev.title} (${cev.proposedDates})`.toLowerCase()) &&
        !existingNames.has((cev.title || '').toLowerCase())
    );
  }, [confirmedOpenEvents, events]);

  const handleImportConfirmedOpenEvent = async (openEvt) => {
    if (!can.editRaci) return;
    const fa = openEvt.functionalAssignments || {};
    const displayName = `${openEvt.title} (${openEvt.proposedDates})`;
    const bmRequired = typeof fa.beachmasterRequired === 'boolean' ? fa.beachmasterRequired : Number(openEvt.expectedBoats) >= 60;

    const seededTasks = (systemLists.masterTaskTemplates || []).map((tpl, i) => ({
      id: `t-${Date.now()}-${i}`,
      phase: tpl.phase,
      title: tpl.title,
      R: tpl.R,
      A: tpl.A,
      C: tpl.C,
      I: tpl.I,
      status: i === 0 ? 'done' : 'todo',
      blocker: '',
    }));

    const newPlan = {
      sourceOpenEventId: openEvt.id,
      name: displayName,
      proposedDates: openEvt.proposedDates || 'TBC',
      coordinator: openEvt.memberCoordinator || 'TBC',
      ood: fa.assignedRoOrOod || 'TBC',
      beachmasterRequired: bmRequired,
      beachmaster: bmRequired ? (fa.assignedBeachmaster || 'TBC') : 'Not Required',
      leadCoxswain: fa.leadCoxswain || 'TBC',
      facilitiesPlanNote: fa.facilitiesPlanNote || '',
      isLargeOrWinterEvent: bmRequired,
      allocatedResourceIds: openEvt.allocatedResourceIds || ['res-cb-1', 'res-rib-1', 'res-rib-2', 'res-slipway'],
      tasks: seededTasks,
    };

    const docRef = await addDoc(collection(db, 'rsc_event_raci'), newPlan);
    setSelectedEventId(docRef.id);

    if (!isOfficialUnassigned(fa.assignedRoOrOod)) {
      await addDoc(collection(db, 'rsc_duty_rosters'), {
        date: openEvt.proposedDates || 'Upcoming Weekend',
        session: openEvt.sessionSlot || 'All Day',
        eventName: displayName,
        dutyRole: 'Race Officer / OOD',
        volunteerName: fa.assignedRoOrOod,
        email: '',
        dutyStatus: 'pending',
        actionToken: Math.random().toString(36).substring(2, 10).toUpperCase(),
        lastUpdatedNote: 'Auto-populated from Stage 2 Race Org sign-off',
      });
    }

    if (!isOfficialUnassigned(fa.leadCoxswain)) {
      await addDoc(collection(db, 'rsc_duty_rosters'), {
        date: openEvt.proposedDates || 'Upcoming Weekend',
        session: openEvt.sessionSlot || 'All Day',
        eventName: displayName,
        dutyRole: 'Lead DW Coxswain',
        volunteerName: fa.leadCoxswain,
        email: '',
        dutyStatus: 'pending',
        actionToken: Math.random().toString(36).substring(2, 10).toUpperCase(),
        lastUpdatedNote: 'Auto-populated from Stage 2 Coxswain sign-off',
      });
    }

    setImportToast(`Imported "${displayName}" into LEPT Race & Safety Control!`);
    setTimeout(() => setImportToast(''), 4000);
    setActiveView('dashboard');
  };

  const buildDutyActionUrl = (duty) => `${window.location.origin}${window.location.pathname}?duty=${encodeURIComponent(duty.id)}&token=${encodeURIComponent(duty.actionToken || 'RSC')}`;

  const handleCopyDutyLink = (duty) => {
    navigator.clipboard.writeText(buildDutyActionUrl(duty));
    setCopiedDutyId(duty.id);
    setTimeout(() => setCopiedDutyId(null), 2000);
  };

  const handleAddDutySlot = async (e) => {
    e.preventDefault();
    if (!newDutyName.trim() || !can.manageDuties) return;
    const token = Math.random().toString(36).substring(2, 10).toUpperCase();
    await addDoc(collection(db, 'rsc_duty_rosters'), {
      date: newDutyDate.trim() || 'Upcoming Weekend',
      session: newDutySession,
      eventName: currentEvent?.name || 'Club Event',
      dutyRole: newDutyRole,
      volunteerName: newDutyName.trim(),
      email: newDutyEmail.trim(),
      dutyStatus: 'pending',
      actionToken: token,
      lastUpdatedNote: '',
    });
    setNewDutyDate('');
    setNewDutyName('');
    setNewDutyEmail('');
  };

  const handleDeleteDutySlot = async (id) => {
    if (!can.manageDuties) return;
    await deleteDoc(doc(db, 'rsc_duty_rosters', id));
  };

  const currentEvent = useMemo(() => events.find((e) => e.id === selectedEventId) || events[0], [events, selectedEventId]);
  const eventAllocatedResources = useMemo(() => {
    const ids = new Set(currentEvent?.allocatedResourceIds || []);
    return resources.filter((r) => ids.has(r.id));
  }, [currentEvent, resources]);
  const resourceWarnings = useMemo(() => eventAllocatedResources.filter((r) => r.status !== 'ready'), [eventAllocatedResources]);
  const readyResourcesCount = useMemo(() => resources.filter((r) => r.status === 'ready').length, [resources]);
  const unavailableResourcesCount = resources.length - readyResourcesCount;

  // --- HARD PRE-EVENT OFFICIAL READINESS HURDLES ---
  const missingOfficials = useMemo(() => {
    if (!currentEvent) return [];
    const missing = [];
    if (isOfficialUnassigned(currentEvent.ood)) missing.push('Officer of the Day (OOD / RO)');
    if (isOfficialUnassigned(currentEvent.leadCoxswain)) missing.push('Lead DW Coxswain');
    const bmReq = typeof currentEvent.beachmasterRequired === 'boolean' ? currentEvent.beachmasterRequired : Boolean(currentEvent.isLargeOrWinterEvent);
    if (bmReq && isOfficialUnassigned(currentEvent.beachmaster)) missing.push('Beachmaster (Mandatory Hurdle)');
    return missing;
  }, [currentEvent]);

  const stats = useMemo(() => {
    if (!currentEvent?.tasks) return { total: 0, done: 0, inProgress: 0, blocked: 0, pct: 0 };
    const total = currentEvent.tasks.length;
    const done = currentEvent.tasks.filter((t) => t.status === 'done').length;
    const inProgress = currentEvent.tasks.filter((t) => t.status === 'in-progress').length;
    const blocked = currentEvent.tasks.filter((t) => t.blocker && t.status !== 'done').length;
    // Cap readiness at 90% if mandatory race-day officials are still TBC
    const rawPct = total === 0 ? 0 : Math.round((done / total) * 100);
    const pct = missingOfficials.length > 0 ? Math.min(rawPct, 90) : rawPct;
    return { total, done, inProgress, blocked, pct };
  }, [currentEvent, missingOfficials]);

  const canEditResource = (res) => (res.category === 'Ashore & Facilities' ? can.editFacilities : can.editFleet);

  const handleSetResourceStatus = async (res, nextStatus) => {
    if (!canEditResource(res)) return;
    await updateDoc(doc(db, 'rsc_resources', res.id), { status: nextStatus });
  };

  const handleSaveResourceNote = async (res) => {
    if (!canEditResource(res)) return;
    await updateDoc(doc(db, 'rsc_resources', res.id), { note: noteDraft.trim() });
    setEditingNoteId(null);
    setNoteDraft('');
  };

  const handleToggleEventResource = async (resourceId) => {
    if (!currentEvent || !can.editFleet) return;
    const existing = currentEvent.allocatedResourceIds || [];
    const updated = existing.includes(resourceId) ? existing.filter((id) => id !== resourceId) : [...existing, resourceId];
    await updateDoc(doc(db, 'rsc_event_raci', currentEvent.id), { allocatedResourceIds: updated });
  };

  const handleAddResource = async (e) => {
    e.preventDefault();
    if (!newResName.trim() || !can.editFleet) return;
    const id = `res-${Date.now()}`;
    await setDoc(doc(db, 'rsc_resources', id), { id, name: newResName.trim(), category: newResCategory, status: 'ready', note: 'Ready for duty.', ownerRole: newResOwner });
    setNewResName('');
    setShowAddAssetBar(false);
  };

  const handleDeleteResource = async (resourceId) => {
    if (!can.editFleet) return;
    await deleteDoc(doc(db, 'rsc_resources', resourceId));
  };

  const cycleTaskStatus = async (taskId) => {
    if (!currentEvent || !can.editRaci) return;
    const nextMap = { todo: 'in-progress', 'in-progress': 'done', done: 'todo' };
    const updatedTasks = currentEvent.tasks.map((t) => (t.id === taskId ? { ...t, status: nextMap[t.status] } : t));
    await updateDoc(doc(db, 'rsc_event_raci', currentEvent.id), { tasks: updatedTasks });
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !currentEvent || !can.editRaci) return;
    const newTask = { id: `task-${Date.now()}`, phase: newTaskPhase, title: newTaskTitle.trim(), R: newTaskRole, A: 'Officer of the Day (OOD)', C: 'Member Coordinator', I: 'Club Office (Rutland 1)', status: 'todo', blocker: '' };
    await updateDoc(doc(db, 'rsc_event_raci', currentEvent.id), { tasks: [...(currentEvent.tasks || []), newTask] });
    setNewTaskTitle('');
  };

  const handleDeleteTask = async (taskId) => {
    if (!currentEvent || !can.editRaci) return;
    await updateDoc(doc(db, 'rsc_event_raci', currentEvent.id), { tasks: currentEvent.tasks.filter((t) => t.id !== taskId) });
  };

  const handleSaveLeaders = async () => {
    if (!currentEvent || !can.editLeaders) return;
    await updateDoc(doc(db, 'rsc_event_raci', currentEvent.id), {
      coordinator: leaderForm.coordinator.trim() || 'TBC',
      ood: leaderForm.ood.trim() || 'TBC',
      beachmasterRequired: Boolean(leaderForm.beachmasterRequired),
      beachmaster: leaderForm.beachmasterRequired ? (leaderForm.beachmaster.trim() || 'TBC') : 'Not Required',
      leadCoxswain: leaderForm.leadCoxswain.trim() || 'TBC',
      facilitiesPlanNote: leaderForm.facilitiesPlanNote,
    });
    setEditingLeaders(false);
  };

  const handleCreateEventFromTemplate = async (e) => {
    e.preventDefault();
    if (!newEventName.trim() || !can.editRaci) return;
    const seededTasks = (systemLists.masterTaskTemplates || []).map((tpl, i) => ({
      id: `t-${Date.now()}-${i}`, phase: tpl.phase, title: tpl.title, R: tpl.R, A: tpl.A, C: tpl.C, I: tpl.I, status: 'todo', blocker: '',
    }));
    const docRef = await addDoc(collection(db, 'rsc_event_raci'), {
      name: newEventName.trim(),
      coordinator: newEventCoord.trim() || 'TBC',
      ood: newEventOod.trim() || 'TBC',
      beachmasterRequired: true,
      beachmaster: newEventBeachmaster.trim() || 'TBC',
      leadCoxswain: 'TBC',
      facilitiesPlanNote: '',
      isLargeOrWinterEvent: true,
      allocatedResourceIds: ['res-cb-1', 'res-rib-1', 'res-rib-2', 'res-slipway'],
      tasks: seededTasks,
    });
    setSelectedEventId(docRef.id);
    setNewEventName('');
    setNewEventCoord('');
    setNewEventOod('');
    setNewEventBeachmaster('');
    setShowNewEventForm(false);
  };

  const handleSyncMissingTemplateTasks = async () => {
    if (!currentEvent || !can.editRaci) return;
    const existingTitles = new Set((currentEvent.tasks || []).map((t) => t.title.toLowerCase()));
    const missing = (systemLists.masterTaskTemplates || [])
      .filter((tpl) => !existingTitles.has(tpl.title.toLowerCase()))
      .map((tpl, idx) => ({ id: `sync-${Date.now()}-${idx}`, phase: tpl.phase, title: tpl.title, R: tpl.R, A: tpl.A, C: tpl.C, I: tpl.I, status: 'todo', blocker: '' }));
    if (missing.length === 0) return;
    await updateDoc(doc(db, 'rsc_event_raci', currentEvent.id), { tasks: [...(currentEvent.tasks || []), ...missing] });
  };

  const saveSystemLists = async (updated) => {
    if (!can.manageAdminTemplates) return;
    await setDoc(doc(db, 'rsc_system_lists', 'app2_master_lists'), updated);
  };

  const handleAddRole = async (e) => {
    e.preventDefault();
    if (!newRoleName.trim() || systemLists.roles.includes(newRoleName.trim())) return;
    await saveSystemLists({ ...systemLists, roles: [...systemLists.roles, newRoleName.trim()] });
    setNewRoleName('');
  };

  const handleRemoveRole = async (roleToRemove) => {
    await saveSystemLists({ ...systemLists, roles: systemLists.roles.filter((r) => r !== roleToRemove) });
  };

  const handleAddTemplateTask = async (e) => {
    e.preventDefault();
    if (!newTemplateTitle.trim()) return;
    const item = { id: `tpl-${Date.now()}`, phase: newTemplatePhase, title: newTemplateTitle.trim(), R: newTemplateR, A: newTemplateA, C: 'Member Coordinator', I: 'Club Office (Rutland 1)' };
    await saveSystemLists({ ...systemLists, masterTaskTemplates: [...(systemLists.masterTaskTemplates || []), item] });
    setNewTemplateTitle('');
  };

  const handleRemoveTemplateTask = async (tplId) => {
    await saveSystemLists({ ...systemLists, masterTaskTemplates: (systemLists.masterTaskTemplates || []).filter((t) => t.id !== tplId) });
  };

  const handleAddPackItem = async (e) => {
    e.preventDefault();
    if (!newPackStep.trim() || !newPackDetail.trim()) return;
    const item = { id: `cp-${Date.now()}`, step: newPackStep.trim(), detail: newPackDetail.trim() };
    await saveSystemLists({ ...systemLists, coordinatorPack: [...(systemLists.coordinatorPack || []), item] });
    setNewPackStep('');
    setNewPackDetail('');
  };

  const handleRemovePackItem = async (cpId) => {
    await saveSystemLists({ ...systemLists, coordinatorPack: (systemLists.coordinatorPack || []).filter((c) => c.id !== cpId) });
  };

  const filteredTasks = useMemo(() => {
    if (!currentEvent?.tasks) return [];
    if (selectedRole === 'All Roles') return currentEvent.tasks;
    return currentEvent.tasks.filter((t) => t.R === selectedRole || t.A === selectedRole || t.C === selectedRole || t.I === selectedRole);
  }, [currentEvent, selectedRole]);

  // ===========================================================================
  // TIER 2 ZERO-LOGIN DUTY EMAIL ACTION CARD
  // ===========================================================================
  if (dutyParamId && dutyParamToken) {
    return (
      <div className="min-h-screen bg-[#07111F] text-slate-100 flex items-center justify-center p-4 overflow-x-hidden">
        <div className="max-w-md w-full bg-[#0E1E36] border border-yellow-400/40 rounded-2xl p-6 shadow-2xl space-y-5">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <RscFlagEmblem className="w-12 h-11" />
            <div>
              <h1 className="text-lg font-extrabold text-yellow-400">Rutland Sailing Club</h1>
              <p className="text-xs text-slate-300">LEPT • Weekend Duty Check-In</p>
            </div>
          </div>

          {dutyCardStatus === 'loading' && <p className="text-sm text-yellow-300 text-center py-6">Verifying your weekend duty token...</p>}

          {dutyCardStatus === 'invalid' && (
            <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs space-y-2">
              <p className="font-bold text-sm">Invalid or Expired Duty Link</p>
              <p>Please contact the Club Office (01780 720 292) or sign in with your Role PIN.</p>
              <a href={window.location.pathname} className="inline-block mt-2 px-3 py-1.5 rounded-lg bg-yellow-400 text-slate-950 font-bold">Go to Full Portal</a>
            </div>
          )}

          {(dutyCardStatus === 'ready' || dutyCardStatus === 'saved') && dutyCardData && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#091426] border border-slate-800 space-y-1">
                <span className="text-[11px] font-bold uppercase text-yellow-400">{dutyCardData.date} • {dutyCardData.session}</span>
                <h2 className="text-base font-extrabold text-white">{dutyCardData.eventName}</h2>
                <p className="text-xs text-sky-300 font-semibold">{dutyCardData.dutyRole}: {dutyCardData.volunteerName}</p>
                <div className="pt-2">
                  <span className="text-[11px] text-slate-400 mr-1.5">Current Status:</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    {dutyCardData.dutyStatus || 'pending'}
                  </span>
                </div>
              </div>

              {dutyCardStatus === 'saved' && (
                <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Live status updated in Rutland Sailing Club control room!</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Quick Note for OOD / Bosun (Optional)</label>
                <input placeholder="e.g. On site 08:15, RIB 1 fuelled & ready" value={dutyNoteInput} onChange={(e) => setDutyNoteInput(e.target.value)} className="w-full bg-[#091426] border border-slate-700 rounded-xl px-3 py-2 text-base sm:text-xs text-white" />
              </div>

              <div className="grid grid-cols-1 gap-2">
                <button onClick={() => handleTier2DutyAction('confirmed')} className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow">
                  ✓ Confirm Attendance &amp; Duty
                </button>
                <button onClick={() => handleTier2DutyAction('afloat-live')} className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs shadow">
                  ⛵ Afloat / Boat Checked &amp; Ready
                </button>
                <button onClick={() => handleTier2DutyAction('cover-needed')} className="w-full py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/40 font-bold text-xs">
                  ⚠ Flag Issue / Need Cover
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (authLoading) {
    return <div className="min-h-screen bg-[#07111F] flex items-center justify-center text-yellow-400 font-semibold">Checking Rutland Sailing Club session...</div>;
  }

  // --- ROLE-ASSIGNED PIN LOGIN GATE ---
  if (!user) {
    return (
      <div className="min-h-screen bg-[#07111F] text-slate-100 flex items-center justify-center p-4 overflow-x-hidden">
        <div className="max-w-md w-full bg-[#0E1E36] border border-yellow-400/30 rounded-2xl p-6 shadow-2xl space-y-5">
          <div className="flex items-center gap-3">
            <RscFlagEmblem className="w-12 h-11" />
            <div>
              <h1 className="text-lg font-extrabold text-yellow-400">Rutland Sailing Club</h1>
              <p className="text-xs text-slate-300">LEPT — Race &amp; Safety Control</p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#091426] border border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Role-Assigned Operational Access</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Enter your assigned operational PIN. Your PIN automatically sets your permissions for RACI tasks, fleet readiness, and duty links.
            </p>
          </div>

          <form onSubmit={handlePinUnlock} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Assigned Role PIN</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  placeholder="Enter your role PIN"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="w-full bg-[#091426] border border-slate-700 rounded-xl pl-9 pr-3.5 py-2.5 text-white text-base sm:text-sm tracking-widest"
                />
              </div>
            </div>

            {pinError && <p className="text-xs text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-lg p-2.5">{pinError}</p>}

            <button type="submit" className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-extrabold text-sm shadow-lg">
              Sign In to LEPT Control
            </button>
          </form>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: 'home', label: 'Home', icon: Home, badge: unimportedConfirmedEvents.length || undefined },
    { id: 'dashboard', label: 'Weekend RACI & Tasks', icon: ClipboardCheck, badge: missingOfficials.length || undefined },
    { id: 'resources', label: 'Fleet & Site Readiness', icon: Anchor, badge: resourceWarnings.length || undefined },
    { id: 'duties', label: 'Duty Check-In Links', icon: Mail, badge: dutyRosters.length || undefined },
    { id: 'guide', label: 'OOD & Safety Pack', icon: BookOpen },
    { id: 'admin', label: 'Templates & Lists', icon: Settings },
  ];

  const launchpadCards = [
    {
      id: 'dashboard',
      title: 'Weekend RACI & Tasks',
      desc: 'Track pre-event milestones, named OOD/Coxswain/Beachmaster hurdles, and role-filtered deliverables.',
      icon: ClipboardCheck,
      accent: 'text-sky-400',
      stat: missingOfficials.length > 0 ? `${missingOfficials.length} Official Hurdles` : `${stats.pct}% Event Ready`,
    },
    {
      id: 'resources',
      title: 'Fleet & Site Readiness',
      desc: '3-Step Fleet Lifecycle: Set Up assets, maintain Green / Amber / Red status, and verify boat holds.',
      icon: Anchor,
      accent: 'text-emerald-400',
      stat: resourceWarnings.length > 0 ? `${resourceWarnings.length} Asset Alerts` : `${readyResourcesCount}/${resources.length} Green`,
    },
    {
      id: 'duties',
      title: 'Duty Check-In Links',
      desc: 'Send zero-login email links to weekend Race Officers, OODs, and Coxswains.',
      icon: Mail,
      accent: 'text-yellow-400',
      stat: `${dutyRosters.length} Rostered Officials`,
    },
    {
      id: 'guide',
      title: 'OOD & Safety Pack',
      desc: 'VHF Ch 37/M1/P1 comms, Safety on the Water v22.1 guardrails, and U15 rules.',
      icon: BookOpen,
      accent: 'text-indigo-400',
      stat: 'Safety & Comms',
    },
    {
      id: 'admin',
      title: 'Templates & Lists Admin',
      desc: 'Maintain master RACI checklists, operational roles, and coordinator guidance cards.',
      icon: Settings,
      accent: 'text-slate-300',
      stat: can.manageAdminTemplates ? 'Admin Unlocked' : 'View Templates',
    },
  ];

  const renderStatusBadge = (status) => {
    if (status === 'ready') return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">● Green — Ready</span>;
    if (status === 'restricted') return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">▲ Amber — Restricted</span>;
    return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">■ Red — Out of Service</span>;
  };

  return (
    <div className="min-h-screen bg-[#07111F] text-slate-100 font-sans pb-16 overflow-x-hidden">
      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-[#0B192C]/95 backdrop-blur border-b border-slate-800 shadow-lg">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          <button onClick={() => setActiveView('home')} className="flex items-center gap-3 text-left group min-w-0">
            <RscFlagEmblem className="w-11 h-10" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-xl font-extrabold tracking-tight text-yellow-400 group-hover:text-yellow-300 truncate">
                  Rutland Sailing Club
                </h1>
                <span className="hidden sm:inline-block text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-yellow-400/15 text-yellow-300 border border-yellow-400/30 shrink-0">
                  {APP_VERSION}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-yellow-200/90 truncate">
                LEPT — Race &amp; Safety Control
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="hidden md:flex items-center gap-1.5 bg-[#091426] border border-slate-700 rounded-xl px-3 py-1.5 text-xs"
              title={`Permissions: ${currentRoleInfo.badge}`}
            >
              <UserCheck className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
              <span className="text-slate-200 font-bold">{currentRoleInfo.label}</span>
            </div>

            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${dbStatus === 'live' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-rose-500/15 text-rose-300 border-rose-500/30'}`}>
              <Database className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{dbStatus === 'live' ? 'Live' : 'Offline'}</span>
            </div>

            <button onClick={handleLockPortal} className="p-2 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-300 hover:text-yellow-300" title="Sign Out / Switch Role PIN">
              <LogOut className="w-4 h-4" />
            </button>

            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden p-2 rounded-lg bg-slate-800/90 border border-slate-700 text-yellow-400 hover:bg-slate-700">
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* NAVIGATION BAR */}
        <nav className={`bg-[#091526] border-t border-slate-800/80 ${mobileMenuOpen ? 'block' : 'hidden md:block'}`}>
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-1.5 flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div className="flex flex-col md:flex-row md:items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => { setActiveView(item.id); setMobileMenuOpen(false); }}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs lg:text-sm font-semibold transition-all ${
                      isActive ? 'bg-yellow-400 text-slate-950 shadow-sm' : 'text-slate-300 hover:bg-slate-800/80 hover:text-yellow-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${isActive ? 'bg-slate-950 text-yellow-400' : 'bg-slate-800 text-slate-300'}`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pb-1.5 md:pb-0">
              <select value={currentEvent?.id || ''} onChange={(e) => setSelectedEventId(e.target.value)} className="bg-[#0E1E36] text-white border border-slate-700 rounded-lg px-3 py-1.5 text-base sm:text-xs font-semibold max-w-[260px]">
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>{ev.name}</option>
                ))}
              </select>
              {can.editRaci && (
                <button onClick={() => setShowNewEventForm(!showNewEventForm)} className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-yellow-400 border border-slate-700 text-xs font-bold flex items-center gap-1 shrink-0">
                  <Plus className="w-3.5 h-3.5" /> New Plan
                </button>
              )}
            </div>
          </div>
        </nav>
      </header>

      <main className="max-w-screen-2xl mx-auto px-4 sm:px-6 mt-5 space-y-5">
        {dbStatus === 'error' && (
          <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-sm flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Cloud Firestore Connection Issue</p>
              <p className="text-xs opacity-90 mt-0.5">{dbError}</p>
            </div>
          </div>
        )}

        {importToast && (
          <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{importToast}</span>
          </div>
        )}

        {/* CREATE NEW EVENT DELIVERY PLAN FORM */}
        {showNewEventForm && can.editRaci && (
          <form onSubmit={handleCreateEventFromTemplate} className="bg-[#0E1E36] border border-yellow-400/40 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-yellow-400">Create New Event Delivery Plan</h2>
              <button type="button" onClick={() => setShowNewEventForm(false)} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input required placeholder="Event Name & Dates" value={newEventName} onChange={(e) => setNewEventName(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white text-base sm:text-xs" />
              <input placeholder="Member Coordinator" value={newEventCoord} onChange={(e) => setNewEventCoord(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white text-base sm:text-xs" />
              <input placeholder="Officer of the Day (OOD)" value={newEventOod} onChange={(e) => setNewEventOod(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white text-base sm:text-xs" />
              <input placeholder="Beachmaster" value={newEventBeachmaster} onChange={(e) => setNewEventBeachmaster(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white text-base sm:text-xs" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-extrabold text-xs">
              Create Delivery Plan ({systemLists.masterTaskTemplates?.length || 0} Tasks)
            </button>
          </form>
        )}

        {/* =================================================================== */}
        {/* HOME LAUNCHPAD + CONFIRMED OPEN EVENTS HANDOVER BRIDGE              */}
        {/* =================================================================== */}
        {activeView === 'home' && (
          <div className="space-y-5">
            <div className="bg-gradient-to-r from-[#0E1E36] to-[#13294B] border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <span className="text-xs font-bold uppercase tracking-wider text-yellow-400">
                  Signed In • {currentRoleInfo.label}
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                  LEPT — Weekend Race &amp; Safety Control
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  Active Event: <strong className="text-yellow-300">{currentEvent?.name}</strong> • Scope: <strong className="text-emerald-300">{currentRoleInfo.badge}</strong>.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center shrink-0">
                <div className="bg-[#091426]/90 border border-slate-800 rounded-xl px-3.5 py-2">
                  <span className="text-lg sm:text-xl font-extrabold text-emerald-400 block">{stats.pct}%</span>
                  <span className="text-[11px] text-slate-400 font-semibold">Event Ready</span>
                </div>
                <div className="bg-[#091426]/90 border border-slate-800 rounded-xl px-3.5 py-2">
                  <span className="text-lg sm:text-xl font-extrabold text-sky-400 block">{eventAllocatedResources.length}</span>
                  <span className="text-[11px] text-slate-400 font-semibold">Assets Assigned</span>
                </div>
                <div className="bg-[#091426]/90 border border-slate-800 rounded-xl px-3.5 py-2">
                  <span className="text-lg sm:text-xl font-extrabold text-yellow-400 block">{dutyRosters.length}</span>
                  <span className="text-[11px] text-slate-400 font-semibold">Duty Links</span>
                </div>
              </div>
            </div>

            {unimportedConfirmedEvents.length > 0 && (
              <div className="bg-gradient-to-r from-emerald-950/50 to-[#0E1E36] border border-emerald-500/40 rounded-2xl p-5 shadow-xl space-y-3">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <Award className="w-4 h-4" /> New Ratified Open Events Ready for Weekend Delivery
                  </span>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Confirmed by the Full Sailing Committee in LEPT Planner — 1-click import carries over RO/OOD, Beachmaster hurdle, Lead Coxswain, Facilities plan, and locked boats.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {unimportedConfirmedEvents.map((cev) => {
                    const fa = cev.functionalAssignments || {};
                    const bmReq = typeof fa.beachmasterRequired === 'boolean' ? fa.beachmasterRequired : Number(cev.expectedBoats) >= 60;
                    return (
                      <div key={cev.id} className="bg-[#091426] border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3 text-xs">
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-yellow-400 uppercase block">{cev.proposedDates} • {cev.expectedBoats} Boats</span>
                          <h3 className="text-sm font-extrabold text-white">{cev.title}</h3>
                          <p className="text-slate-400">
                            Sponsor: <strong className="text-slate-200">{cev.memberCoordinator}</strong> • RO/OOD: <strong className="text-sky-300">{fa.assignedRoOrOod || 'TBC'}</strong> • Lead Cox: <strong className="text-emerald-300">{fa.leadCoxswain || 'TBC'}</strong>
                            {bmReq && <> • Beachmaster: <strong className="text-amber-300">{fa.assignedBeachmaster || 'TBC'}</strong></>}
                          </p>
                          {fa.facilitiesPlanNote && (
                            <p className="text-amber-200/90 italic">Facilities: {fa.facilitiesPlanNote}</p>
                          )}
                        </div>
                        <button
                          disabled={!can.editRaci}
                          onClick={() => handleImportConfirmedOpenEvent(cev)}
                          className="w-full py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow"
                        >
                          <DownloadCloud className="w-4 h-4" />
                          Import into Weekend Control &amp; Seed Duty Links
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {launchpadCards.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    onClick={() => setActiveView(card.id)}
                    className="bg-[#0E1E36] hover:bg-[#132746] border border-slate-800 hover:border-yellow-400/50 rounded-2xl p-5 text-left transition-all shadow-lg flex flex-col justify-between space-y-4 group min-w-0"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="p-2.5 rounded-xl bg-[#091426] border border-slate-800">
                          <Icon className={`w-5 h-5 ${card.accent}`} />
                        </div>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#091426] text-slate-300 border border-slate-800">
                          {card.stat}
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-white group-hover:text-yellow-300 transition">
                        {card.title}
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">{card.desc}</p>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-yellow-400 pt-1">
                      <span>Open {card.title}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* LEADERSHIP STRIP + HARD RACE-DAY OFFICIAL READINESS HURDLE          */}
        {/* =================================================================== */}
        {activeView !== 'home' && currentEvent && (
          <div className="bg-[#0E1E36] rounded-2xl border border-slate-800 p-4 shadow-lg space-y-3 min-w-0">
            {/* HARD RACE-DAY OFFICIAL BLOCKER ALERT */}
            {missingOfficials.length > 0 && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start sm:items-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
                  <span>
                    Pre-Event Official Hurdle (Readiness Capped at 90%): Named{' '}
                    <strong className="text-white underline">{missingOfficials.join(' & ')}</strong> must be assigned before the event happens.
                  </span>
                </div>
                {can.editLeaders && !editingLeaders && (
                  <button
                    type="button"
                    onClick={() => {
                      setLeaderForm({
                        coordinator: currentEvent.coordinator || '',
                        ood: currentEvent.ood || '',
                        beachmasterRequired: typeof currentEvent.beachmasterRequired === 'boolean' ? currentEvent.beachmasterRequired : Boolean(currentEvent.isLargeOrWinterEvent),
                        beachmaster: currentEvent.beachmaster || '',
                        leadCoxswain: currentEvent.leadCoxswain || '',
                        facilitiesPlanNote: currentEvent.facilitiesPlanNote || '',
                      });
                      setEditingLeaders(true);
                    }}
                    className="px-3 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-extrabold shrink-0"
                  >
                    Assign Officials Now
                  </button>
                )}
              </div>
            )}

            {editingLeaders && can.editLeaders ? (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Member Coordinator</label>
                    <input value={leaderForm.coordinator} onChange={(e) => setLeaderForm({ ...leaderForm, coordinator: e.target.value })} className="w-full bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white font-semibold text-base sm:text-xs" />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Officer of the Day (OOD) / RO *</label>
                    <input value={leaderForm.ood} onChange={(e) => setLeaderForm({ ...leaderForm, ood: e.target.value })} className="w-full bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white font-semibold text-base sm:text-xs" />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Lead DW Coxswain *</label>
                    <input value={leaderForm.leadCoxswain} onChange={(e) => setLeaderForm({ ...leaderForm, leadCoxswain: e.target.value })} className="w-full bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white font-semibold text-base sm:text-xs" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-400">Beachmaster</label>
                      <label className="inline-flex items-center gap-1 text-[11px] text-amber-300 font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={leaderForm.beachmasterRequired}
                          onChange={(e) => setLeaderForm({ ...leaderForm, beachmasterRequired: e.target.checked })}
                        />
                        Required
                      </label>
                    </div>
                    <input
                      disabled={!leaderForm.beachmasterRequired}
                      placeholder={leaderForm.beachmasterRequired ? 'Enter Beachmaster name' : 'Not Required'}
                      value={leaderForm.beachmasterRequired ? leaderForm.beachmaster : 'Not Required'}
                      onChange={(e) => setLeaderForm({ ...leaderForm, beachmaster: e.target.value })}
                      className="w-full bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white font-semibold text-base sm:text-xs disabled:opacity-50"
                    />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 items-end">
                  <div className="flex-1 w-full">
                    <label className="block text-slate-400 mb-1">Facilities &amp; Galley Plan Note</label>
                    <input value={leaderForm.facilitiesPlanNote} onChange={(e) => setLeaderForm({ ...leaderForm, facilitiesPlanNote: e.target.value })} className="w-full bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white text-base sm:text-xs" />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={handleSaveLeaders} className="py-2 px-4 rounded-lg bg-emerald-500 text-slate-950 font-bold flex items-center gap-1"><Save className="w-3.5 h-3.5" /> Save</button>
                    <button onClick={() => setEditingLeaders(false)} className="py-2 px-3 rounded-lg bg-slate-800 text-slate-300 font-semibold">Cancel</button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs items-center">
                  <div>
                    <span className="text-slate-400 block uppercase font-semibold">Member Coordinator</span>
                    <span className="text-sm font-bold text-white">{currentEvent.coordinator}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block uppercase font-semibold">Officer of the Day / RO</span>
                    <span className={`text-sm font-bold flex items-center gap-1 ${isOfficialUnassigned(currentEvent.ood) ? 'text-rose-400' : 'text-sky-400'}`}>
                      <ShieldCheck className="w-4 h-4 shrink-0" /> {currentEvent.ood || 'TBC'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block uppercase font-semibold">Lead DW Coxswain</span>
                    <span className={`text-sm font-bold flex items-center gap-1 ${isOfficialUnassigned(currentEvent.leadCoxswain) ? 'text-rose-400' : 'text-emerald-400'}`}>
                      <LifeBuoy className="w-4 h-4 shrink-0" /> {currentEvent.leadCoxswain || 'TBC'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block uppercase font-semibold">Beachmaster</span>
                    <span className={`text-sm font-bold flex items-center gap-1 ${
                      (typeof currentEvent.beachmasterRequired === 'boolean' ? currentEvent.beachmasterRequired : Boolean(currentEvent.isLargeOrWinterEvent)) && isOfficialUnassigned(currentEvent.beachmaster)
                        ? 'text-rose-400'
                        : 'text-amber-300'
                    }`}>
                      <Waves className="w-4 h-4 text-amber-400 shrink-0" /> {currentEvent.beachmaster || 'TBC'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1">
                      <span className="text-slate-400 block uppercase font-semibold">Readiness ({stats.done}/{stats.total})</span>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex-1 bg-slate-800 h-2.5 rounded-full overflow-hidden">
                          <div className={`h-2.5 transition-all ${missingOfficials.length > 0 ? 'bg-amber-400' : 'bg-emerald-500'}`} style={{ width: `${stats.pct}%` }} />
                        </div>
                        <span className={`text-sm font-extrabold ${missingOfficials.length > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>{stats.pct}%</span>
                      </div>
                    </div>
                    {can.editLeaders && (
                      <button
                        onClick={() => {
                          setLeaderForm({
                            coordinator: currentEvent.coordinator || '',
                            ood: currentEvent.ood || '',
                            beachmasterRequired: typeof currentEvent.beachmasterRequired === 'boolean' ? currentEvent.beachmasterRequired : Boolean(currentEvent.isLargeOrWinterEvent),
                            beachmaster: currentEvent.beachmaster || '',
                            leadCoxswain: currentEvent.leadCoxswain || '',
                            facilitiesPlanNote: currentEvent.facilitiesPlanNote || '',
                          });
                          setEditingLeaders(true);
                        }}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-yellow-400"
                        title="Edit Event Command Team"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {currentEvent.facilitiesPlanNote && (
                  <div className="px-3 py-2 rounded-xl bg-[#091426] border border-slate-800/90 text-xs text-amber-200 flex items-center gap-2">
                    <Utensils className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span><strong>Facilities &amp; Galley Handover Plan:</strong> {currentEvent.facilitiesPlanNote}</span>
                  </div>
                )}
              </>
            )}

            <div className="pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-slate-400 uppercase mr-1 flex items-center gap-1">
                  <Anchor className="w-3.5 h-3.5 text-yellow-400" /> Allocated Fleet &amp; Facilities:
                </span>
                {eventAllocatedResources.length === 0 ? (
                  <span className="text-slate-500 italic">No assets assigned yet</span>
                ) : (
                  eventAllocatedResources.map((res) => (
                    <span
                      key={res.id}
                      className={`px-2.5 py-0.5 rounded-full font-semibold border ${
                        res.status === 'ready' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : res.status === 'restricted' ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      }`}
                    >
                      {res.name}
                    </span>
                  ))
                )}
              </div>
              <button onClick={() => setActiveView('resources')} className="text-yellow-400 hover:underline font-bold">
                Manage Fleet &amp; Readiness →
              </button>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* WEEKEND RACI & TASKS                                                */}
        {/* =================================================================== */}
        {activeView === 'dashboard' && currentEvent && (
          <div className="space-y-4">
            <div className="bg-[#0E1E36] p-4 rounded-2xl border border-slate-800 shadow-lg space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-400 mr-1">Filter by Role:</span>
                  {['All Roles', ...(systemLists.roles || [])].map((role) => (
                    <button
                      key={role}
                      onClick={() => setSelectedRole(role)}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold transition ${
                        selectedRole === role ? 'bg-yellow-400 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>

                {can.editRaci && (
                  <button onClick={handleSyncMissingTemplateTasks} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-sky-300 border border-slate-700">
                    <RefreshCw className="w-3.5 h-3.5" /> Sync Master Template
                  </button>
                )}
              </div>

              {can.editRaci && (
                <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-800">
                  <input type="text" placeholder="Add RJ checklist item or event deliverable..." value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} className="flex-1 bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-base sm:text-xs text-white" />
                  <select value={newTaskPhase} onChange={(e) => setNewTaskPhase(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-2.5 py-2 text-base sm:text-xs text-white">
                    {(systemLists.phases || []).map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <select value={newTaskRole} onChange={(e) => setNewTaskRole(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-2.5 py-2 text-base sm:text-xs text-white">
                    {(systemLists.roles || []).map((r) => <option key={r} value={r}>R: {r}</option>)}
                  </select>
                  <button type="submit" className="bg-yellow-400 hover:bg-yellow-300 text-slate-950 px-4 py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1">
                    <Plus className="w-3.5 h-3.5" /> Add Task
                  </button>
                </form>
              )}
            </div>

            <div className="bg-[#0E1E36] rounded-2xl border border-slate-800 shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#091426] border-b border-slate-800 text-xs uppercase text-slate-400">
                      <th className="py-3 px-4">Status (Tap to Cycle)</th>
                      <th className="py-3 px-4">Phase &amp; Deliverable</th>
                      <th className="py-3 px-3">R (Responsible)</th>
                      <th className="py-3 px-3">A (Accountable)</th>
                      <th className="py-3 px-3">C / I</th>
                      <th className="py-3 px-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {filteredTasks.map((task) => (
                      <tr key={task.id} className="hover:bg-slate-800/40">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <button
                            disabled={!can.editRaci}
                            onClick={() => cycleTaskStatus(task.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border disabled:cursor-not-allowed ${
                              task.status === 'done' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : task.status === 'in-progress' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            {task.status === 'done' && <CheckCircle2 className="w-3.5 h-3.5" />}
                            {task.status === 'in-progress' && <Clock className="w-3.5 h-3.5" />}
                            {task.status === 'todo' && <AlertCircle className="w-3.5 h-3.5" />}
                            {task.status === 'done' ? 'Complete' : task.status === 'in-progress' ? 'In Progress' : 'To Do'}
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-[11px] font-bold uppercase text-yellow-400 block">{task.phase}</span>
                          <span className={`font-semibold ${task.status === 'done' ? 'line-through text-slate-500' : 'text-slate-100'}`}>{task.title}</span>
                          {task.blocker && task.status !== 'done' && <span className="mt-1 block text-xs text-rose-400 font-medium">⚠ {task.blocker}</span>}
                        </td>
                        <td className="py-3 px-3"><span className="px-2 py-1 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 font-bold text-xs">{task.R}</span></td>
                        <td className="py-3 px-3"><span className="px-2 py-1 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 font-bold text-xs">{task.A}</span></td>
                        <td className="py-3 px-3 text-xs text-slate-400">
                          <div><strong className="text-slate-300">C:</strong> {task.C}</div>
                          <div><strong className="text-slate-300">I:</strong> {task.I}</div>
                        </td>
                        <td className="py-3 px-3 text-right">
                          {can.editRaci && (
                            <button onClick={() => handleDeleteTask(task.id)} className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* FLEET & SITE READINESS (WITH 3-STEP FLEET LIFECYCLE GUIDED STRIP)    */}
        {/* =================================================================== */}
        {activeView === 'resources' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white">Fleet &amp; Site Readiness Board</h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Live Green / Amber / Red status board synced with LEPT Planner.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setShowAddAssetBar(!showAddAssetBar)}
                className="bg-[#0E1E36] hover:bg-[#132746] border border-slate-800 hover:border-yellow-400/50 rounded-xl p-3.5 text-left flex items-center justify-between gap-3 transition"
              >
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-yellow-400 block">
                    Step 1 • Set Up Fleet &amp; Spaces
                  </span>
                  <span className="text-xs font-bold text-white mt-0.5 block">
                    {resources.length} Club Assets Registered {can.editFleet ? '(+ Add Asset)' : ''}
                  </span>
                </div>
                <Plus className="w-4 h-4 text-yellow-400 shrink-0" />
              </button>

              <div className="bg-[#0E1E36] border border-emerald-500/40 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 block">
                    Step 2 • Maintain Live Readiness (Active)
                  </span>
                  <span className="text-xs font-bold text-white mt-0.5 block">
                    {readyResourcesCount} Green • {unavailableResourcesCount} Amber/Red
                  </span>
                </div>
                <Wrench className="w-4 h-4 text-emerald-400 shrink-0" />
              </div>

              <div className="bg-[#0E1E36] border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-400 block">
                    Step 3 • Event Boat Allocations
                  </span>
                  <span className="text-xs font-bold text-white mt-0.5 block">
                    {eventAllocatedResources.length} Assets Held for Active Event
                  </span>
                </div>
                <Anchor className="w-4 h-4 text-sky-400 shrink-0" />
              </div>
            </div>

            {showAddAssetBar && can.editFleet && (
              <form onSubmit={handleAddResource} className="bg-[#0E1E36] border border-yellow-400/40 rounded-2xl p-4 flex flex-col sm:flex-row gap-2 items-center text-xs shadow-lg">
                <span className="font-bold text-yellow-400 whitespace-nowrap">+ Add Club Asset / Space:</span>
                <input required placeholder="Asset name (e.g. Safety RIB 5, Training Room)" value={newResName} onChange={(e) => setNewResName(e.target.value)} className="flex-1 w-full bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white text-base sm:text-xs" />
                <select value={newResCategory} onChange={(e) => setNewResCategory(e.target.value)} className="w-full sm:w-auto bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white text-base sm:text-xs">
                  <option value="On-Water Fleet">On-Water Fleet</option>
                  <option value="Club Training Fleet">Club Training Fleet</option>
                  <option value="Ashore & Facilities">Ashore &amp; Facilities</option>
                </select>
                <select value={newResOwner} onChange={(e) => setNewResOwner(e.target.value)} className="w-full sm:w-auto bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white text-base sm:text-xs">
                  {(systemLists.roles || []).map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                <button type="submit" className="w-full sm:w-auto px-4 py-2 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-extrabold">Save Asset</button>
              </form>
            )}

            {resourceWarnings.length > 0 && (
              <div className="p-4 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-200 text-xs space-y-1">
                <p className="font-bold flex items-center gap-1.5 text-amber-300"><Wrench className="w-4 h-4" /> Attention Required on Allocated Assets:</p>
                {resourceWarnings.map((w) => (
                  <p key={w.id}>• <strong>{w.name}</strong> ({w.status.toUpperCase()}): {w.note || 'Check with Bosun/Facilities'}</p>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {resources.map((res) => {
                const isAllocated = (currentEvent?.allocatedResourceIds || []).includes(res.id);
                const editable = canEditResource(res);
                return (
                  <div key={res.id} className={`bg-[#0E1E36] rounded-2xl border p-4 space-y-3 shadow-lg min-w-0 ${res.status === 'out-of-service' ? 'border-rose-500/50' : res.status === 'restricted' ? 'border-amber-500/40' : 'border-slate-800'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase text-slate-400 block">{res.category} • {res.ownerRole}</span>
                        <h3 className="text-sm font-extrabold text-white mt-0.5">{res.name}</h3>
                      </div>
                      {can.editFleet && (
                        <button onClick={() => handleDeleteResource(res.id)} className="text-slate-600 hover:text-rose-400 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {renderStatusBadge(res.status)}
                      <button
                        disabled={!can.editFleet}
                        onClick={() => handleToggleEventResource(res.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition disabled:opacity-40 disabled:cursor-not-allowed ${
                          isAllocated ? 'bg-yellow-400 text-slate-950 border-yellow-300' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                        }`}
                      >
                        {isAllocated ? '✓ Assigned to Event' : '+ Assign to Event'}
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      <button disabled={!editable} onClick={() => handleSetResourceStatus(res, 'ready')} className={`py-1.5 rounded-lg text-[11px] font-bold border disabled:opacity-40 disabled:cursor-not-allowed ${res.status === 'ready' ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-[#091426] text-slate-400 border-slate-800 hover:text-emerald-300'}`}>Green</button>
                      <button disabled={!editable} onClick={() => handleSetResourceStatus(res, 'restricted')} className={`py-1.5 rounded-lg text-[11px] font-bold border disabled:opacity-40 disabled:cursor-not-allowed ${res.status === 'restricted' ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-[#091426] text-slate-400 border-slate-800 hover:text-amber-300'}`}>Amber</button>
                      <button disabled={!editable} onClick={() => handleSetResourceStatus(res, 'out-of-service')} className={`py-1.5 rounded-lg text-[11px] font-bold border disabled:opacity-40 disabled:cursor-not-allowed ${res.status === 'out-of-service' ? 'bg-rose-500 text-white border-rose-400' : 'bg-[#091426] text-slate-400 border-slate-800 hover:text-rose-300'}`}>Red (OOS)</button>
                    </div>

                    {editingNoteId === res.id && editable ? (
                      <div className="flex gap-1.5 pt-1">
                        <input value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder="Enter readiness / defect note..." className="flex-1 bg-[#091426] border border-slate-700 rounded-lg px-2.5 py-1.5 text-base sm:text-xs text-white" />
                        <button onClick={() => handleSaveResourceNote(res)} className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs">Save</button>
                      </div>
                    ) : (
                      <div
                        onClick={() => { if (!editable) return; setEditingNoteId(res.id); setNoteDraft(res.note || ''); }}
                        className="p-2.5 rounded-lg bg-[#091426] border border-slate-800/90 text-xs text-slate-300 cursor-pointer hover:border-slate-600 flex items-center justify-between gap-2"
                      >
                        <span>{res.note || 'Tap to add readiness/defect note...'}</span>
                        {editable && <Edit3 className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* DUTY CHECK-IN LINKS                                                 */}
        {/* =================================================================== */}
        {activeView === 'duties' && (
          <div className="space-y-5">
            <div className="bg-gradient-to-r from-[#0E1E36] to-[#13294B] border border-yellow-400/30 rounded-2xl p-5 shadow-lg">
              <span className="text-xs font-bold uppercase tracking-wider text-yellow-400">Zero-Login Weekend Official Check-Ins</span>
              <h2 className="text-xl font-bold text-white mt-0.5">Weekend Duty Roster &amp; One-Click Email Links</h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Send rostered Race Officers, OODs, and Coxswains a tokenized mobile link—they tap once from their email to confirm duty or flag boat readiness without a PIN.
              </p>
            </div>

            {can.manageDuties && (
              <form onSubmit={handleAddDutySlot} className="bg-[#0E1E36] border border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 text-xs">
                <input required placeholder="Date (e.g. 17–18 Apr 2027)" value={newDutyDate} onChange={(e) => setNewDutyDate(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white text-base sm:text-xs" />
                <select value={newDutySession} onChange={(e) => setNewDutySession(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-2.5 py-2 text-white text-base sm:text-xs">
                  <option value="All Day">All Day</option>
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                </select>
                <input required placeholder="Duty Role" value={newDutyRole} onChange={(e) => setNewDutyRole(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white text-base sm:text-xs" />
                <input required placeholder="Volunteer Name" value={newDutyName} onChange={(e) => setNewDutyName(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white text-base sm:text-xs" />
                <input placeholder="Volunteer Email" value={newDutyEmail} onChange={(e) => setNewDutyEmail(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-white text-base sm:text-xs" />
                <button type="submit" className="bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-extrabold rounded-lg px-3 py-2">+ Add Duty Slot</button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dutyRosters.map((duty) => {
                const actionUrl = buildDutyActionUrl(duty);
                const mailSubject = encodeURIComponent(`Rutland SC Weekend Duty Briefing: ${duty.eventName} (${duty.date})`);
                const mailBody = encodeURIComponent(`Hi ${duty.volunteerName},\n\nThank you for covering ${duty.dutyRole} for ${duty.eventName} on ${duty.date} (${duty.session}).\n\nPlease tap your personal 1-click check-in link below (no login or PIN required) to confirm your duty and boat readiness:\n${actionUrl}\n\nVHF Net: Ch 37 / M1 / P1 (Rutland 1)\nRutland Sailing Club`);

                return (
                  <div key={duty.id} className="bg-[#0E1E36] border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase text-yellow-400 block">{duty.date} ({duty.session}) • {duty.dutyRole}</span>
                        <h3 className="text-base font-extrabold text-white">{duty.volunteerName}</h3>
                        <p className="text-xs text-slate-400">{duty.eventName}</p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase border ${
                          duty.dutyStatus === 'confirmed' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : duty.dutyStatus === 'afloat-live' ? 'bg-sky-500/20 text-sky-300 border-sky-500/40' : duty.dutyStatus === 'cover-needed' ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        }`}>
                          {duty.dutyStatus || 'pending'}
                        </span>
                        {can.manageDuties && (
                          <button onClick={() => handleDeleteDutySlot(duty.id)} className="p-1 text-slate-500 hover:text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                        )}
                      </div>
                    </div>

                    {duty.lastUpdatedNote && <p className="text-xs text-emerald-300 bg-[#091426] border border-slate-800 rounded-lg px-3 py-1.5">Update: {duty.lastUpdatedNote}</p>}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <a href={`mailto:${duty.email || ''}?subject=${mailSubject}&body=${mailBody}`} className="flex-1 py-2 px-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5">
                        <Mail className="w-3.5 h-3.5" /> Send Briefing Email
                      </a>
                      <button type="button" onClick={() => handleCopyDutyLink(duty)} className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs flex items-center gap-1.5">
                        {copiedDutyId === duty.id ? <><Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!</> : <><Copy className="w-3.5 h-3.5 text-yellow-400" /> Copy Link</>}
                      </button>
                      <a href={actionUrl} target="_blank" rel="noreferrer" className="py-2 px-2.5 rounded-xl bg-[#091426] hover:bg-slate-800 text-sky-300 border border-slate-700 text-xs font-bold flex items-center gap-1">
                        <Link2 className="w-3.5 h-3.5" /> Test
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* OOD & SAFETY PACK                                                   */}
        {/* =================================================================== */}
        {activeView === 'guide' && (
          <div className="space-y-5">
            <div className="bg-gradient-to-r from-[#0E1E36] to-[#13294B] border border-yellow-400/30 rounded-2xl p-5 shadow-lg grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="flex items-start gap-2.5">
                <Radio className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-yellow-300 uppercase">Club Comms &amp; VHF Net</p>
                  <p className="text-slate-200 mt-0.5">VHF Channel <strong>37 / M1 / P1</strong> (Callsign: <strong>Rutland 1</strong>)</p>
                  <p className="text-slate-400">Club Office: 01780 720 292</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <LifeBuoy className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-emerald-300 uppercase">Safety on the Water (v22.1)</p>
                  <p className="text-slate-200 mt-0.5">Coxswains provide a <strong>safety facility, NOT rescue cover</strong>.</p>
                  <p className="text-slate-400">Buoyancy aids compulsory afloat &amp; on pontoons.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-sky-300 uppercase">Safeguarding &amp; U15 Rule</p>
                  <p className="text-slate-200 mt-0.5">Juniors aged <strong>15 &amp; under</strong> must have a parent/guardian on site &amp; afloat.</p>
                  <p className="text-slate-400">Welfare: welfare@rutlandsailingclub.co.uk</p>
                </div>
              </div>
            </div>

            <div className="bg-[#0E1E36] rounded-2xl border border-slate-800 p-6 shadow-lg space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-yellow-400" />
                  <div>
                    <h2 className="text-lg font-bold text-white">Member Coordinator &amp; OOD Playbook</h2>
                    <p className="text-xs text-slate-400">Editable via the Templates &amp; Lists tab.</p>
                  </div>
                </div>
                {can.manageAdminTemplates && (
                  <button onClick={() => setActiveView('admin')} className="text-xs font-bold text-yellow-400 hover:underline">Edit Playbook →</button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(systemLists.coordinatorPack || []).map((item, idx) => (
                  <div key={item.id || idx} className="p-4 rounded-xl bg-[#091426] border border-slate-800">
                    <h3 className="text-sm font-bold text-yellow-400 mb-1">{item.step}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TEMPLATES & LISTS ADMIN                                             */}
        {/* =================================================================== */}
        {activeView === 'admin' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-white">Templates &amp; Lists Admin</h2>
              <p className="text-xs sm:text-sm text-slate-400">Maintain operational roles, master RACI/RJ checklist templates, and coordinator playbook items.</p>
            </div>

            <div className="bg-[#0E1E36] border border-slate-800 rounded-2xl p-5 space-y-4">
              <h3 className="text-base font-bold text-yellow-400">1. Operational Roles List</h3>
              <div className="flex flex-wrap gap-2">
                {(systemLists.roles || []).map((role) => (
                  <span key={role} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#091426] border border-slate-700 text-xs font-semibold text-slate-200">
                    {role}
                    {can.manageAdminTemplates && (
                      <button onClick={() => handleRemoveRole(role)} className="text-slate-500 hover:text-rose-400"><X className="w-3.5 h-3.5" /></button>
                    )}
                  </span>
                ))}
              </div>
              {can.manageAdminTemplates && (
                <form onSubmit={handleAddRole} className="flex gap-2 max-w-md">
                  <input placeholder="New role title" value={newRoleName} onChange={(e) => setNewRoleName(e.target.value)} className="flex-1 bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-base sm:text-xs text-white" />
                  <button type="submit" className="px-4 py-2 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-bold text-xs">Add Role</button>
                </form>
              )}
            </div>

            <div className="bg-[#0E1E36] border border-slate-800 rounded-2xl p-5 space-y-4">
              <h3 className="text-base font-bold text-sky-400">2. Master RACI &amp; RJ Pre-Event Checklist Template</h3>
              <div className="space-y-2">
                {(systemLists.masterTaskTemplates || []).map((tpl) => (
                  <div key={tpl.id} className="p-3 rounded-xl bg-[#091426] border border-slate-800 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="text-[11px] font-bold text-yellow-400 uppercase block">{tpl.phase} • R: {tpl.R} • A: {tpl.A}</span>
                      <span className="text-slate-200 font-medium">{tpl.title}</span>
                    </div>
                    {can.manageAdminTemplates && (
                      <button onClick={() => handleRemoveTemplateTask(tpl.id)} className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 shrink-0"><Trash2 className="w-4 h-4" /></button>
                    )}
                  </div>
                ))}
              </div>

              {can.manageAdminTemplates && (
                <form onSubmit={handleAddTemplateTask} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 pt-2 border-t border-slate-800 text-xs">
                  <input required placeholder="New master checklist item..." value={newTemplateTitle} onChange={(e) => setNewTemplateTitle(e.target.value)} className="lg:col-span-2 bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-base sm:text-xs text-white" />
                  <select value={newTemplatePhase} onChange={(e) => setNewTemplatePhase(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-2.5 py-2 text-base sm:text-xs text-white">
                    {(systemLists.phases || []).map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <select value={newTemplateR} onChange={(e) => setNewTemplateR(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-2.5 py-2 text-base sm:text-xs text-white">
                    {(systemLists.roles || []).map((r) => <option key={r} value={r}>R: {r}</option>)}
                  </select>
                  <button type="submit" className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg px-3 py-2">+ Add to Template</button>
                </form>
              )}
            </div>

            <div className="bg-[#0E1E36] border border-slate-800 rounded-2xl p-5 space-y-4">
              <h3 className="text-base font-bold text-emerald-400">3. Coordinator &amp; Safety Pack Cards</h3>
              <div className="space-y-2">
                {(systemLists.coordinatorPack || []).map((cp) => (
                  <div key={cp.id} className="p-3 rounded-xl bg-[#091426] border border-slate-800 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <p className="font-bold text-yellow-400">{cp.step}</p>
                      <p className="text-slate-300 mt-0.5">{cp.detail}</p>
                    </div>
                    {can.manageAdminTemplates && (
                      <button onClick={() => handleRemovePackItem(cp.id)} className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 shrink-0"><Trash2 className="w-4 h-4" /></button>
                    )}
                  </div>
                ))}
              </div>
              {can.manageAdminTemplates && (
                <form onSubmit={handleAddPackItem} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-xs">
                  <input required placeholder="Card Heading" value={newPackStep} onChange={(e) => setNewPackStep(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-base sm:text-xs text-white" />
                  <input required placeholder="Guidance / Policy detail..." value={newPackDetail} onChange={(e) => setNewPackDetail(e.target.value)} className="bg-[#091426] border border-slate-700 rounded-lg px-3 py-2 text-base sm:text-xs text-white" />
                  <button type="submit" className="bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-bold rounded-lg px-3 py-2">+ Add Guidance Card</button>
                </form>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
