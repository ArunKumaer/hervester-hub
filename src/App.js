// src/App.js
import React, { useMemo, useState } from "react";

/* -------------------------
  Sample Data & Helpers
   -------------------------*/
const sampleData = [
  { id: 1, name: "John Deere M40", model: "RX-200", owner: "Suresh Kumar", crop: "Paddy", capacityTonPerHour: 2.4, available: true, location: "Tiruchirappalli, Tamil Nadu" },
  { id: 2, name: "Kartar 300", model: "FM-300", owner: "Siva Kumar", crop: "Paddy", capacityTonPerHour: 1.8, available: false, location: "Thanjavur, Tamil Nadu" },
  { id: 3, name: "Mahindra", model: "AP-5", owner: "Ramesh", crop: "Wheat", capacityTonPerHour: 2.0, available: true, location: "Salem, Tamil Nadu" },
];

const cls = (...args) => args.filter(Boolean).join(" ");

const next7Days = () => {
  const today = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    // zero time for consistent comparisons
    d.setHours(0,0,0,0);
    return d;
  });
};

const formatDate = (d) => `${String(d.getDate()).padStart(2,"0")}/${String(d.getMonth() + 1).padStart(2,"0")}/${d.getFullYear()}`;

/* -------------------------
  Login Form Component
   -------------------------*/
function LoginForm({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  function submit(e) {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErr("Enter both username and password.");
      return;
    }
    onLogin({ username: username.trim() });
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <h2>Harvester Hub — Login</h2>
        <form onSubmit={submit} className="login-form">
          <label>
            Username
            <input value={username} onChange={e => setUsername(e.target.value)} placeholder="Enter username" />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password" />
          </label>
          {err && <div className="error">{err}</div>}
          <button type="submit" className="btn-primary">Login</button>
        </form>
        <div className="login-help">Use any username & password (demo).</div>
      </div>
    </div>
  );
}

/* -------------------------
  Harvester Card Component
   -------------------------*/
