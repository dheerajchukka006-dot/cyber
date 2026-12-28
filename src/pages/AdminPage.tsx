import { useCallback, useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext.tsx';
import { OperationType, db, handleFirestoreError, makeSafeDocId, uploadStorageFile } from '../lib/firebase.ts';
import type {
  AnnouncementRecord,
  CustomCourseRecord,
  Difficulty,
  RouteKey,
  UserProfileRecord,
} from '../../shared/types.ts';
import { AdminYouTubePanel } from '../components/AdminYouTubePanel.tsx';

interface ContactRow {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: 'open' | 'resolved';
}

interface AuditRow {
  id: string;
  actorEmail: string;
  action: string;
  target: string;
  details: string;
  createdAtIso?: string;
}

type AdminTab = 'overview' | 'users' | 'courses' | 'youtube' | 'announcements' | 'inquiries' | 'audit' | 'settings';

export function AdminPage({
  onNavigate,
  onSeedYouTubeCatalog,
  onYouTubeLibraryChanged,
}: {
  onNavigate: (route: RouteKey) => void;
  onSeedYouTubeCatalog: () => Promise<{ channelsCount: number; videosCount: number }>;
  onYouTubeLibraryChanged: () => Promise<void>;
}) {
  const { user, isAdmin } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [users, setUsers] = useState<UserProfileRecord[]>([]);
  const [adminIds, setAdminIds] = useState<Set<string>>(new Set());
  const [courses, setCourses] = useState<CustomCourseRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [inquiries, setInquiries] = useState<ContactRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(false);

  // New Course form
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cCategory, setCCategory] = useState('Security Operations');
  const [cDifficulty, setCDifficulty] = useState<Difficulty>('intermediate');
  const [cHours, setCHours] = useState(12);
  const [cInstructor, setCInstructor] = useState('');

  // New Announcement form
  const [aTitle, setATitle] = useState('');
  const [aBody, setABody] = useState('');
  const [aCategory, setACategory] = useState<AnnouncementRecord['category']>('curriculum');

  // Platform Settings
  const [siteNotice, setSiteNotice] = useState('');
  const [defaultPassPct, setDefaultPassPct] = useState(70);
  const [enrollmentsOpen, setEnrollmentsOpen] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const writeAudit = useCallback(
    async (action: string, target: string, details: string) => {
      if (!user?.email) return;
      try {
        await addDoc(collection(db, 'auditLogs'), {
          actorId: user.uid,
          actorEmail: user.email,
          action: action.slice(0, 80),
          target: target.slice(0, 140),
          details: details.slice(0, 500),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'auditLogs');
      }
    },
    [user],
  );

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [uSnap, admSnap, cSnap, aSnap, iSnap, logSnap, sSnap] = await Promise.all([
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'admins')),
        getDocs(collection(db, 'courses')),
        getDocs(collection(db, 'announcements')),
        getDocs(collection(db, 'contactMessages')),
        getDocs(collection(db, 'auditLogs')),
        getDocs(collection(db, 'platformSettings')),
      ]);

      setUsers(uSnap.docs.slice(0, 100).map((d) => d.data() as UserProfileRecord));
      setAdminIds(new Set(admSnap.docs.map((d) => d.id)));
      setCourses(cSnap.docs.map((d) => ({ ...(d.data() as CustomCourseRecord), id: d.id })));
      setAnnouncements(aSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementRecord, 'id'>) })));
      setInquiries(iSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactRow, 'id'>) })));
      setAuditLogs(
        logSnap.docs.slice(0, 100).map((d) => {
          const raw = d.data();
          const ts = raw.createdAt?.toDate ? raw.createdAt.toDate().toISOString() : undefined;
          return {
            id: d.id,
            actorEmail: String(raw.actorEmail || ''),
            action: String(raw.action || ''),
            target: String(raw.target || ''),
            details: String(raw.details || ''),
            createdAtIso: ts,
          };
        }),
      );
      if (!sSnap.empty) {
        const s = sSnap.docs[0].data();
        setSiteNotice(String(s.siteNotice || ''));
        setDefaultPassPct(Number(s.defaultPassPercentage || 70));
        setEnrollmentsOpen(Boolean(s.enrollmentsOpen ?? true));
      }
      // Keep limit reference active
      void limit;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'adminConsole');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  if (!user || !isAdmin) {
    return (
      <div className="pt-32 pb-24 text-center px-6">
        <h1 className="font-display text-3xl text-[#F2EBDD] mb-3">Administrator access required</h1>
        <p className="text-sm text-[#B8B0A3] mb-6">
          Only verified accounts listed in the authoritative role registry can enter this console.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="btn-champagne px-6 py-2.5 text-xs font-semibold cursor-pointer"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const handleToggleDisable = async (u: UserProfileRecord) => {
    try {
      await updateDoc(doc(db, 'users', u.uid), {
        disabled: !u.disabled,
        updatedAt: serverTimestamp(),
      });
      await writeAudit('user.status_changed', u.email, `Set disabled=${String(!u.disabled)}`);
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${u.uid}`);
    }
  };

  const handleToggleAdmin = async (u: UserProfileRecord) => {
    if (u.uid === user.uid) return;
    try {
      if (adminIds.has(u.uid)) {
        await deleteDoc(doc(db, 'admins', u.uid));
        await writeAudit('role.revoked', u.email, 'Revoked administrator role.');
      } else {
        await setDoc(doc(db, 'admins', u.uid), {
          uid: u.uid,
          email: u.email,
          role: 'administrator',
          grantedBy: user.uid,
          createdAt: serverTimestamp(),
        });
        await writeAudit('role.granted', u.email, 'Granted administrator role.');
      }
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${u.uid}`);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cTitle.trim() || !cDesc.trim() || !cInstructor.trim()) return;
    const id = makeSafeDocId('custom', cTitle.toLowerCase().slice(0, 28), String(Date.now()).slice(-5));
    try {
      await setDoc(doc(db, 'courses', id), {
        id,
        title: cTitle.trim().slice(0, 140),
        description: cDesc.trim().slice(0, 1200),
        category: cCategory.trim().slice(0, 80),
        difficulty: cDifficulty,
        durationHours: Math.max(1, Math.min(500, Number(cHours))),
        instructor: cInstructor.trim().slice(0, 100),
        published: true,
        authorId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAudit('course.created', id, `Published course: ${cTitle.trim()}`);
      setCTitle('');
      setCDesc('');
      setCInstructor('');
      setNotice('Course published cleanly.');
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `courses/${id}`);
    }
  };

  const handleToggleCoursePublish = async (course: CustomCourseRecord) => {
    try {
      await updateDoc(doc(db, 'courses', course.id), {
        published: !course.published,
        updatedAt: serverTimestamp(),
      });
      await writeAudit('course.visibility', course.id, `Set published=${String(!course.published)}`);
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `courses/${course.id}`);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aTitle.trim() || !aBody.trim()) return;
    try {
      const ref = await addDoc(collection(db, 'announcements'), {
        title: aTitle.trim().slice(0, 140),
        body: aBody.trim().slice(0, 1200),
        category: aCategory,
        published: true,
        authorId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAudit('announcement.created', ref.id, aTitle.trim());
      setATitle('');
      setABody('');
      setNotice('Announcement published.');
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'announcements');
    }
  };

  const handleResolveInquiry = async (row: ContactRow) => {
    const nextStatus = row.status === 'open' ? 'resolved' : 'open';
    try {
      await updateDoc(doc(db, 'contactMessages', row.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await writeAudit('inquiry.updated', row.email, `Marked inquiry ${nextStatus}.`);
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `contactMessages/${row.id}`);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await setDoc(doc(db, 'platformSettings', 'global'), {
        key: 'global',
        siteNotice: siteNotice.trim().slice(0, 240),
        defaultPassPercentage: Math.max(40, Math.min(95, Number(defaultPassPct))),
        enrollmentsOpen,
        published: true,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      await writeAudit('settings.updated', 'global', `Default pass ${defaultPassPct}%, enrollments=${String(enrollmentsOpen)}`);
      setNotice('Platform settings saved.');
      await loadAll();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'platformSettings/global');
    }
  };

  return (
    <div className="pt-24 pb-24 bg-[#101010] text-[#F2EBDD] min-h-screen">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[#F2EBDD]/10 mb-8">
          <div>
            <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-2">Administration Centre</p>
            <h1 className="font-display text-4xl font-medium">Platform Governance & Operations</h1>
          </div>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="px-4 py-2 text-xs border border-[#F2EBDD]/20 hover:border-[#C7A875] cursor-pointer"
          >
            {loading ? 'Refreshing...' : 'Refresh Data'}
          </button>
        </div>

        {notice ? <p className="mb-6 text-xs text-[#C7A875]">{notice}</p> : null}

        <div className="flex flex-wrap gap-1 border-b border-[#F2EBDD]/10 mb-8">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'users', label: `Users (${users.length})` },
              { id: 'courses', label: `Courses (${courses.length})` },
              { id: 'youtube', label: 'YouTube Hub' },
              { id: 'announcements', label: `Announcements (${announcements.length})` },
              { id: 'inquiries', label: `Inquiries (${inquiries.length})` },
              { id: 'audit', label: `Audit Logs (${auditLogs.length})` },
              { id: 'settings', label: 'Settings' },
            ] as { id: AdminTab; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setNotice(null);
              }}
              className={`px-4 py-3 text-xs whitespace-nowrap transition-colors cursor-pointer ${
                tab === item.id
                  ? 'border-b-2 border-[#C7A875] text-[#C7A875] font-semibold'
                  : 'text-[#B8B0A3] hover:text-[#F2EBDD]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'overview' ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 tabular-nums">
            <div className="surface-panel p-6">
              <p className="text-xs text-[#B8B0A3]">Registered Profiles</p>
              <p className="font-display text-4xl text-[#C7A875] mt-2">{users.length}</p>
            </div>
            <div className="surface-panel p-6">
              <p className="text-xs text-[#B8B0A3]">Custom Courses</p>
              <p className="font-display text-4xl text-[#F2EBDD] mt-2">{courses.length}</p>
            </div>
            <div className="surface-panel p-6">
              <p className="text-xs text-[#B8B0A3]">Open Inquiries</p>
              <p className="font-display text-4xl text-[#F2EBDD] mt-2">
                {inquiries.filter((i) => i.status === 'open').length}
              </p>
            </div>
            <div className="surface-panel p-6">
              <p className="text-xs text-[#B8B0A3]">Audit Entries</p>
              <p className="font-display text-4xl text-[#C7A875] mt-2">{auditLogs.length}</p>
            </div>
          </div>
        ) : null}

        {tab === 'users' ? (
          <div className="surface-panel overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#F2EBDD]/10 text-xs text-[#B8B0A3]">
                <tr>
                  <th className="py-3.5 px-5">User</th>
                  <th className="py-3.5 px-5">Email</th>
                  <th className="py-3.5 px-5">Role</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EBDD]/8">
                {users.map((u) => {
                  const isAdm = adminIds.has(u.uid) || u.email === 'dheerajchukka006@gmail.com';
                  return (
                    <tr key={u.uid}>
                      <td className="py-3.5 px-5 text-[#F2EBDD]">{u.displayName}</td>
                      <td className="py-3.5 px-5 text-[#B8B0A3] text-xs">{u.email}</td>
                      <td className="py-3.5 px-5 text-xs text-[#C7A875]">{isAdm ? 'Administrator' : 'Student'}</td>
                      <td className="py-3.5 px-5 text-xs text-[#B8B0A3]">{u.disabled ? 'Disabled' : 'Active'}</td>
                      <td className="py-3.5 px-5 text-right space-x-3 whitespace-nowrap">
                        {u.uid !== user.uid ? (
                          <button
                            type="button"
                            onClick={() => void handleToggleAdmin(u)}
                            className="text-xs text-[#C7A875] hover:text-[#F2EBDD] cursor-pointer"
                          >
                            {adminIds.has(u.uid) ? 'Revoke Admin' : 'Make Admin'}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => void handleToggleDisable(u)}
                          className="text-xs text-[#B8B0A3] hover:text-[#F2EBDD] cursor-pointer"
                        >
                          {u.disabled ? 'Enable' : 'Disable'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}

        {tab === 'courses' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form onSubmit={(e) => void handleCreateCourse(e)} className="lg:col-span-5 surface-panel p-6 space-y-4">
              <h2 className="font-display text-2xl">Publish Custom Course</h2>
              <input
                required
                placeholder="Course title"
                value={cTitle}
                onChange={(e) => setCTitle(e.target.value)}
                className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
              />
              <textarea
                required
                rows={3}
                placeholder="Course description"
                value={cDesc}
                onChange={(e) => setCDesc(e.target.value)}
                className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Category"
                  value={cCategory}
                  onChange={(e) => setCCategory(e.target.value)}
                  className="bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
                />
                <select
                  value={cDifficulty}
                  onChange={(e) => setCDifficulty(e.target.value as Difficulty)}
                  className="bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
                >
                  <option value="foundation">Foundation</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="professional">Professional</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Instructor name"
                  value={cInstructor}
                  onChange={(e) => setCInstructor(e.target.value)}
                  className="bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
                />
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={cHours}
                  onChange={(e) => setCHours(Number(e.target.value))}
                  className="bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-champagne w-full py-2.5 text-xs font-semibold cursor-pointer">
                Create & Publish
              </button>
            </form>

            <div className="lg:col-span-7 surface-panel p-6">
              <h2 className="font-display text-2xl mb-4">Managed Courses</h2>
              {courses.length === 0 ? (
                <p className="text-sm text-[#B8B0A3]">No custom courses added yet. Built-in curriculum remains active.</p>
              ) : (
                <div className="divide-y divide-[#F2EBDD]/10">
                  {courses.map((c) => (
                    <div key={c.id} className="py-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm text-[#F2EBDD]">{c.title}</p>
                        <p className="text-xs text-[#B8B0A3]">
                          {c.category} · {c.difficulty} · {c.published ? 'Published' : 'Draft'}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <label className="text-xs text-[#B8B0A3] hover:text-[#F2EBDD] cursor-pointer whitespace-nowrap">
                          Upload Resource
                          <input
                            type="file"
                            accept="application/pdf,image/jpeg,image/png,image/webp,text/plain"
                            className="sr-only"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              try {
                                const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64);
                                await uploadStorageFile(
                                  `courses/${c.id}/resources/${Date.now()}_${safeName}`,
                                  file,
                                  { maxBytes: 15 * 1024 * 1024, allowedPrefixes: ['application/pdf', 'image/', 'text/plain'] },
                                );
                                await writeAudit('course.resource_uploaded', c.id, `Uploaded ${safeName}`);
                                setNotice(`Uploaded ${safeName} to Firebase Storage.`);
                              } catch (err) {
                                setNotice(err instanceof Error ? err.message : 'Resource upload failed.');
                              } finally {
                                e.target.value = '';
                              }
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => void handleToggleCoursePublish(c)}
                          className="text-xs text-[#C7A875] hover:text-[#F2EBDD] cursor-pointer whitespace-nowrap"
                        >
                          {c.published ? 'Unpublish' : 'Publish'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}

        {tab === 'youtube' ? (
          <AdminYouTubePanel
            onSeedCatalog={onSeedYouTubeCatalog}
            writeAudit={writeAudit}
            setNotice={setNotice}
            onLibraryChanged={onYouTubeLibraryChanged}
          />
        ) : null}

        {tab === 'announcements' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form onSubmit={(e) => void handleCreateAnnouncement(e)} className="lg:col-span-5 surface-panel p-6 space-y-4">
              <h2 className="font-display text-2xl">Publish Announcement</h2>
              <input
                required
                placeholder="Headline"
                value={aTitle}
                onChange={(e) => setATitle(e.target.value)}
                className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
              />
              <select
                value={aCategory}
                onChange={(e) => setACategory(e.target.value as AnnouncementRecord['category'])}
                className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
              >
                <option value="general">General</option>
                <option value="curriculum">Curriculum</option>
                <option value="examination">Examination</option>
                <option value="maintenance">Maintenance</option>
              </select>
              <textarea
                required
                rows={4}
                placeholder="Announcement body"
                value={aBody}
                onChange={(e) => setABody(e.target.value)}
                className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-3.5 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
              />
              <button type="submit" className="btn-champagne w-full py-2.5 text-xs font-semibold cursor-pointer">
                Publish Notice
              </button>
            </form>

            <div className="lg:col-span-7 surface-panel p-6">
              <h2 className="font-display text-2xl mb-4">Published Notices</h2>
              {announcements.length === 0 ? (
                <p className="text-sm text-[#B8B0A3]">No announcements published yet.</p>
              ) : (
                <div className="divide-y divide-[#F2EBDD]/10">
                  {announcements.map((a) => (
                    <div key={a.id} className="py-4">
                      <p className="text-xs text-[#C7A875] capitalize mb-1">{a.category}</p>
                      <p className="text-sm font-medium text-[#F2EBDD]">{a.title}</p>
                      <p className="text-xs text-[#B8B0A3] mt-1">{a.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}

        {tab === 'inquiries' ? (
          <div className="surface-panel p-6">
            <h2 className="font-display text-2xl mb-4">Contact Inquiries</h2>
            {inquiries.length === 0 ? (
              <p className="text-sm text-[#B8B0A3]">No visitor inquiries submitted yet.</p>
            ) : (
              <div className="divide-y divide-[#F2EBDD]/10">
                {inquiries.map((row) => (
                  <div key={row.id} className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#F2EBDD]">
                        {row.name} · <span className="text-xs text-[#C7A875]">{row.email}</span>
                      </p>
                      <p className="text-xs text-[#80664A] capitalize mt-0.5">
                        {row.topic} · {row.status}
                      </p>
                      <p className="text-sm text-[#B8B0A3] mt-2 max-w-2xl">{row.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleResolveInquiry(row)}
                      className="text-xs text-[#C7A875] hover:text-[#F2EBDD] shrink-0 cursor-pointer"
                    >
                      {row.status === 'open' ? 'Mark Resolved' : 'Reopen'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {tab === 'audit' ? (
          <div className="surface-panel overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#F2EBDD]/10 text-[#B8B0A3]">
                <tr>
                  <th className="py-3.5 px-5">Action</th>
                  <th className="py-3.5 px-5">Actor</th>
                  <th className="py-3.5 px-5">Target</th>
                  <th className="py-3.5 px-5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EBDD]/8">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-3 px-5 font-mono text-[#C7A875]">{log.action}</td>
                    <td className="py-3 px-5 text-[#B8B0A3]">{log.actorEmail}</td>
                    <td className="py-3 px-5 text-[#F2EBDD]">{log.target}</td>
                    <td className="py-3 px-5 text-[#B8B0A3]">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {tab === 'settings' ? (
          <form onSubmit={(e) => void handleSaveSettings(e)} className="surface-panel p-8 max-w-xl space-y-5">
            <h2 className="font-display text-2xl">Platform Configuration</h2>
            <div>
              <label htmlFor="cfg-notice" className="block text-xs text-[#B8B0A3] mb-2">Site Notice</label>
              <input
                id="cfg-notice"
                maxLength={240}
                value={siteNotice}
                onChange={(e) => setSiteNotice(e.target.value)}
                className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-4 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cfg-pass" className="block text-xs text-[#B8B0A3] mb-2">Default Pass Threshold (%)</label>
              <input
                id="cfg-pass"
                type="number"
                min={40}
                max={95}
                value={defaultPassPct}
                onChange={(e) => setDefaultPassPct(Number(e.target.value))}
                className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-4 py-2.5 text-sm focus:border-[#C7A875] focus:outline-none tabular-nums"
              />
            </div>
            <label className="flex items-center gap-3 text-sm text-[#B8B0A3] cursor-pointer">
              <input
                type="checkbox"
                checked={enrollmentsOpen}
                onChange={(e) => setEnrollmentsOpen(e.target.checked)}
                className="accent-[#C7A875]"
              />
              Open course enrollments for new students
            </label>
            <button type="submit" className="btn-champagne px-6 py-2.5 text-xs font-semibold cursor-pointer">
              Save Configuration
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