function HarvesterCard({ h, onEdit, onDelete, onToggle, onRequest, bookings }) {
  // bookings for this harvester
  const harvesterBookings = bookings.filter(b => b.harvesterId === h.id);
  return (
    <article className="card">
      <div className="card-head">
        <div>
          <h3>{h.name}</h3>
          <div className="muted">{h.model} • {h.crop}</div>
        </div>
        <div>
          <div className={`badge ${h.available ? "avail" : "busy"}`}>{h.available ? "Available" : "Busy"}</div>
        </div>
      </div>

      <div className="card-body">
        <div><strong>Owner:</strong> {h.owner}</div>
        <div><strong>Capacity:</strong> {h.capacityTonPerHour} t/hr</div>
        <div><strong>Location:</strong> {h.location}</div>

        <div className="map-wrap">
          <iframe
            title={`map-${h.id}`}
            src={`https://www.google.com/maps?q=${encodeURIComponent(h.location)}&output=embed`}
            loading="lazy"
          />
        </div>

        {/* Availability mini-calendar (next 7 days) */}
        <div className="mt-3">
          <div className="text-sm font-medium mb-1">Availability (next 7 days)</div>
          <div className="flex gap-1 flex-wrap">
            {next7Days().map(day => {
              // compare booking.date (YYYY-MM-DD) with day
              const dayStr = day.toISOString().slice(0,10);
              const dayBookings = harvesterBookings.filter(b => b.date === dayStr);
              return (
                <div
                  key={dayStr}
                  className={cls(
                    "px-2 py-1 rounded text-xs text-white cursor-default",
                    dayBookings.length ? "bg-red-500" : "bg-green-500"
                  )}
                  title={dayBookings.length ? `Booked by: ${dayBookings.map(b => b.farmer).join(", ")}` : "Available"}
                >
                  {formatDate(day)}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card-actions">
        <button className="btn-outline" onClick={() => onEdit(h)}>Edit</button>
        <button className="btn-danger" onClick={() => onDelete(h.id)}>Delete</button>
        <button className="btn-outline" onClick={() => onToggle(h.id)}>{h.available ? "Mark Busy" : "Mark Available"}</button>
        <button className="btn-primary" onClick={() => onRequest(h)}>Request Booking</button>
      </div>
    </article>
  );
}

/* -------------------------
  Main App (Login + Harvester Hub)
   -------------------------*/
export default function App() {
  // persisted login
  const stored = JSON.parse(localStorage.getItem("harvesterUser") || "null");
  const [user, setUser] = useState(stored);

  // Harvester app states
  const [harvesters, setHarvesters] = useState(sampleData);
  const [bookings, setBookings] = useState([]); // each booking: {id, harvesterId, harvesterName, owner, farmer, message, date (YYYY-MM-DD), status}
  const [query, setQuery] = useState("");
  const [filterCrop, setFilterCrop] = useState("All");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [editing, setEditing] = useState(null);
  const [sortKey, setSortKey] = useState("");
  const [selected, setSelected] = useState([]);
  const [form, setForm] = useState({ name: "", model: "", owner: "", crop: "Paddy", capacityTonPerHour: "", available: true, location: "" });
  const [bookingForm, setBookingForm] = useState({ farmer: "", message: "", date: "" });
  const [notification, setNotification] = useState(null);
  const [showBookingModalFor, setShowBookingModalFor] = useState(null); // harvester object to show booking form for

  const resetForm = () => setForm({ name: "", model: "", owner: "", crop: "Paddy", capacityTonPerHour: "", available: true, location: "" });

  const crops = useMemo(() => ["All", ...Array.from(new Set(harvesters.map(h => h.crop)))], [harvesters]);

  // notifications helper
  const notify = (msg, type = "success") => { setNotification({ msg, type }); setTimeout(()=>setNotification(null), 3000); };

  /* --------- Auth handlers --------- */
  function handleLogin(u) { setUser(u); localStorage.setItem("harvesterUser", JSON.stringify(u)); }
  function handleLogout() { setUser(null); localStorage.removeItem("harvesterUser"); }

  /* --------- Harvester CRUD & actions --------- */
  function submitForm(e) {
    e.preventDefault();
    if (!form.name || !form.model) return notify("Please fill name and model", "error");
    if (editing) {
      setHarvesters(prev => prev.map(h => h.id === editing ? { ...h, ...form, capacityTonPerHour: Number(form.capacityTonPerHour) } : h));
      notify("Harvester updated!");
      setEditing(null);
    } else {
      const id = Math.max(0, ...harvesters.map(h => h.id)) + 1;
      setHarvesters(prev => [...prev, { id, ...form, capacityTonPerHour: Number(form.capacityTonPerHour) }]);
      notify("Harvester added!");
    }
    resetForm();
  }

  function startEdit(h) { setEditing(h.id); setForm({ ...h, capacityTonPerHour: String(h.capacityTonPerHour) }); window.scrollTo({ top: 0, behavior: 'smooth' }); }

  function removeHarvester(id) {
    if (!window.confirm('Delete this harvester?')) return;
    setHarvesters(prev => prev.filter(h => h.id !== id));
    notify("Harvester deleted!", "info");
  }

  function toggleAvailability(id) {
    setHarvesters(prev => prev.map(h => h.id === id ? { ...h, available: !h.available } : h));
    notify("Availability toggled!");
  }

  function openBookingModal(h) {
    setShowBookingModalFor(h);
    setBookingForm({ farmer: "", message: "", date: "" });
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  }

  function requestBooking(h) {
    // keep older method for quick button (will open modal)
    openBookingModal(h);
  }

  function submitBooking(e) {
    e.preventDefault();
    if (!bookingForm.farmer || !bookingForm.date) return notify("Enter farmer name and date", "error");
    const newBooking = {
      id: Date.now(),
      harvesterId: showBookingModalFor.id,
      harvesterName: showBookingModalFor.name,
      owner: showBookingModalFor.owner,
      farmer: bookingForm.farmer,
      message: bookingForm.message,
      date: bookingForm.date, // yyyy-mm-dd
      status: "Pending"
    };
    setBookings(prev => [...prev, newBooking]);
    setBookingForm({ farmer: "", message: "", date: "" });
    setShowBookingModalFor(null);
    notify("Booking request sent!");
  }

  function updateBooking(id, status) { setBookings(prev => prev.map(b => b.id === id ? { ...b, status } : b)); notify(`Booking ${status}`); }

  function bulkDelete() {
    if (selected.length === 0) return notify("No harvesters selected", "error");
    if (!window.confirm(`Delete ${selected.length} selected harvesters?`)) return;
    setHarvesters(prev => prev.filter(h => !selected.includes(h.id)));
    setSelected([]);
    notify("Selected harvesters deleted!", "info");
  }

  function exportCSV(includeBookings = false) {
    let rows = [["Name","Model","Owner","Crop","Capacity","Available","Location"]];
    if(includeBookings){
      rows[0].push("Bookings");
      rows = rows.concat(harvesters.map(h => {
        const booked = bookings.filter(b => b.harvesterId === h.id).map(b => `${b.farmer}(${b.status} ${b.date||''})`).join("; ");
        return [h.name,h.model,h.owner,h.crop,h.capacityTonPerHour,h.available?"Yes":"No",h.location,booked];
      }));
    } else {
      rows = rows.concat(harvesters.map(h => [h.name,h.model,h.owner,h.crop,h.capacityTonPerHour,h.available?"Yes":"No",h.location]));
    }
    const csv = rows.map(r=>r.join(",")).join("\n");
    const blob = new Blob([csv],{type:'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href=url; a.download='harvesters.csv'; a.click(); URL.revokeObjectURL(url);
  }

  /* --------- Filtering & Sorting --------- */
  const filtered = harvesters
    .filter(h => (filterCrop !== 'All' && h.crop !== filterCrop ? false : onlyAvailable && !h.available ? false : !query ? true : [h.name,h.model,h.owner,h.location,h.crop].some(f=>String(f).toLowerCase().includes(query.toLowerCase()))))
    .sort((a,b) => {
      if(sortKey==='name') return a.name.localeCompare(b.name);
      if(sortKey==='capacity') return b.capacityTonPerHour - a.capacityTonPerHour;
      if(sortKey==='availability') return (b.available === a.available ? 0 : b.available ? 1 : -1);
      return 0;
    });

  /* --------- UI Render --------- */
  if (!user) {
    return (
      <div className="app-root">
        <LoginForm onLogin={handleLogin} />
        <style>{styles}</style>
      </div>
    );
  }

  return (
    <div className="app-root">
      {notification && <div className={cls("p-3 mb-4 rounded shadow", notification.type==="error"?"bg-red-200 text-red-800":notification.type==="info"?"bg-blue-200 text-blue-800":"bg-green-200 text-green-800")}>{notification.msg}</div>}
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-col md:flex-row items-center justify-between mb-6 gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight">Rapido — Harvester & Paddy Manager</h1>
          <div className="flex flex-wrap gap-3 items-center">
            <div className="muted">Welcome, <strong>{user.username}</strong></div>
            <div>Total: {harvesters.length}</div>
            <button onClick={()=>exportCSV()} className="btn-outline">Export CSV</button>
            <button onClick={()=>exportCSV(true)} className="btn-outline">Export CSV + Bookings</button>
            <button onClick={bulkDelete} className="btn-danger">Delete Selected</button>
            <button onClick={handleLogout} className="btn-outline">Logout</button>
          </div>
        </header>

        {/* Form & Filters */}
        <section className="bg-white shadow rounded-lg p-4 mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <form onSubmit={submitForm} className="col-span-1 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3">
            <input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Harvester name" className="input" />
            <input value={form.model} onChange={e=>setForm(f=>({...f,model:e.target.value}))} placeholder="Model" className="input" />
            <input value={form.owner} onChange={e=>setForm(f=>({...f,owner:e.target.value}))} placeholder="Owner" className="input" />
            <input value={form.location} onChange={e=>setForm(f=>({...f,location:e.target.value}))} placeholder="Location" className="input" />
            <select value={form.crop} onChange={e=>setForm(f=>({...f,crop:e.target.value}))} className="input"><option>Paddy</option><option>Wheat</option><option>Maize</option><option>Other</option></select>
            <input value={form.capacityTonPerHour} onChange={e=>setForm(f=>({...f,capacityTonPerHour:e.target.value}))} placeholder="Capacity (t/hr)" className="input" />
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.available} onChange={e=>setForm(f=>({...f,available:e.target.checked}))} />Available</label>
            <div className="flex gap-2 justify-end md:col-span-2 mt-2">
              {editing && <button type="button" onClick={()=>{setEditing(null);resetForm();}} className="btn-outline">Cancel</button>}
              <button type="submit" className="btn-primary">{editing?'Save':'Add'}</button>
            </div>
          </form>
          {/* Filters */}
          <div className="col-span-1 flex flex-col gap-2">
            <input placeholder="Search" value={query} onChange={e=>setQuery(e.target.value)} className="input" />
            <select value={filterCrop} onChange={e=>setFilterCrop(e.target.value)} className="input">{crops.map(c=><option key={c} value={c}>{c}</option>)}</select>
            <select value={sortKey} onChange={e=>setSortKey(e.target.value)} className="input">
              <option value="">Sort By</option>
              <option value="name">Name</option>
              <option value="capacity">Capacity</option>
              <option value="availability">Availability</option>
            </select>
            <label className="flex items-center gap-2"><input type="checkbox" checked={onlyAvailable} onChange={e=>setOnlyAvailable(e.target.checked)} />Only Available</label>
          </div>
        </section>

        {/* Harvesters Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(h=>(
            <HarvesterCard
              key={h.id}
              h={h}
              onEdit={startEdit}
              onDelete={removeHarvester}
              onToggle={toggleAvailability}
              onRequest={openBookingModal}
              bookings={bookings}
            />
          ))}
          {filtered.length===0 && <div className="col-span-full text-center text-gray-500 p-8 bg-white rounded-lg shadow">No harvesters match filters.</div>}
        </section>

        {/* Booking Requests */}
        <section className="bg-white shadow rounded-lg p-4 mt-8">
          <h2 className="text-lg font-semibold mb-4">Booking Requests</h2>
          <div className="flex gap-2 mb-2">
            <button onClick={()=>setSortKey("Pending")} className="btn-outline">Pending</button>
            <button onClick={()=>setSortKey("Approved")} className="btn-outline">Approved</button>
            <button onClick={()=>setSortKey("Rejected")} className="btn-outline">Rejected</button>
            <button onClick={()=>setSortKey("")} className="btn-outline">All</button>
          </div>
          {bookings.length===0 && <p className="text-gray-500">No booking requests yet.</p>}
          <ul className="space-y-3">
            {bookings.filter(b=>sortKey?b.status===sortKey:true).map(b=>(
              <li key={b.id} className="p-3 border rounded-lg flex justify-between items-center">
                <div>
                  <div className="font-medium">Farmer: {b.farmer}</div>
                  <div className="text-sm text-gray-600">Message: {b.message||"—"}</div>
                  <div className="text-sm">Date: {b.date}</div>
                  <div className="text-sm">Harvester: <b>{b.harvesterName}</b> (Owner: {b.owner})</div>
                </div>
                <div className="flex gap-2 items-center">
                  <span className={cls('px-2 py-1 rounded-full text-xs font-medium',b.status==='Pending'?'bg-yellow-100 text-yellow-800':b.status==='Approved'?'bg-green-100 text-green-800':'bg-red-100 text-red-800')}>{b.status}</span>
                  {b.status==='Pending' && <>
                    <button onClick={()=>updateBooking(b.id,'Approved')} className="btn-primary">Approve</button>
                    <button onClick={()=>updateBooking(b.id,'Rejected')} className="btn-danger">Reject</button>
                  </>}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Booking Modal (inline form at page bottom) */}
        {showBookingModalFor && (
          <section className="bg-white shadow rounded-lg p-4 mt-8">
            <h2 className="text-lg font-semibold mb-3">New Booking Request — {showBookingModalFor.name}</h2>
            <form onSubmit={submitBooking} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input required value={bookingForm.farmer} onChange={e=>setBookingForm(b=>({...b,farmer:e.target.value}))} placeholder="Farmer name" className="input md:col-span-1" />
              <input required type="date" value={bookingForm.date} onChange={e=>setBookingForm(b=>({...b,date:e.target.value}))} className="input md:col-span-1" />
              <input value={bookingForm.message} onChange={e=>setBookingForm(b=>({...b,message:e.target.value}))} placeholder="Message (optional)" className="input md:col-span-1" />
              <div className="md:col-span-3 flex gap-2 justify-end mt-2">
                <button type="button" onClick={()=>setShowBookingModalFor(null)} className="btn-outline">Cancel</button>
                <button type="submit" className="btn-primary">Send Request</button>
              </div>
            </form>
          </section>
        )}

      </div>

      <style>{styles}</style>
    </div>
  );
}

/* -------------------------
  CSS used in the file
   -------------------------*/
const styles = `
:root{font-family:Inter,ui-sans-serif,system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial;}
.app-root{min-height:100vh;background:#f3f4f6;padding:28px;}
.login-wrap{display:flex;align-items:center;justify-content:center;height:80vh}
.login-card{width:360px;background:white;padding:22px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,0.08);text-align:left}
.login-card h2{margin:0 0 12px 0}
.login-form label{display:block;font-size:14px;color:#374151;margin-bottom:8px}
.login-form input{width:100%;padding:10px;border-radius:8px;border:1px solid rgba(0,0,0,0.08);margin-bottom:12px}
.btn-primary{background:linear-gradient(90deg,#0ea5a4,#06b6d4);color:white;padding:10px 14px;border-radius:8px;border:none;cursor:pointer}
.btn-outline{background:transparent;border:1px solid rgba(0,0,0,0.12);padding:8px 12px;border-radius:8px;cursor:pointer}
.error{color:#b91c1c;margin-bottom:8px}
.login-help{font-size:12px;color:#6b7280;margin-top:8px}

.hub-wrap{max-width:1100px;margin:0 auto}
.hub-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}
.muted{color:#6b7280;font-size:13px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}

.card{background:white;border-radius:10px;padding:14px;box-shadow:0 6px 18px rgba(0,0,0,0.06);display:flex;flex-direction:column;gap:12px}
.card-head{display:flex;justify-content:space-between;align-items:flex-start}
.card-head h3{margin:0}
.badge{padding:6px 8px;border-radius:999px;font-size:12px;font-weight:600}
.badge.avail{background:#ecfdf5;color:#065f46}
.badge.busy{background:#fff1f2;color:#991b1b}
.card-body{font-size:14px;color:#374151}
.map-wrap{height:140px;margin-top:8px;overflow:hidden;border-radius:8px}
.map-wrap iframe{width:100%;height:100%;border:0}
.card-actions{display:flex;gap:8px;justify-content:flex-end}

.input{padding:0.5rem 0.75rem;border-radius:0.5rem;border:1px solid rgba(0,0,0,0.08);background:white}
.btn-primary{background:linear-gradient(90deg,#0ea5a4,#06b6d4);color:white;padding:0.5rem 0.9rem;border-radius:0.6rem;font-weight:600}
.btn-outline{background:transparent;border:1px solid rgba(0,0,0,0.08);padding:0.45rem 0.8rem;border-radius:0.6rem}
.btn-danger{background:#fee2e2;color:#b91c1c;padding:0.45rem 0.8rem;border-radius:0.6rem}
.mr-2{margin-right:8px}
.mt-3{margin-top:12px}
` ;
