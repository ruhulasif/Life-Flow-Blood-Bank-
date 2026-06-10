import { useState, useEffect } from "react";

// ─── INITIAL DATA ────────────────────────────────────────────────────────────
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const initialBloodStock = {
  "A+": 15, "A-": 4, "B+": 15, "B-": 2,
  "AB+": 5, "AB-": 1, "O+": 19, "O-": 3,
};

// Stock batches — each entry tracks units with collection/expiry dates
const today0 = new Date().toISOString().split("T")[0];
const d = (offset) => { const dt = new Date(); dt.setDate(dt.getDate() + offset); return dt.toISOString().split("T")[0]; };

const initialStockBatches = [
  { id:"BATCH001", bloodGroup:"A+",  units:7,  collectionDate:d(-20), expiryDate:d(15),  collectionLocation:"Dhaka Medical College Hospital"  },
  { id:"BATCH002", bloodGroup:"A+",  units:5,  collectionDate:d(-5),  expiryDate:d(30),  collectionLocation:"Mugda General Hospital"           },
  { id:"BATCH003", bloodGroup:"A+",  units:3,  collectionDate:d(-2),  expiryDate:d(40),  collectionLocation:"Dhaka Medical College Hospital"  },
  { id:"BATCH004", bloodGroup:"A-",  units:4,  collectionDate:d(-10), expiryDate:d(-2),  collectionLocation:"National Blood Donation Camp"     }, // expired
  { id:"BATCH005", bloodGroup:"B+",  units:9,  collectionDate:d(-3),  expiryDate:d(28),  collectionLocation:"Holy Family Red Crescent Hospital" },
  { id:"BATCH006", bloodGroup:"B+",  units:6,  collectionDate:d(-7),  expiryDate:d(21),  collectionLocation:"Shaheed Suhrawardy Hospital"     },
  { id:"BATCH007", bloodGroup:"B-",  units:2,  collectionDate:d(-40), expiryDate:d(2),   collectionLocation:"Shaheed Suhrawardy Hospital"      },
  { id:"BATCH008", bloodGroup:"AB+", units:5,  collectionDate:d(-8),  expiryDate:d(22),  collectionLocation:"Dhaka Medical College Hospital"   },
  { id:"BATCH009", bloodGroup:"AB-", units:1,  collectionDate:d(-60), expiryDate:d(-5),  collectionLocation:"Volunteer Drive – Mirpur"         }, // expired
  { id:"BATCH010", bloodGroup:"O+",  units:15, collectionDate:d(-1),  expiryDate:d(41),  collectionLocation:"Square Hospital Donation Camp"    },
  { id:"BATCH011", bloodGroup:"O+",  units:4,  collectionDate:d(-12), expiryDate:d(9),   collectionLocation:"United Hospital Blood Drive"      },
  { id:"BATCH012", bloodGroup:"O-",  units:3,  collectionDate:d(-15), expiryDate:d(7),   collectionLocation:"United Hospital Blood Drive"      },
];

const initialUsers = [
  { id: "ADM001", role: "admin", username: "admin", email: "admin@bloodbank.org", password: "admin123", name: "System Admin" },
  { id: "DOC001", role: "doctor", username: "drsmith", email: "dr.smith@hospital.com", password: "doc123", name: "Dr. Sarah Smith", qualification: "MBBS, MD", hospital: "City General Hospital", phone: "01711111111" },
  { id: "DNR001", role: "donor", username: "rahul42", email: "rahul@email.com", password: "donor123", name: "Rahul Ahmed", bloodGroup: "B+", phone: "01722222222", address: "Dhaka", dob: "1990-05-10", gender: "Male", weight: 68, lastDonation: "2024-10-01", nationalId: "1234567890" },
  { id: "RCP001", role: "recipient", username: "fatema_r", email: "fatema@email.com", password: "recip123", name: "Fatema Begum", phone: "01733333333" },
];

const initialRequests = [
  { id: "REQ001", recipientId: "RCP001", recipientName: "Fatema Begum", bloodGroup: "B+", quantity: 2, patientName: "Karim Uddin", hospital: "Dhaka Medical", doctorName: "Dr. Smith", contact: "01733333333", requiredDate: "2025-06-15", emergency: "Urgent", status: "Pending", date: "2025-05-20", remarks: "" },
];

const initialDonations = [
  { id: "DON001", donorId: "DNR001", donorName: "Rahul Ahmed", bloodGroup: "B+", units: 1, date: "2024-10-01", hospital: "City General Hospital", status: "Completed" },
];

// ─── UTILITIES ───────────────────────────────────────────────────────────────
let userIdCounters = { donor: 2, recipient: 2, doctor: 2, admin: 2 };
const genId = (role) => {
  const prefix = { donor: "DNR", recipient: "RCP", doctor: "DOC", admin: "ADM" }[role];
  const n = String(userIdCounters[role]++).padStart(3, "0");
  return `${prefix}${n}`;
};
let reqCounter = 2;
const genReqId = () => `REQ${String(reqCounter++).padStart(3, "0")}`;
let donCounter = 2;
const genDonId = () => `DON${String(donCounter++).padStart(3, "0")}`;
let batchCounter = 13;
const genBatchId = () => `BATCH${String(batchCounter++).padStart(3, "0")}`;

const stockStatus = (qty) => qty === 0 ? "Out of Stock" : qty < 4 ? "Low" : "Good";
const compatibleGroups = (bg) => {
  const compat = { "A+": ["A+","A-","O+","O-"], "A-": ["A-","O-"], "B+": ["B+","B-","O+","O-"], "B-": ["B-","O-"], "AB+": BLOOD_GROUPS, "AB-": ["AB-","A-","B-","O-"], "O+": ["O+","O-"], "O-": ["O-"] };
  return compat[bg] || [];
};

// ─── ICONS (SVG inline) ───────────────────────────────────────────────────────
const Icon = ({ name, size = 18 }) => {
  const icons = {
    drop: <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/><path d="M12 2C8.13 2 5 8 5 12c0 3.87 3.13 7 7 7s7-3.13 7-7c0-4-3.13-10-7-10z"/></svg>,
    user: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
    heart: <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>,
    bell: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
    check: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
    x: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    logout: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
    plus: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    search: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
    shield: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
    clipboard: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>,
    activity: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
    trash: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>,
    edit: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  };
  return icons[name] || null;
};

// ─── STYLES ───────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=DM+Sans:wght@300;400;500;600&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --crimson: #C0152A;
    --crimson-dark: #8B0A1A;
    --crimson-light: #FF2A45;
    --cream: #FFF8F0;
    --warm-gray: #F5EDE8;
    --ink: #1A0A0D;
    --muted: #7A5C63;
    --border: #E8D5D8;
    --white: #FFFFFF;
    --success: #1A7A4A;
    --warning: #B85C00;
    --info: #1A4A7A;
    --shadow: 0 2px 20px rgba(192,21,42,0.08);
    --shadow-lg: 0 8px 40px rgba(192,21,42,0.14);
    --radius: 12px;
    --radius-sm: 8px;
  }

  body { font-family: 'DM Sans', sans-serif; background: var(--cream); color: var(--ink); min-height: 100vh; }

  .app { min-height: 100vh; display: flex; flex-direction: column; }

  /* AUTH */
  .auth-wrap { min-height: 100vh; display: grid; grid-template-columns: 1fr 1fr; }
  @media (max-width: 768px) { .auth-wrap { grid-template-columns: 1fr; } }
  .auth-brand { background: linear-gradient(160deg, var(--crimson-dark) 0%, var(--crimson) 60%, var(--crimson-light) 100%); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px; position: relative; overflow: hidden; }
  .auth-brand::before { content: ''; position: absolute; width: 400px; height: 400px; border-radius: 50%; border: 80px solid rgba(255,255,255,0.06); top: -100px; right: -100px; }
  .auth-brand::after { content: ''; position: absolute; width: 300px; height: 300px; border-radius: 50%; border: 60px solid rgba(255,255,255,0.04); bottom: -80px; left: -80px; }
  .brand-logo { font-family: 'Playfair Display', serif; font-size: 52px; font-weight: 900; color: white; line-height: 1; text-align: center; }
  .brand-logo span { display: block; font-size: 18px; font-weight: 300; letter-spacing: 8px; text-transform: uppercase; color: rgba(255,255,255,0.75); margin-top: 8px; }
  .brand-tagline { color: rgba(255,255,255,0.8); text-align: center; margin-top: 32px; font-size: 15px; line-height: 1.7; max-width: 280px; }
  .brand-stats { display: flex; gap: 32px; margin-top: 48px; }
  .bstat { text-align: center; color: white; }
  .bstat-num { font-family: 'Playfair Display', serif; font-size: 32px; font-weight: 700; }
  .bstat-label { font-size: 11px; text-transform: uppercase; letter-spacing: 2px; opacity: 0.7; }
  .auth-panel { display: flex; align-items: center; justify-content: center; padding: 48px; background: var(--cream); }
  .auth-form-wrap { width: 100%; max-width: 420px; }
  .auth-title { font-family: 'Playfair Display', serif; font-size: 32px; font-weight: 700; color: var(--ink); margin-bottom: 8px; }
  .auth-sub { color: var(--muted); font-size: 14px; margin-bottom: 32px; }
  .tab-row { display: flex; gap: 4px; background: var(--warm-gray); border-radius: var(--radius-sm); padding: 4px; margin-bottom: 28px; }
  .tab-btn { flex: 1; padding: 8px 4px; border: none; background: transparent; border-radius: 6px; font-size: 12px; font-weight: 500; cursor: pointer; color: var(--muted); transition: all .2s; text-transform: uppercase; letter-spacing: 1px; }
  .tab-btn.active { background: white; color: var(--crimson); box-shadow: 0 1px 6px rgba(0,0,0,0.08); }

  /* FORM */
  .form-group { margin-bottom: 16px; }
  .form-label { display: block; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; color: var(--muted); margin-bottom: 6px; }
  .form-input, .form-select, .form-textarea { width: 100%; padding: 12px 14px; border: 1.5px solid var(--border); border-radius: var(--radius-sm); font-size: 14px; font-family: 'DM Sans', sans-serif; background: white; color: var(--ink); transition: border-color .2s, box-shadow .2s; outline: none; }
  .form-input:focus, .form-select:focus, .form-textarea:focus { border-color: var(--crimson); box-shadow: 0 0 0 3px rgba(192,21,42,0.08); }
  .form-textarea { resize: vertical; min-height: 80px; }
  .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .form-error { color: var(--crimson); font-size: 12px; margin-top: 4px; }
  .form-section { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; color: var(--crimson); border-bottom: 1px solid var(--border); padding-bottom: 8px; margin: 20px 0 14px; }

  .btn { display: inline-flex; align-items: center; gap: 8px; padding: 12px 20px; border: none; border-radius: var(--radius-sm); font-size: 14px; font-weight: 600; cursor: pointer; transition: all .2s; text-decoration: none; font-family: 'DM Sans', sans-serif; }
  .btn-primary { background: var(--crimson); color: white; }
  .btn-primary:hover { background: var(--crimson-dark); transform: translateY(-1px); box-shadow: 0 4px 16px rgba(192,21,42,0.3); }
  .btn-outline { background: transparent; color: var(--crimson); border: 1.5px solid var(--crimson); }
  .btn-outline:hover { background: var(--crimson); color: white; }
  .btn-ghost { background: transparent; color: var(--muted); border: 1.5px solid var(--border); }
  .btn-ghost:hover { border-color: var(--crimson); color: var(--crimson); }
  .btn-success { background: var(--success); color: white; }
  .btn-success:hover { opacity: 0.9; }
  .btn-danger { background: #C0152A; color: white; }
  .btn-danger:hover { opacity: 0.9; }
  .btn-sm { padding: 6px 12px; font-size: 12px; }
  .btn-full { width: 100%; justify-content: center; }

  /* NAVBAR */
  .navbar { background: white; border-bottom: 1.5px solid var(--border); padding: 0 24px; display: flex; align-items: center; justify-content: space-between; height: 64px; position: sticky; top: 0; z-index: 100; box-shadow: var(--shadow); }
  .nav-brand { font-family: 'Playfair Display', serif; font-size: 22px; font-weight: 700; color: var(--crimson); display: flex; align-items: center; gap: 10px; }
  .nav-brand .drop-icon { color: var(--crimson); }
  .nav-right { display: flex; align-items: center; gap: 16px; }
  .nav-user { display: flex; align-items: center; gap: 10px; }
  .avatar { width: 36px; height: 36px; border-radius: 50%; background: var(--crimson); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px; }
  .nav-name { font-size: 13px; font-weight: 600; }
  .role-badge { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; padding: 2px 8px; border-radius: 20px; }
  .role-donor { background: #FFE8EC; color: var(--crimson); }
  .role-recipient { background: #E8F0FF; color: var(--info); }
  .role-doctor { background: #E8FFF0; color: var(--success); }
  .role-admin { background: #FFF0E8; color: var(--warning); }

  /* SIDEBAR + LAYOUT */
  .main-layout { display: flex; flex: 1; min-height: calc(100vh - 64px); }
  .sidebar { width: 220px; background: white; border-right: 1.5px solid var(--border); padding: 24px 12px; flex-shrink: 0; }
  .sidebar-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; color: var(--muted); padding: 0 12px; margin-bottom: 8px; margin-top: 20px; }
  .sidebar-label:first-child { margin-top: 0; }
  .sidebar-link { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: var(--radius-sm); font-size: 13px; font-weight: 500; color: var(--muted); cursor: pointer; transition: all .15s; border: none; background: transparent; width: 100%; text-align: left; }
  .sidebar-link:hover { background: var(--warm-gray); color: var(--ink); }
  .sidebar-link.active { background: #FFE8EC; color: var(--crimson); font-weight: 600; }
  .content { flex: 1; padding: 32px; overflow-y: auto; }

  /* CARDS */
  .card { background: white; border-radius: var(--radius); border: 1.5px solid var(--border); padding: 24px; box-shadow: var(--shadow); }
  .card-title { font-family: 'Playfair Display', serif; font-size: 20px; font-weight: 700; color: var(--ink); margin-bottom: 4px; }
  .card-sub { font-size: 13px; color: var(--muted); margin-bottom: 20px; }
  .stat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 16px; margin-bottom: 24px; }
  .stat-card { background: white; border-radius: var(--radius); border: 1.5px solid var(--border); padding: 20px; box-shadow: var(--shadow); }
  .stat-icon { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; margin-bottom: 12px; }
  .stat-icon.red { background: #FFE8EC; color: var(--crimson); }
  .stat-icon.blue { background: #E8F0FF; color: var(--info); }
  .stat-icon.green { background: #E8FFF0; color: var(--success); }
  .stat-icon.orange { background: #FFF0E8; color: var(--warning); }
  .stat-num { font-family: 'Playfair Display', serif; font-size: 28px; font-weight: 700; color: var(--ink); }
  .stat-label { font-size: 12px; color: var(--muted); font-weight: 500; }

  /* TABLE */
  .table-wrap { overflow-x: auto; border-radius: var(--radius-sm); border: 1.5px solid var(--border); }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { background: var(--warm-gray); padding: 10px 14px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: var(--muted); font-weight: 700; border-bottom: 1.5px solid var(--border); }
  td { padding: 12px 14px; border-bottom: 1px solid var(--border); color: var(--ink); vertical-align: middle; }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: var(--cream); }

  /* BLOOD STOCK */
  .blood-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 12px; }
  .blood-cell { background: white; border-radius: var(--radius); border: 1.5px solid var(--border); padding: 16px; text-align: center; position: relative; overflow: hidden; transition: transform .2s, box-shadow .2s; }
  .blood-cell:hover { transform: translateY(-2px); box-shadow: var(--shadow-lg); }
  .blood-cell.low { border-color: #FFC0C0; }
  .blood-cell.out { border-color: #FFB0B0; background: #FFF5F5; }
  .blood-group { font-family: 'Playfair Display', serif; font-size: 26px; font-weight: 700; color: var(--crimson); }
  .blood-qty { font-size: 22px; font-weight: 700; color: var(--ink); margin: 4px 0; }
  .blood-unit { font-size: 11px; color: var(--muted); }
  .stock-tag { display: inline-block; padding: 2px 8px; border-radius: 20px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin-top: 6px; }
  .stock-good { background: #E8FFF0; color: var(--success); }
  .stock-low { background: #FFF0E8; color: var(--warning); }
  .stock-out { background: #FFE8EC; color: var(--crimson); }

  /* STATUS BADGES */
  .status { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
  .status-pending { background: #FFF8E8; color: #B85C00; }
  .status-approved { background: #E8FFF0; color: var(--success); }
  .status-rejected { background: #FFE8EC; color: var(--crimson); }
  .status-completed { background: #E8F0FF; color: var(--info); }

  /* ALERTS */
  .alert { padding: 12px 16px; border-radius: var(--radius-sm); font-size: 13px; margin-bottom: 16px; }
  .alert-error { background: #FFE8EC; color: var(--crimson); border-left: 3px solid var(--crimson); }
  .alert-success { background: #E8FFF0; color: var(--success); border-left: 3px solid var(--success); }
  .alert-info { background: #E8F0FF; color: var(--info); border-left: 3px solid var(--info); }

  /* MODAL */
  .modal-overlay { position: fixed; inset: 0; background: rgba(26,10,13,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; backdrop-filter: blur(2px); }
  .modal { background: white; border-radius: var(--radius); width: 100%; max-width: 520px; max-height: 90vh; overflow-y: auto; box-shadow: var(--shadow-lg); }
  .modal-header { padding: 24px 24px 0; display: flex; align-items: center; justify-content: space-between; }
  .modal-title { font-family: 'Playfair Display', serif; font-size: 22px; font-weight: 700; }
  .modal-body { padding: 20px 24px 24px; }

  /* PAGE HEADER */
  .page-header { margin-bottom: 28px; }
  .page-title { font-family: 'Playfair Display', serif; font-size: 28px; font-weight: 700; color: var(--ink); }
  .page-sub { font-size: 14px; color: var(--muted); margin-top: 4px; }
  .header-actions { display: flex; gap: 10px; align-items: center; margin-top: 16px; flex-wrap: wrap; }

  /* SCROLLBAR */
  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: var(--warm-gray); }
  ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
  ::-webkit-scrollbar-thumb:hover { background: var(--muted); }

  .divider { border: none; border-top: 1.5px solid var(--border); margin: 20px 0; }
  .text-link { color: var(--crimson); cursor: pointer; font-size: 13px; text-decoration: underline; }
  .profile-card { display: flex; align-items: center; gap: 16px; background: linear-gradient(135deg, var(--crimson-dark), var(--crimson)); border-radius: var(--radius); padding: 24px; color: white; margin-bottom: 24px; }
  .profile-avatar { width: 64px; height: 64px; border-radius: 50%; background: rgba(255,255,255,0.2); display: flex; align-items: center; justify-content: center; font-family: 'Playfair Display', serif; font-size: 26px; font-weight: 700; }
  .profile-name { font-family: 'Playfair Display', serif; font-size: 22px; font-weight: 700; }
  .profile-id { font-size: 12px; opacity: 0.8; margin-top: 2px; letter-spacing: 1px; }
  .chips { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
  .chip { padding: 4px 10px; border-radius: 20px; background: rgba(255,255,255,0.2); font-size: 11px; font-weight: 600; }
  .info-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
  .info-item { background: var(--warm-gray); border-radius: var(--radius-sm); padding: 12px; }
  .info-item-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: var(--muted); }
  .info-item-val { font-size: 14px; font-weight: 600; color: var(--ink); margin-top: 2px; }
  .empty-state { text-align: center; padding: 48px 24px; color: var(--muted); }
  .empty-state-icon { font-size: 48px; margin-bottom: 12px; }
  .empty-state p { font-size: 14px; }
  .section-gap { margin-bottom: 24px; }
`;

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [users, setUsers] = useState(initialUsers);
  const [bloodStock, setBloodStock] = useState(initialBloodStock);
  const [stockBatches, setStockBatches] = useState(initialStockBatches);
  const [requests, setRequests] = useState(initialRequests);
  const [donations, setDonations] = useState(initialDonations);
  const [interests, setInterests] = useState([]);
  const [navFilters, setNavFilters] = useState(null); // {bloodGroup,location,quantity,emergency} set from navbar search
  const [currentUser, setCurrentUser] = useState(null);
  const [page, setPage] = useState("dashboard");
  const [authMode, setAuthMode] = useState("login");
  const [authRole, setAuthRole] = useState("donor");
  const [notifications, setNotifications] = useState([
    { id: 1, msg: "Welcome to LifeFlow Blood Bank!", time: "Just now" }
  ]);

  const addNotification = (msg) => {
    setNotifications(n => [{ id: Date.now(), msg, time: "Just now" }, ...n]);
  };

  // Listen for blood requests submitted from the Navbar inline form
  useEffect(() => {
    const handler = (e) => {
      setRequests(r => [...r, e.detail]);
      addNotification(`✅ Request ${e.detail.id} submitted from search bar!`);
      if (e.detail.emergency === "Urgent") addNotification(`🚨 Urgent request ${e.detail.id} flagged for priority processing!`);
    };
    window.addEventListener("navBloodRequest", handler);
    return () => window.removeEventListener("navBloodRequest", handler);
  }, []);

  const login = (identifier, password, role) => {
    const u = users.find(u =>
      u.role === role &&
      (u.email === identifier || u.username === identifier || u.id === identifier) &&
      u.password === password
    );
    if (u) {
      if (u.accountStatus === "pending_approval") return "pending";
      if (u.accountStatus === "rejected") return "rejected";
      setCurrentUser(u); setPage("dashboard"); return true;
    }
    return false;
  };

  const [navReqModal, setNavReqModal] = useState(false);

  const logout = () => { setCurrentUser(null); setPage("dashboard"); };

  if (!currentUser) {
    return (
      <>
        <style>{css}</style>
        <AuthScreen login={login} authMode={authMode} setAuthMode={setAuthMode}
          authRole={authRole} setAuthRole={setAuthRole}
          users={users} setUsers={setUsers} addNotification={addNotification} bloodStock={bloodStock} />
      </>
    );
  }

  return (
    <>
      <style>{css}</style>
      <div className="app">
        <Navbar user={currentUser} logout={logout} notifications={notifications} setPage={setPage}
          navFilters={navFilters} setNavFilters={setNavFilters} bloodStock={bloodStock}
          stockBatches={stockBatches}
          openReqModal={()=>setNavReqModal(true)} />
        <div className="main-layout">
          <Sidebar role={currentUser.role} page={page} setPage={setPage} />
          <main className="content">
            {currentUser.role === "donor" && (
              <DonorApp user={currentUser} page={page} setPage={setPage}
                donations={donations} setDonations={setDonations}
                bloodStock={bloodStock} setBloodStock={setBloodStock}
                users={users} setUsers={setUsers} addNotification={addNotification}
                requests={requests} />
            )}
            {currentUser.role === "recipient" && (
              <RecipientApp user={currentUser} page={page} setPage={setPage}
                requests={requests} setRequests={setRequests}
                bloodStock={bloodStock} addNotification={addNotification}
                users={users} setUsers={setUsers} donations={donations}
                interests={interests} setInterests={setInterests}
                navFilters={navFilters} setNavFilters={setNavFilters} />
            )}
            {currentUser.role === "doctor" && (
              <DoctorApp user={currentUser} page={page} setPage={setPage}
                requests={requests} setRequests={setRequests} addNotification={addNotification}
                users={users} setUsers={setUsers} bloodStock={bloodStock} />
            )}
            {currentUser.role === "admin" && (
              <AdminApp user={currentUser} page={page} setPage={setPage}
                users={users} setUsers={setUsers}
                bloodStock={bloodStock} setBloodStock={setBloodStock}
                stockBatches={stockBatches} setStockBatches={setStockBatches}
                requests={requests} setRequests={setRequests}
                donations={donations} addNotification={addNotification} />
            )}
          </main>
        </div>
      </div>

      {/* ── Request Blood Modal — rendered at App root so nothing intercepts events ── */}
      {navReqModal && (
        <NavRequestModal
          user={currentUser}
          bloodStock={bloodStock}
          requests={requests}
          setRequests={setRequests}
          addNotification={addNotification}
          onClose={()=>setNavReqModal(false)}
        />
      )}
    </>
  );
}

// ─── AUTH ─────────────────────────────────────────────────────────────────────
function AuthScreen({ login, authMode, setAuthMode, authRole, setAuthRole, users, setUsers, addNotification, bloodStock }) {
  const [form, setForm] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleLogin = () => {
    setError("");
    if (!form.identifier || !form.password) { setError("Please fill in all fields."); return; }
    const result = login(form.identifier, form.password, authRole);
    if (result === "pending") {
      setError("⏳ Your admin account is awaiting approval from an existing Admin. Please check back later.");
    } else if (result === "rejected") {
      setError("❌ Your admin account registration was rejected. Please contact the system administrator.");
    } else if (!result) {
      setError("Invalid credentials or role. Please check your details.");
    }
  };

  const handleRegister = () => {
    setError(""); setSuccess("");
    if (!form.username || !form.password || !form.phone) { setError("Please fill required fields."); return; }
    if (users.find(u => u.email === form.email)) { setError("Email already registered."); return; }
    if (users.find(u => u.username === form.username)) { setError("Username taken."); return; }
    if (authRole === "donor") {
      const age = form.dob ? Math.floor((Date.now() - new Date(form.dob)) / 31557600000) : 0;
      if (age < 18 || age > 60) { setError("Age must be between 18 and 60."); return; }
      if (form.weight && Number(form.weight) < 50) { setError("Minimum weight is 50 kg."); return; }
      if (!form.bloodGroup) { setError("Please select a blood group."); return; }
    }
    const id = genId(authRole);
    const newUser = {
      id,
      role: authRole,
      ...form,
      ...(authRole === "admin" ? { accountStatus: "pending_approval" } : {})
    };
    setUsers(u => [...u, newUser]);
    if (authRole === "admin") {
      setSuccess(`Admin account created! Your ID: ${id}. Your account is pending approval from an existing Admin before you can log in.`);
    } else {
      setSuccess(`Registration successful! Your ID: ${id}. Please log in.`);
    }
    setForm({});
    setAuthMode("login");
  };

  const totalDonors = users.filter(u => u.role === "donor").length;
  const totalStock = Object.values(bloodStock).reduce((a, b) => a + b, 0);

  return (
    <div className="auth-wrap">
      <div className="auth-brand">
        <div className="brand-logo">LifeFlow<span>Blood Bank</span></div>
        <p className="brand-tagline">Every drop counts. Register as a donor, find blood when you need it most, or manage the system.</p>
        <div className="brand-stats">
          <div className="bstat"><div className="bstat-num">{totalDonors}</div><div className="bstat-label">Donors</div></div>
          <div className="bstat"><div className="bstat-num">{totalStock}</div><div className="bstat-label">Units</div></div>
          <div className="bstat"><div className="bstat-num">8</div><div className="bstat-label">Groups</div></div>
        </div>
      </div>
      <div className="auth-panel">
        <div className="auth-form-wrap">
          <h1 className="auth-title">{authMode === "login" ? "Welcome back" : "Create account"}</h1>
          <p className="auth-sub">{authMode === "login" ? "Sign in to your account" : "Join the LifeFlow community"}</p>

          <div className="tab-row">
            {["donor","recipient","doctor","admin"].map(r => (
              <button key={r} className={`tab-btn${authRole === r ? " active" : ""}`} onClick={() => setAuthRole(r)}>{r}</button>
            ))}
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          {authMode === "login" ? (
            <>
              <div className="form-group">
                <label className="form-label">Email / Username / ID</label>
                <input className="form-input" placeholder="Enter identifier" value={form.identifier || ""} onChange={e => set("identifier", e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input className="form-input" type="password" placeholder="Enter password" value={form.password || ""} onChange={e => set("password", e.target.value)} onKeyDown={e => e.key === "Enter" && handleLogin()} />
              </div>
              <button className="btn btn-primary btn-full" onClick={handleLogin}>Sign In</button>
              <p style={{textAlign:"center",marginTop:16,fontSize:13,color:"var(--muted)"}}>
                No account? <span className="text-link" onClick={() => { setAuthMode("register"); setError(""); setForm({}); }}>Register here</span>
              </p>
            </>
          ) : (
            <>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Username *</label><input className="form-input" value={form.username||""} onChange={e=>set("username",e.target.value)} /></div>
                <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" value={form.name||""} onChange={e=>set("name",e.target.value)} /></div>
              </div>
              <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={form.email||""} onChange={e=>set("email",e.target.value)} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Password *</label><input className="form-input" type="password" value={form.password||""} onChange={e=>set("password",e.target.value)} /></div>
                <div className="form-group"><label className="form-label">Phone *</label><input className="form-input" value={form.phone||""} onChange={e=>set("phone",e.target.value)} /></div>
              </div>
              {authRole === "donor" && <>
                <div className="form-section">Medical & Personal Info</div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Date of Birth</label><input className="form-input" type="date" value={form.dob||""} onChange={e=>set("dob",e.target.value)} /></div>
                  <div className="form-group"><label className="form-label">Gender</label>
                    <select className="form-select" value={form.gender||""} onChange={e=>set("gender",e.target.value)}>
                      <option value="">Select</option>
                      {["Male","Female","Other"].map(g=><option key={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Blood Group *</label>
                    <select className="form-select" value={form.bloodGroup||""} onChange={e=>set("bloodGroup",e.target.value)}>
                      <option value="">Select</option>
                      {BLOOD_GROUPS.map(g=><option key={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label className="form-label">Weight (kg)</label><input className="form-input" type="number" value={form.weight||""} onChange={e=>set("weight",e.target.value)} /></div>
                </div>
                <div className="form-group"><label className="form-label">Address <span style={{fontWeight:400,textTransform:"none",letterSpacing:0,fontSize:11,color:"var(--muted)"}}>(optional)</span></label><input className="form-input" value={form.address||""} onChange={e=>set("address",e.target.value)} placeholder="City / area" /></div>
                <div className="form-group"><label className="form-label">National ID <span style={{fontWeight:400,textTransform:"none",letterSpacing:0,fontSize:11,color:"var(--muted)"}}>(optional)</span></label><input className="form-input" value={form.nationalId||""} onChange={e=>set("nationalId",e.target.value)} placeholder="Leave blank if not applicable" /></div>
              </>}
              {authRole === "doctor" && <>
                <div className="form-section">Professional Info</div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Qualification</label><input className="form-input" value={form.qualification||""} onChange={e=>set("qualification",e.target.value)} /></div>
                  <div className="form-group"><label className="form-label">Hospital</label><input className="form-input" value={form.hospital||""} onChange={e=>set("hospital",e.target.value)} /></div>
                </div>
              </>}
              <button className="btn btn-primary btn-full" style={{marginTop:8}} onClick={handleRegister}>Create Account</button>
              <p style={{textAlign:"center",marginTop:16,fontSize:13,color:"var(--muted)"}}>
                Have account? <span className="text-link" onClick={() => { setAuthMode("login"); setError(""); setForm({}); }}>Sign in</span>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── NAVBAR ───────────────────────────────────────────────────────────────────
const NAV_SEARCH_ITEMS = {
  donor:     [["dashboard","Dashboard"],["profile","My Profile"],["donate","Donate Blood"],["history","History"]],
  recipient: [["dashboard","Dashboard"],["profile","My Profile"],["search","Find Blood"],["request","Request Blood"],["myrequests","My Requests"]],
  doctor:    [["dashboard","Dashboard"],["profile","My Profile"],["requests","Blood Requests"],["bloodrequest","Request Blood"]],
  admin:     [["dashboard","Dashboard"],["stock","Blood Stock"],["donors","Donors"],["recipients","Recipients"],["doctors","Doctors"],["allrequests","All Requests"],["pendingadmins","Pending Admins"]],
};

function Navbar({ user, logout, notifications, setPage, navFilters, setNavFilters, bloodStock, stockBatches, openReqModal }) {
  const [showNotif, setShowNotif] = useState(false);
  const [showUser,  setShowUser]  = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  const [bg, setBg]       = useState("");
  const [loc, setLoc]     = useState("");
  const [qty, setQty]     = useState("");
  const [emerg, setEmerg] = useState("");
  const [quickResults, setQuickResults] = useState(null);

  const [pageQ, setPageQ]             = useState("");
  const [pageResults, setPageResults] = useState([]);
  const pages = NAV_SEARCH_ITEMS[user.role] || [];
  const isBloodRole = ["recipient","donor","doctor"].includes(user.role);
  const isRecipient = user.role === "recipient";
  const isDonor     = user.role === "donor";
  const today       = new Date().toISOString().split("T")[0];

  const handlePageSearch = (val) => {
    setPageQ(val);
    if (!val.trim()) { setPageResults([]); return; }
    const q = val.toLowerCase();
    setPageResults(pages.filter(([, label]) => label.toLowerCase().includes(q)));
  };

  const goTo = (id) => {
    setPage(id);
    setPageQ(""); setPageResults([]);
    setShowSearch(false);
  };

  const clearBloodSearch = () => { setBg(""); setLoc(""); setQty(""); setEmerg(""); setQuickResults(null); };

  const runBloodSearch = () => {
    if (isRecipient) {
      setNavFilters({ bloodGroup: bg, location: loc, quantity: qty, emergency: emerg });
      setPage("search");
      setShowSearch(false);
    } else {
      const groups = bg ? [bg] : BLOOD_GROUPS;
      const res = groups.map(g => {
        // Filter batches by group and optionally by location
        const batches = stockBatches
          ? stockBatches.filter(b =>
              b.bloodGroup === g &&
              (!loc || (b.collectionLocation||"").toLowerCase().includes(loc.toLowerCase()))
            )
          : [];
        const q = batches.reduce((s, b) => s + b.units, 0);
        const totalQ = bloodStock[g] || 0;
        const ok = !qty || q >= Number(qty);
        const locations = [...new Set(batches.map(b => b.collectionLocation).filter(Boolean))];
        return { bg: g, qty: q, totalQ, ok, locations };
      }).filter(r => (!qty || r.ok) && (!loc || r.qty > 0));
      setQuickResults(res);
    }
  };

  const closeAll = () => { setShowNotif(false); setShowUser(false); setShowSearch(false); setPageResults([]); };

  const inputBase = {
    border: "1.5px solid var(--border)", borderRadius: "var(--radius-sm)",
    fontFamily: "'DM Sans',sans-serif", fontSize: 13, outline: "none",
    color: "var(--ink)", background: "white",
  };

  return (
    <>
      {(showNotif || showUser || showSearch || pageResults.length > 0) && (
        <div style={{position:"fixed",inset:0,zIndex:90}} onClick={closeAll} />
      )}

      <nav className="navbar">
        {/* Brand */}
        <div className="nav-brand" onClick={() => goTo("dashboard")}
          style={{cursor:"pointer",userSelect:"none",flexShrink:0}}>
          <span>🩸</span> LifeFlow
        </div>

        {/* ── Search area ── */}
        <div style={{flex:1,maxWidth:380,margin:"0 16px",position:"relative"}} onClick={e=>e.stopPropagation()}>

          {isBloodRole ? (
            /* ── Blood availability search bar (recipient / donor / doctor) ── */
            <>
              <div
                onClick={() => { setShowSearch(s => !s); setQuickResults(null); }}
                style={{display:"flex",alignItems:"center",gap:8,padding:"7px 14px",border:"1.5px solid "+(showSearch?"var(--crimson)":"var(--border)"),borderRadius:"var(--radius-sm)",background:showSearch?"white":"var(--warm-gray)",cursor:"pointer",transition:"all .2s",userSelect:"none"}}>
                <span style={{color:"var(--muted)",display:"flex",flexShrink:0}}><Icon name="search" size={15}/></span>
                <span style={{fontSize:13,color:(bg||loc||qty||emerg)?"var(--ink)":"var(--muted)",flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                  {bg||loc||qty||emerg
                    ? [bg,loc&&`📍${loc}`,qty&&`${qty}u`,emerg].filter(Boolean).join(" · ")
                    : "Search blood availability…"}
                </span>
                {(bg||loc||qty||emerg) && (
                  <span onClick={e=>{e.stopPropagation();clearBloodSearch();}}
                    style={{color:"var(--muted)",display:"flex",padding:2,borderRadius:4,cursor:"pointer",flexShrink:0}}
                    title="Clear filters">
                    <Icon name="x" size={13}/>
                  </span>
                )}
                <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2.5" style={{flexShrink:0,transform:showSearch?"rotate(180deg)":"none",transition:"transform .2s"}}><polyline points="6 9 12 15 18 9"/></svg>
              </div>

              {/* Filter + results dropdown */}
              {showSearch && (
                <div style={{position:"absolute",top:"calc(100% + 8px)",left:0,right:0,background:"white",border:"1.5px solid var(--border)",borderRadius:"var(--radius)",boxShadow:"var(--shadow-lg)",zIndex:200,padding:16}}>

                  {/* Blood group chips */}
                  <div style={{marginBottom:14}}>
                    <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1.5,color:"var(--muted)",marginBottom:8}}>Blood Group</div>
                    <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                      {BLOOD_GROUPS.map(g => (
                        <button key={g} onClick={()=>{setBg(bg===g?"":g);setQuickResults(null);}}
                          style={{padding:"4px 12px",borderRadius:20,border:`1.5px solid ${bg===g?"var(--crimson)":"var(--border)"}`,background:bg===g?"var(--crimson)":"white",color:bg===g?"white":"var(--ink)",fontWeight:bg===g?700:400,fontSize:13,cursor:"pointer",transition:"all .15s",fontFamily:"'DM Sans',sans-serif"}}>
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Location + Quantity */}
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14,alignItems:"start"}}>
                    <div style={{display:"flex",flexDirection:"column"}}>
                      <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1.5,color:"var(--muted)",marginBottom:6}}>Location</div>
                      <input value={loc} onChange={e=>{setLoc(e.target.value);setQuickResults(null);}} placeholder="City or area…"
                        style={{...inputBase,width:"100%",padding:"8px 10px",flex:1}} />
                    </div>
                    <div style={{display:"flex",flexDirection:"column"}}>
                      <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1.5,color:"var(--muted)",marginBottom:6}}>Quantity (bags)</div>
                      <input value={qty} onChange={e=>{setQty(e.target.value);setQuickResults(null);}} type="number" min="1" placeholder="e.g. 2"
                        style={{...inputBase,width:"100%",padding:"8px 10px",flex:1}} />
                    </div>
                  </div>

                  {/* Emergency Level */}
                  <div style={{marginBottom:14}}>
                    <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1.5,color:"var(--muted)",marginBottom:8}}>Emergency Level</div>
                    <div style={{display:"flex",gap:8}}>
                      {["Normal","Urgent","In Future"].map(e => (
                        <button key={e} onClick={()=>{setEmerg(emerg===e?"":e);setQuickResults(null);}}
                          style={{flex:1,padding:"7px 4px",borderRadius:"var(--radius-sm)",border:`1.5px solid ${emerg===e?(e==="Urgent"?"var(--crimson)":e==="In Future"?"var(--info)":"var(--success)"):"var(--border)"}`,background:emerg===e?(e==="Urgent"?"#FFE8EC":e==="In Future"?"#E8F0FF":"#E8FFF0"):"white",color:emerg===e?(e==="Urgent"?"var(--crimson)":e==="In Future"?"var(--info)":"var(--success)"):"var(--muted)",fontWeight:emerg===e?700:400,fontSize:12,cursor:"pointer",transition:"all .15s",fontFamily:"'DM Sans',sans-serif"}}>
                          {e==="Urgent"?"🚨 Urgent":e==="In Future"?"📅 In Future":"✓ Normal"}
                        </button>
                      ))}
                    </div>
                    {emerg==="In Future" && (
                      <div style={{marginTop:8,fontSize:12,color:"var(--info)",background:"#EEF4FF",borderRadius:6,padding:"8px 10px",lineHeight:1.5}}>
                        {isRecipient
                          ? "Schedule a future date — if blood is available, contact matched donors directly from your dashboard."
                          : "Shows future-scheduled blood needs. Recipients can express interest and contact donors when their date arrives."}
                      </div>
                    )}
                  </div>

                  {/* Stock quick-preview (single group selected) */}
                  {bg && !quickResults && (
                    <div style={{marginBottom:14,padding:"10px 12px",background:"var(--warm-gray)",borderRadius:"var(--radius-sm)",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                      <span style={{fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:700,color:"var(--crimson)"}}>{bg}</span>
                      <span style={{fontSize:13,fontWeight:600,color:(bloodStock[bg]||0)===0?"var(--crimson)":(bloodStock[bg]||0)<4?"var(--warning)":"var(--success)"}}>
                        {bloodStock[bg]||0} bags &nbsp;·&nbsp; {stockStatus(bloodStock[bg]||0)}
                      </span>
                    </div>
                  )}

                  {/* Inline results (donor / doctor) */}
                  {quickResults && (
                    <div style={{marginBottom:14}}>
                      <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1.5,color:"var(--muted)",marginBottom:8}}>
                        Results — {quickResults.length} group{quickResults.length!==1?"s":""}
                        {loc && <span style={{fontWeight:400,textTransform:"none",letterSpacing:0,marginLeft:6}}>near "{loc}"</span>}
                      </div>
                      {quickResults.length === 0 && (
                        <div style={{fontSize:13,color:"var(--muted)",padding:"12px 0"}}>No stock found{loc ? ` at "${loc}"` : ""} matching your filters.</div>
                      )}
                      <div style={{display:"flex",flexDirection:"column",gap:8}}>
                        {quickResults.map(({bg:g, qty:q, locations})=>(
                          <div key={g} style={{display:"flex",alignItems:"flex-start",gap:12,padding:"10px 12px",borderRadius:"var(--radius-sm)",border:`1.5px solid ${q===0?"#FFB0B0":q<4?"#FFD0A0":"var(--border)"}`,background:q===0?"#FFF5F5":q<4?"#FFFBF0":"#F5FFF8"}}>
                            <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,fontWeight:700,color:"var(--crimson)",minWidth:36}}>{g}</div>
                            <div style={{flex:1}}>
                              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:2}}>
                                <span style={{fontSize:14,fontWeight:700,color:"var(--ink)"}}>{q} bag{q!==1?"s":""}</span>
                                <span style={{fontSize:10,fontWeight:700,padding:"2px 6px",borderRadius:20,background:q===0?"#FFE8EC":q<4?"#FFF0E8":"#E8FFF0",color:q===0?"var(--crimson)":q<4?"var(--warning)":"var(--success)"}}>
                                  {q===0?"Out of Stock":q<4?"Low":"Available"}
                                </span>
                              </div>
                              {locations.length > 0 && (
                                <div style={{fontSize:11,color:"var(--muted)"}}>
                                  📍 {locations.join("  ·  ")}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div style={{display:"flex",gap:8}}>
                    <button onClick={runBloodSearch}
                      style={{flex:1,padding:"10px",background:"var(--crimson)",color:"white",border:"none",borderRadius:"var(--radius-sm)",fontWeight:700,fontSize:13,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8,fontFamily:"'DM Sans',sans-serif"}}>
                      <Icon name="search" size={15}/>
                      {isRecipient ? "Search & Go to Results" : "Check Availability"}
                    </button>
                    {(bg||loc||qty||emerg||quickResults) && (
                      <button onClick={clearBloodSearch}
                        style={{padding:"10px 14px",background:"var(--warm-gray)",color:"var(--muted)",border:"1.5px solid var(--border)",borderRadius:"var(--radius-sm)",fontWeight:600,fontSize:13,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>
                        Clear
                      </button>
                    )}
                  </div>

                  {/* Quick shortcuts below actions */}
                  <div style={{marginTop:10,paddingTop:10,borderTop:"1px solid var(--border)",display:"flex",flexDirection:"column",gap:6}}>
                    {isRecipient && (
                      <button onClick={()=>goTo("request")}
                        style={{display:"flex",alignItems:"center",gap:8,width:"100%",padding:"9px 14px",background:"#FFE8EC",border:"1.5px solid #F5C0C8",borderRadius:"var(--radius-sm)",color:"var(--crimson)",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>
                        <Icon name="heart" size={14}/> Request Blood →
                      </button>
                    )}
                    {isDonor && (
                      <>
                        <button onClick={()=>goTo("donate")}
                          style={{display:"flex",alignItems:"center",gap:8,width:"100%",padding:"9px 14px",background:"#E8FFF0",border:"1.5px solid #B8E6CC",borderRadius:"var(--radius-sm)",color:"var(--success)",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>
                          <Icon name="heart" size={14}/> Donate Now →
                        </button>
                        {/* Request Blood → opens modal at App root */}
                        <button onClick={()=>{ setShowSearch(false); openReqModal(); }}
                          style={{display:"flex",alignItems:"center",gap:8,width:"100%",padding:"9px 14px",background:"#FFE8EC",border:"1.5px solid #F5C0C8",borderRadius:"var(--radius-sm)",color:"var(--crimson)",fontWeight:700,fontSize:13,cursor:"pointer",fontFamily:"'DM Sans',sans-serif"}}>
                          <Icon name="clipboard" size={14}/> Request Blood for a Patient →
                        </button>
                      </>
                    )}
                    {!isRecipient && !isDonor && (
                      <div style={{fontSize:11,color:"var(--muted)",textAlign:"center"}}>
                        ℹ️ To request blood, a Recipient account is needed.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* ── Page search for other roles ── */
            <>
              <div style={{position:"relative",display:"flex",alignItems:"center"}}>
                <span style={{position:"absolute",left:12,color:"var(--muted)",pointerEvents:"none",display:"flex"}}><Icon name="search" size={15}/></span>
                <input value={pageQ} onChange={e=>handlePageSearch(e.target.value)} onFocus={e=>handlePageSearch(e.target.value)}
                  placeholder="Search pages…"
                  style={{width:"100%",padding:"8px 12px 8px 36px",border:"1.5px solid var(--border)",borderRadius:"var(--radius-sm)",fontSize:13,fontFamily:"'DM Sans',sans-serif",background:"var(--warm-gray)",outline:"none"}} />
                {pageQ && <button onClick={()=>{setPageQ("");setPageResults([]);}}
                  style={{position:"absolute",right:10,background:"none",border:"none",cursor:"pointer",color:"var(--muted)",display:"flex",padding:2}}><Icon name="x" size={14}/></button>}
              </div>
              {pageResults.length > 0 && (
                <div style={{position:"absolute",top:"calc(100% + 6px)",left:0,right:0,background:"white",border:"1.5px solid var(--border)",borderRadius:"var(--radius)",boxShadow:"var(--shadow-lg)",zIndex:200,overflow:"hidden"}}>
                  {pageResults.map(([id, label]) => (
                    <button key={id} onClick={()=>goTo(id)}
                      style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"10px 14px",background:"none",border:"none",cursor:"pointer",fontSize:13,fontFamily:"'DM Sans',sans-serif",textAlign:"left",borderBottom:"1px solid var(--border)"}}
                      onMouseEnter={e=>e.currentTarget.style.background="var(--warm-gray)"}
                      onMouseLeave={e=>e.currentTarget.style.background="none"}>
                      <Icon name="search" size={13}/> {label}
                    </button>
                  ))}
                </div>
              )}
              {pageQ && pageResults.length===0 && (
                <div style={{position:"absolute",top:"calc(100% + 6px)",left:0,right:0,background:"white",border:"1.5px solid var(--border)",borderRadius:"var(--radius)",boxShadow:"var(--shadow-lg)",zIndex:200,padding:"12px 14px",fontSize:13,color:"var(--muted)"}}>
                  No pages found for "{pageQ}"
                </div>
              )}
            </>
          )}
        </div>

        {/* Right icons */}
        <div className="nav-right" style={{gap:8}}>

          {/* Notifications */}
          <div style={{position:"relative"}}>
            <button className="btn btn-ghost btn-sm" onClick={e=>{e.stopPropagation();setShowNotif(s=>!s);setShowUser(false);setShowSearch(false);}}
              style={{position:"relative",width:38,height:38,padding:0,display:"flex",alignItems:"center",justifyContent:"center",borderRadius:"50%"}}>
              <Icon name="bell" size={17}/>
              {notifications.length > 0 && <span style={{position:"absolute",top:6,right:6,width:8,height:8,borderRadius:"50%",background:"var(--crimson)"}}></span>}
            </button>
            {showNotif && (
              <div style={{position:"absolute",right:0,top:"calc(100% + 8px)",width:300,background:"white",border:"1.5px solid var(--border)",borderRadius:"var(--radius)",boxShadow:"var(--shadow-lg)",zIndex:200,maxHeight:340,overflowY:"auto"}} onClick={e=>e.stopPropagation()}>
                <div style={{padding:"12px 16px",borderBottom:"1px solid var(--border)",fontWeight:700,fontSize:13,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  Notifications <span style={{fontSize:11,background:"#FFE8EC",color:"var(--crimson)",padding:"2px 7px",borderRadius:20,fontWeight:700}}>{notifications.length}</span>
                </div>
                {notifications.slice(0,8).map(n => (
                  <div key={n.id} style={{padding:"10px 16px",borderBottom:"1px solid var(--border)",fontSize:13}}>
                    <div>{n.msg}</div>
                    <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{n.time}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* User avatar + dropdown */}
          <div style={{position:"relative"}}>
            <button onClick={e=>{e.stopPropagation();setShowUser(s=>!s);setShowNotif(false);setShowSearch(false);}}
              style={{display:"flex",alignItems:"center",gap:8,background:"none",border:"none",cursor:"pointer",padding:"4px 8px",borderRadius:"var(--radius-sm)",transition:"background .15s"}}
              onMouseEnter={e=>e.currentTarget.style.background="var(--warm-gray)"}
              onMouseLeave={e=>e.currentTarget.style.background="none"}>
              <div className="avatar">{(user.name||user.username||"U").slice(0,2).toUpperCase()}</div>
              <div style={{textAlign:"left"}}>
                <div className="nav-name">{user.name||user.username}</div>
                <span className={`role-badge role-${user.role}`}>{user.role}</span>
              </div>
              <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2.5" style={{marginLeft:2,flexShrink:0}}><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            {showUser && (
              <div style={{position:"absolute",right:0,top:"calc(100% + 8px)",width:220,background:"white",border:"1.5px solid var(--border)",borderRadius:"var(--radius)",boxShadow:"var(--shadow-lg)",zIndex:200,overflow:"hidden"}} onClick={e=>e.stopPropagation()}>
                <div style={{padding:"14px 16px",borderBottom:"1px solid var(--border)",background:"var(--warm-gray)"}}>
                  <div style={{fontWeight:700,fontSize:14}}>{user.name||user.username}</div>
                  <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>{user.email||user.id}</div>
                  <span className={`role-badge role-${user.role}`} style={{marginTop:6,display:"inline-block"}}>{user.role}</span>
                </div>
                <button onClick={()=>{goTo("profile");setShowUser(false);}}
                  style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"11px 16px",background:"none",border:"none",cursor:"pointer",fontSize:13,fontFamily:"'DM Sans',sans-serif",borderBottom:"1px solid var(--border)"}}
                  onMouseEnter={e=>e.currentTarget.style.background="var(--warm-gray)"}
                  onMouseLeave={e=>e.currentTarget.style.background="none"}>
                  <Icon name="user" size={15}/> My Profile
                </button>
                <button onClick={()=>{goTo("dashboard");setShowUser(false);}}
                  style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"11px 16px",background:"none",border:"none",cursor:"pointer",fontSize:13,fontFamily:"'DM Sans',sans-serif",borderBottom:"1px solid var(--border)"}}
                  onMouseEnter={e=>e.currentTarget.style.background="var(--warm-gray)"}
                  onMouseLeave={e=>e.currentTarget.style.background="none"}>
                  <Icon name="activity" size={15}/> Dashboard
                </button>
                <button onClick={logout}
                  style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"11px 16px",background:"none",border:"none",cursor:"pointer",fontSize:13,fontFamily:"'DM Sans',sans-serif",color:"var(--crimson)",fontWeight:600}}
                  onMouseEnter={e=>e.currentTarget.style.background="#FFE8EC"}
                  onMouseLeave={e=>e.currentTarget.style.background="none"}>
                  <Icon name="logout" size={15}/> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>
    </>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
function Sidebar({ role, page, setPage }) {
  const menus = {
    donor: [["dashboard","activity","Dashboard"],["profile","user","My Profile"],["donate","heart","Donate Blood"],["history","clipboard","History"]],
    recipient: [["dashboard","activity","Dashboard"],["profile","user","My Profile"],["search","search","Find Blood"],["request","heart","Request Blood"],["myrequests","clipboard","My Requests"]],
    doctor: [["dashboard","activity","Dashboard"],["profile","user","My Profile"],["requests","clipboard","Blood Requests"],["bloodrequest","heart","Request Blood"]],
    admin: [["dashboard","activity","Dashboard"],["stock","drop","Blood Stock"],["donors","user","Donors"],["recipients","user","Recipients"],["doctors","shield","Doctors"],["allrequests","clipboard","All Requests"],["pendingadmins","shield","Pending Admins"]],
  };
  return (
    <aside className="sidebar">
      <div className="sidebar-label">Menu</div>
      {(menus[role] || []).map(([id, icon, label]) => (
        <button key={id} className={`sidebar-link${page === id ? " active" : ""}`} onClick={() => setPage(id)}>
          <Icon name={icon} size={16} />{label}
        </button>
      ))}
    </aside>
  );
}

// ─── DONOR APP ────────────────────────────────────────────────────────────────
function DonorApp({ user, page, setPage, donations, setDonations, bloodStock, setBloodStock, users, setUsers, addNotification, requests }) {
  const myDonations = donations.filter(d => d.donorId === user.id);
  const myRequests  = (requests||[]).filter(r => r.recipientId === user.id);

  if (page === "profile") return <DonorProfile user={user} users={users} setUsers={setUsers} />;
  if (page === "donate") return <DonateForm user={user} bloodStock={bloodStock} setBloodStock={setBloodStock} donations={donations} setDonations={setDonations} addNotification={addNotification} />;
  if (page === "history") return (
    <div>
      <div className="page-header"><h1 className="page-title">History</h1><p className="page-sub">Your donation records and blood request statuses</p></div>

      {/* ── Donation Records ── */}
      <div style={{marginBottom:24}}>
        <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:700,marginBottom:12,display:"flex",alignItems:"center",gap:8}}>
          <span style={{width:28,height:28,borderRadius:8,background:"#FFE8EC",color:"var(--crimson)",display:"inline-flex",alignItems:"center",justifyContent:"center"}}><Icon name="heart" size={15}/></span>
          Donation Records
        </h3>
        {myDonations.length === 0
          ? <div className="empty-state card" style={{padding:28}}><div className="empty-state-icon">🩸</div><p>No donations yet. Be a hero — donate today!</p></div>
          : (
            <div className="card"><div className="table-wrap"><table>
              <thead>
                <tr><th>ID</th><th>Blood Group</th><th>Units</th><th>Date</th><th>Hospital</th><th>Status</th></tr>
              </thead>
              <tbody>{myDonations.map(d => (
                <tr key={d.id}>
                  <td style={{fontWeight:600,fontSize:12,color:"var(--muted)"}}>{d.id}</td>
                  <td><BloodBadge bg={d.bloodGroup}/></td>
                  <td>{d.units} bag{d.units>1?"s":""}</td>
                  <td>{d.date}</td>
                  <td>{d.hospital}</td>
                  <td>
                    <span className="status" style={{background:"#E8FFF0",color:"var(--success)"}}>
                      ✓ {d.status||"Completed"}
                    </span>
                  </td>
                </tr>
              ))}</tbody>
            </table></div></div>
          )
        }
      </div>

      {/* ── Blood Request Status ── */}
      <div>
        <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:700,marginBottom:12,display:"flex",alignItems:"center",gap:8}}>
          <span style={{width:28,height:28,borderRadius:8,background:"#E8F0FF",color:"var(--info)",display:"inline-flex",alignItems:"center",justifyContent:"center"}}><Icon name="clipboard" size={15}/></span>
          Blood Request Status
        </h3>
        {myRequests.length === 0
          ? <div className="card" style={{padding:28,textAlign:"center",color:"var(--muted)",fontSize:14}}>No blood requests submitted yet.</div>
          : (
            <div className="card"><div className="table-wrap"><table>
              <thead>
                <tr><th>Request ID</th><th>Patient</th><th>Blood</th><th>Qty</th><th>Hospital</th><th>Emergency</th><th>Required Date</th><th>Status</th><th>Remarks</th></tr>
              </thead>
              <tbody>{myRequests.map(r => (
                <tr key={r.id}>
                  <td style={{fontWeight:600,fontSize:12,color:"var(--muted)"}}>{r.id}</td>
                  <td>{r.patientName}</td>
                  <td><BloodBadge bg={r.bloodGroup}/></td>
                  <td>{r.quantity} bag{r.quantity>1?"s":""}</td>
                  <td>{r.hospital}</td>
                  <td><EmergencyBadge e={r.emergency}/></td>
                  <td>{r.requiredDate}</td>
                  <td><StatusBadge s={r.status}/></td>
                  <td style={{fontSize:12,color:"var(--muted)",maxWidth:140}}>{r.remarks||"—"}</td>
                </tr>
              ))}</tbody>
            </table></div></div>
          )
        }
      </div>
    </div>
  );

  // Dashboard
  const lastDon = myDonations.slice(-1)[0];
  const canDonate = !lastDon || daysSince(lastDon.date) >= 90;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Donor Dashboard</h1><p className="page-sub">Welcome back, {user.name || user.username}</p></div>
      <div className="profile-card">
        <div className="profile-avatar">{(user.name||"D").slice(0,2).toUpperCase()}</div>
        <div style={{flex:1}}>
          <div className="profile-name">{user.name || user.username}</div>
          <div className="profile-id">{user.id}</div>
          <div className="chips">
            {user.bloodGroup && <span className="chip">🩸 {user.bloodGroup}</span>}
            {user.phone && <span className="chip">📞 {user.phone}</span>}
            {user.address && <span className="chip">📍 {user.address}</span>}
          </div>
        </div>
        {canDonate && (
          <button onClick={() => setPage("donate")}
            style={{flexShrink:0,padding:"10px 20px",background:"white",color:"var(--crimson)",border:"none",borderRadius:"var(--radius-sm)",fontWeight:700,fontSize:14,cursor:"pointer",display:"flex",alignItems:"center",gap:8,fontFamily:"'DM Sans',sans-serif",boxShadow:"0 2px 12px rgba(0,0,0,0.12)"}}>
            <Icon name="heart" size={16}/> Donate Now
          </button>
        )}
      </div>
      <div className="stat-grid">
        <StatCard icon="heart" color="red" num={myDonations.length} label="Total Donations" />
        <StatCard icon="drop" color="blue" num={myDonations.reduce((a,d)=>a+d.units,0)} label="Bags Donated" />
        <StatCard icon="activity" color="green" num={canDonate ? "Eligible" : "Wait"} label="Donation Status" />
      </div>
      {!canDonate && lastDon && (
        <div className="alert alert-info">Next eligible donation: <strong>{daysAdd(lastDon.date, 90)}</strong>. Minimum 90 days between donations.</div>
      )}
      {canDonate && (
        <div style={{background:"linear-gradient(135deg,#E8FFF0,#F0FFF8)",border:"1.5px solid #B8E6CC",borderRadius:"var(--radius)",padding:20,display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,flexWrap:"wrap"}}>
          <div>
            <div style={{fontWeight:700,fontSize:15,color:"var(--success)"}}>✅ You are eligible to donate blood today!</div>
            <div style={{fontSize:13,color:"var(--muted)",marginTop:4}}>Your donation could save up to 3 lives. Every drop counts.</div>
          </div>
          <button onClick={() => setPage("donate")} className="btn btn-success">
            <Icon name="heart" size={16}/> Donate Now
          </button>
        </div>
      )}
    </div>
  );
}

function DonorProfile({ user, users, setUsers }) {
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({ ...user });
  const [pwForm, setPwForm] = useState({ current: "", newPw: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [success, setSuccess] = useState("");

  const save = () => {
    setUsers(us => us.map(u => u.id === user.id ? { ...u, ...form } : u));
    Object.assign(user, form);
    setSuccess("Profile updated!"); setEdit(false);
    setTimeout(() => setSuccess(""), 3000);
  };

  const changePassword = () => {
    setPwError(""); setPwSuccess("");
    if (!pwForm.current || !pwForm.newPw || !pwForm.confirm) { setPwError("All password fields are required."); return; }
    if (pwForm.current !== user.password) { setPwError("Current password is incorrect."); return; }
    if (pwForm.newPw.length < 6) { setPwError("New password must be at least 6 characters."); return; }
    if (pwForm.newPw !== pwForm.confirm) { setPwError("New password and confirmation do not match."); return; }
    setUsers(us => us.map(u => u.id === user.id ? { ...u, password: pwForm.newPw } : u));
    user.password = pwForm.newPw;
    setPwSuccess("Password changed successfully!");
    setPwForm({ current: "", newPw: "", confirm: "" });
    setTimeout(() => setPwSuccess(""), 4000);
  };

  return (
    <div>
      <div className="page-header"><h1 className="page-title">My Profile</h1></div>
      {success && <div className="alert alert-success">{success}</div>}

      {/* ── Personal Information Card ── */}
      <div className="card" style={{marginBottom:20}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <h3 className="card-title">Personal Information</h3>
          <button className="btn btn-outline btn-sm" onClick={() => { setEdit(e => !e); setForm({...user}); }}>
            <Icon name="edit" size={14}/>{edit ? "Cancel" : "Edit Profile"}
          </button>
        </div>
        {edit ? (
          <>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" value={form.name||""} onChange={e=>setForm(f=>({...f,name:e.target.value}))} /></div>
              <div className="form-group"><label className="form-label">User Name</label><input className="form-input" value={form.username||""} onChange={e=>setForm(f=>({...f,username:e.target.value}))} /></div>
            </div>
            <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={form.email||""} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="example@email.com" /></div>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone||""} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} /></div>
              <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={form.address||""} onChange={e=>setForm(f=>({...f,address:e.target.value}))} /></div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input className="form-input" type="date"
                  max={new Date(Date.now()-18*31557600000).toISOString().split("T")[0]}
                  value={form.dob||""} onChange={e=>setForm(f=>({...f,dob:e.target.value}))} />
              </div>
              <div className="form-group"><label className="form-label">Gender</label>
                <select className="form-select" value={form.gender||""} onChange={e=>setForm(f=>({...f,gender:e.target.value}))}>
                  <option value="">Select</option>
                  {["Male","Female","Other"].map(g=><option key={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group"><label className="form-label">Weight (kg)</label><input className="form-input" type="number" value={form.weight||""} onChange={e=>setForm(f=>({...f,weight:e.target.value}))} /></div>
              <div className="form-group"><label className="form-label">Last Donation</label><input className="form-input" type="date" value={form.lastDonation||""} onChange={e=>setForm(f=>({...f,lastDonation:e.target.value}))} /></div>
            </div>
            <div style={{display:"flex",gap:10}}>
              <button className="btn btn-primary" onClick={save}>Save Changes</button>
              <button className="btn btn-ghost" onClick={()=>setEdit(false)}>Cancel</button>
            </div>
          </>
        ) : (
          <div className="info-grid">
            {[
              ["Donor ID",    user.id],
              ["User Name",   user.username],
              ["Full Name",   user.name||"—"],
              ["Email",       user.email||"—"],
              ["Phone",       user.phone||"—"],
              ["Date of Birth", user.dob||"—"],
              ["Age",         user.dob ? Math.floor((Date.now()-new Date(user.dob))/31557600000)+" years" : "—"],
              ["Gender",      user.gender||"—"],
              ["Blood Group", user.bloodGroup||"—"],
              ["Weight",      user.weight ? user.weight+" kg" : "—"],
              ["Address",     user.address||"—"],
              ["Last Donation", user.lastDonation||"—"],
              ["National ID", user.nationalId||"—"],
            ].map(([l,v])=>(
              <div key={l} className="info-item">
                <div className="info-item-label">{l}</div>
                <div className="info-item-val">{v}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Change Password Card ── */}
      <div className="card">
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
          <div style={{width:36,height:36,borderRadius:10,background:"#FFE8EC",color:"var(--crimson)",display:"flex",alignItems:"center",justifyContent:"center"}}>
            <Icon name="shield" size={18}/>
          </div>
          <div>
            <h3 className="card-title" style={{marginBottom:0}}>Change Password</h3>
            <p style={{fontSize:12,color:"var(--muted)",marginTop:2}}>Choose a strong password of at least 6 characters</p>
          </div>
        </div>
        {pwError && <div className="alert alert-error">{pwError}</div>}
        {pwSuccess && <div className="alert alert-success">{pwSuccess}</div>}
        <div className="form-group">
          <label className="form-label">Current Password</label>
          <input className="form-input" type="password" placeholder="Enter current password"
            value={pwForm.current} onChange={e=>setPwForm(f=>({...f,current:e.target.value}))} />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">New Password</label>
            <input className="form-input" type="password" placeholder="Min. 6 characters"
              value={pwForm.newPw} onChange={e=>setPwForm(f=>({...f,newPw:e.target.value}))} />
          </div>
          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input className="form-input" type="password" placeholder="Repeat new password"
              value={pwForm.confirm} onChange={e=>setPwForm(f=>({...f,confirm:e.target.value}))} />
          </div>
        </div>
        {/* Strength indicator */}
        {pwForm.newPw.length > 0 && (
          <div style={{marginBottom:12}}>
            <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,color:"var(--muted)",marginBottom:4}}>
              Strength: <span style={{color: pwForm.newPw.length<6?"var(--crimson)":pwForm.newPw.length<10?"var(--warning)":"var(--success)"}}>
                {pwForm.newPw.length<6?"Weak":pwForm.newPw.length<10?"Fair":"Strong"}
              </span>
            </div>
            <div style={{height:4,borderRadius:2,background:"var(--border)",overflow:"hidden"}}>
              <div style={{height:"100%",borderRadius:2,transition:"width .3s, background .3s",
                width: pwForm.newPw.length<6?"30%":pwForm.newPw.length<10?"65%":"100%",
                background: pwForm.newPw.length<6?"var(--crimson)":pwForm.newPw.length<10?"var(--warning)":"var(--success)"
              }}/>
            </div>
          </div>
        )}
        <button className="btn btn-primary" onClick={changePassword}>
          <Icon name="shield" size={16}/>Update Password
        </button>
      </div>
    </div>
  );
}

function DonateForm({ user, bloodStock, setBloodStock, donations, setDonations, addNotification }) {
  const todayStr = new Date().toISOString().split("T")[0];
  const [form, setForm] = useState({ bloodGroup: user.bloodGroup || "", units: 1, hospital: "", weight: user.weight || "", givingDate: todayStr, medHistory: "", diseases: "", medications: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const myDonations = donations.filter(d => d.donorId === user.id);
  const lastDon = myDonations.slice(-1)[0];
  const canDonate = !lastDon || daysSince(lastDon.date) >= 90;

  const submit = () => {
    setError("");
    if (!form.bloodGroup || !form.hospital) { setError("Please fill all required fields."); return; }
    if (!form.medHistory.trim()) { setError("Medical History is required."); return; }
    if (!form.givingDate) { setError("Please select the blood giving date."); return; }
    if (form.givingDate > todayStr) { setError("Blood giving date cannot be in the future."); return; }
    if (Number(form.weight) < 50) { setError("Minimum weight is 50 kg to donate."); return; }
    if (!canDonate) { setError("You must wait 90 days between donations."); return; }
    const newDon = { id: genDonId(), donorId: user.id, donorName: user.name || user.username, bloodGroup: form.bloodGroup, units: Number(form.units), date: form.givingDate, hospital: form.hospital, status: "Completed" };
    setDonations(d => [...d, newDon]);
    setBloodStock(s => ({ ...s, [form.bloodGroup]: (s[form.bloodGroup] || 0) + Number(form.units) }));
    user.lastDonation = form.givingDate;
    addNotification(`Donation recorded! ${form.units} bag(s) of ${form.bloodGroup} added to stock.`);
    setSuccess(`Thank you! Donation ${newDon.id} recorded successfully.`);
    setForm(f => ({ ...f, hospital: "", medHistory: "", diseases: "", medications: "", givingDate: todayStr }));
  };

  return (
    <div>
      <div className="page-header"><h1 className="page-title">Donate Blood</h1><p className="page-sub">Help save lives by donating blood today</p></div>
      {!canDonate && <div className="alert alert-error">You are not eligible to donate yet. Next eligible date: {daysAdd(lastDon?.date, 90)}</div>}
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}
      <div className="card">
        <h3 className="card-title">Donation Form</h3>
        <div className="form-section">Blood Information</div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Blood Group *</label>
            <select className="form-select" value={form.bloodGroup} onChange={e=>set("bloodGroup",e.target.value)}>
              <option value="">Select</option>
              {BLOOD_GROUPS.map(g=><option key={g}>{g}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">Bags to Donate *</label>
            <input className="form-input" type="number" min="1" max="3" value={form.units} onChange={e=>set("units",e.target.value)} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Current Weight (kg) *</label>
            <input className="form-input" type="number" value={form.weight} onChange={e=>set("weight",e.target.value)} placeholder="e.g. 65" />
          </div>
          <div className="form-group">
            <label className="form-label">Blood Giving Date *</label>
            <input className="form-input" type="date" value={form.givingDate} max={todayStr} onChange={e=>set("givingDate",e.target.value)} />
          </div>
        </div>
        <div className="form-group"><label className="form-label">Hospital / Collection Center *</label>
          <input className="form-input" value={form.hospital} onChange={e=>set("hospital",e.target.value)} placeholder="e.g. Dhaka Medical College" />
        </div>
        <div className="form-section">Medical Information</div>
        <div className="form-group"><label className="form-label">Medical History *</label>
          <textarea className="form-textarea" value={form.medHistory} onChange={e=>set("medHistory",e.target.value)} placeholder="Any relevant medical history…" />
        </div>

        {/* Optional fields block */}
        <div style={{border:"1.5px dashed var(--border)",borderRadius:"var(--radius-sm)",padding:"12px 14px",background:"var(--warm-gray)",marginBottom:16}}>
          <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1.5,color:"var(--muted)",marginBottom:10}}>
            Optional Fields — leave blank if not applicable
          </div>
          <div className="form-group" style={{marginBottom:12}}>
            <label className="form-label" style={{color:"var(--muted)"}}>
              Any Diseases
              <span style={{fontWeight:400,textTransform:"none",letterSpacing:0,marginLeft:4,fontSize:11,background:"var(--border)",padding:"1px 7px",borderRadius:20}}>optional</span>
            </label>
            <input className="form-input" value={form.diseases} onChange={e=>set("diseases",e.target.value)}
              placeholder="e.g. hepatitis, HIV — leave blank if none"
              style={{background:"white"}} />
          </div>
          <div className="form-group" style={{marginBottom:0}}>
            <label className="form-label" style={{color:"var(--muted)"}}>
              Current Medications
              <span style={{fontWeight:400,textTransform:"none",letterSpacing:0,marginLeft:4,fontSize:11,background:"var(--border)",padding:"1px 7px",borderRadius:20}}>optional</span>
            </label>
            <input className="form-input" value={form.medications} onChange={e=>set("medications",e.target.value)}
              placeholder="e.g. aspirin, insulin — leave blank if none"
              style={{background:"white"}} />
          </div>
        </div>
        <button className="btn btn-primary" onClick={submit} disabled={!canDonate}><Icon name="heart" />Record Donation</button>
      </div>
    </div>
  );
}

// ─── RECIPIENT APP ────────────────────────────────────────────────────────────
function RecipientApp({ user, page, requests, setRequests, bloodStock, addNotification, users, setUsers, donations, interests, setInterests, navFilters, setNavFilters }) {
  const myReqs = requests.filter(r => r.recipientId === user.id);
  const myInterests = (interests || []).filter(i => i.recipientId === user.id);
  if (page === "profile") return <RecipientProfile user={user} users={users} setUsers={setUsers} />;
  if (page === "search") return <BloodSearch bloodStock={bloodStock} users={users} donations={donations} interests={interests} setInterests={setInterests} user={user} addNotification={addNotification} requests={requests} setRequests={setRequests} navFilters={navFilters} setNavFilters={setNavFilters} />;
  if (page === "request") return <RequestBloodForm user={user} requests={requests} setRequests={setRequests} addNotification={addNotification} />;
  if (page === "myrequests") return (
    <div>
      <div className="page-header"><h1 className="page-title">My Requests</h1><p className="page-sub">All your blood requests and their status</p></div>
      {myReqs.length === 0 ? <div className="empty-state"><div className="empty-state-icon">📋</div><p>No requests yet. Submit one via "Request Blood".</p></div> : (
        <div className="card">
          <div className="table-wrap"><table>
            <thead><tr><th>ID</th><th>Blood</th><th>Qty</th><th>Patient</th><th>Hospital</th><th>Emergency</th><th>Status</th><th>Remarks</th><th>Date</th></tr></thead>
            <tbody>{myReqs.map(r=>(
              <tr key={r.id}>
                <td style={{fontWeight:600}}>{r.id}</td>
                <td><BloodBadge bg={r.bloodGroup}/></td>
                <td>{r.quantity} bag{r.quantity>1?"s":""}</td>
                <td>{r.patientName}</td>
                <td>{r.hospital}</td>
                <td><EmergencyBadge e={r.emergency}/></td>
                <td><StatusBadge s={r.status}/></td>
                <td style={{color:"var(--muted)",fontSize:12,maxWidth:160}}>{r.remarks||"—"}</td>
                <td>{r.date}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      )}
      {myInterests && myInterests.length > 0 && (
        <div className="card" style={{marginTop:20}}>
          <h3 className="card-title">Scheduled Future Interests</h3>
          <p className="card-sub">Blood groups you've expressed interest in for a future date</p>
          <div className="table-wrap"><table>
            <thead><tr><th>Blood Group</th><th>Qty Needed</th><th>Scheduled Date</th><th>Stock on Register</th><th>Location</th></tr></thead>
            <tbody>{myInterests.map((i,idx)=>(
              <tr key={idx}>
                <td><BloodBadge bg={i.bloodGroup}/></td>
                <td>{i.quantity} bag{i.quantity>1?"s":""}</td>
                <td>{i.scheduledDate}</td>
                <td><span className={`stock-tag${i.stockAtRegister===0?" stock-out":i.stockAtRegister<4?" stock-low":" stock-good"}`}>{i.stockAtRegister} bags ({stockStatus(i.stockAtRegister)})</span></td>
                <td>{i.location||"Any"}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      )}
    </div>
  );

  const compat = user.bloodGroup ? compatibleGroups(user.bloodGroup) : [];
  const urgentPending = myReqs.filter(r=>r.status==="Pending" && r.emergency==="Urgent");
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Recipient Dashboard</h1><p className="page-sub">Welcome, {user.name||user.username}</p></div>
      {urgentPending.length > 0 && <div className="alert alert-error">⚠ You have {urgentPending.length} urgent request(s) pending review.</div>}
      <div className="stat-grid">
        <StatCard icon="clipboard" color="blue" num={myReqs.length} label="Total Requests" />
        <StatCard icon="check" color="green" num={myReqs.filter(r=>r.status==="Approved").length} label="Approved" />
        <StatCard icon="activity" color="orange" num={myReqs.filter(r=>r.status==="Pending").length} label="Pending" />
        <StatCard icon="x" color="red" num={myReqs.filter(r=>r.status==="Rejected").length} label="Rejected" />
      </div>
      {compat.length > 0 && (
        <div className="card section-gap">
          <h3 className="card-title">Auto-Suggested Compatible Groups</h3>
          <p className="card-sub" style={{marginBottom:12}}>Based on your blood group <strong>{user.bloodGroup}</strong>, you can receive from:</p>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{compat.map(g=><BloodBadge key={g} bg={g}/>)}</div>
        </div>
      )}
      {myReqs.length > 0 && (
        <div className="card">
          <h3 className="card-title">Recent Requests</h3>
          <div className="table-wrap" style={{marginTop:12}}><table>
            <thead><tr><th>ID</th><th>Blood</th><th>Emergency</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>{myReqs.slice(-5).reverse().map(r=>(
              <tr key={r.id}>
                <td>{r.id}</td><td><BloodBadge bg={r.bloodGroup}/></td>
                <td><EmergencyBadge e={r.emergency}/></td>
                <td><StatusBadge s={r.status}/></td><td>{r.date}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      )}
    </div>
  );
}

function RecipientProfile({ user, users, setUsers }) {
  const [edit, setEdit]       = useState(false);
  const [form, setForm]       = useState({ ...user });
  const [saveOk, setSaveOk]   = useState("");

  const [pwForm, setPwForm]   = useState({ current:"", newPw:"", confirm:"" });
  const [pwError, setPwError] = useState("");
  const [pwOk, setPwOk]       = useState("");

  const saveProfile = () => {
    setUsers(us => us.map(u => u.id === user.id ? { ...u, ...form } : u));
    Object.assign(user, form);
    setSaveOk("Profile updated successfully!");
    setEdit(false);
    setTimeout(() => setSaveOk(""), 3000);
  };

  const changePassword = () => {
    setPwError(""); setPwOk("");
    if (!pwForm.current || !pwForm.newPw || !pwForm.confirm) { setPwError("All password fields are required."); return; }
    if (pwForm.current !== user.password) { setPwError("Current password is incorrect."); return; }
    if (pwForm.newPw.length < 6) { setPwError("New password must be at least 6 characters."); return; }
    if (pwForm.newPw !== pwForm.confirm) { setPwError("Passwords do not match."); return; }
    setUsers(us => us.map(u => u.id === user.id ? { ...u, password: pwForm.newPw } : u));
    user.password = pwForm.newPw;
    setPwOk("Password changed successfully!");
    setPwForm({ current:"", newPw:"", confirm:"" });
    setTimeout(() => setPwOk(""), 4000);
  };

  const inp = {display:"block",width:"100%",padding:"11px 14px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,fontFamily:"'DM Sans',sans-serif",color:"#1A0A0D",background:"#fff",outline:"none",boxSizing:"border-box"};
  const lbl = {display:"block",fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:"1px",color:"#7A5C63",marginBottom:6};
  const strength = pwForm.newPw.length;

  return (
    <div>
      <div className="page-header"><h1 className="page-title">My Profile</h1></div>
      {saveOk && <div className="alert alert-success">{saveOk}</div>}

      {/* ── Personal Information ── */}
      <div className="card" style={{marginBottom:20}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <h3 className="card-title">Personal Information</h3>
          <button className="btn btn-outline btn-sm" onClick={()=>{ setEdit(e=>!e); setForm({...user}); }}>
            <Icon name="edit" size={14}/>{edit ? "Cancel" : "Edit Profile"}
          </button>
        </div>

        {edit ? (
          <>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
              <div><label style={lbl}>Full Name</label><input style={inp} value={form.name||""} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Full name" /></div>
              <div><label style={lbl}>User Name</label><input style={inp} value={form.username||""} onChange={e=>setForm(f=>({...f,username:e.target.value}))} /></div>
            </div>
            <div style={{marginBottom:12}}><label style={lbl}>Email</label><input style={inp} type="email" value={form.email||""} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="example@email.com" /></div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
              <div><label style={lbl}>Phone</label><input style={inp} value={form.phone||""} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} placeholder="e.g. 01711234567" /></div>
              <div>
                <label style={lbl}>Date of Birth</label>
                <input style={inp} type="date"
                  max={new Date(Date.now()-18*31557600000).toISOString().split("T")[0]}
                  value={form.dob||""} onChange={e=>setForm(f=>({...f,dob:e.target.value}))} />
              </div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
              <div>
                <label style={lbl}>Gender</label>
                <select style={{...inp,cursor:"pointer"}} value={form.gender||""} onChange={e=>setForm(f=>({...f,gender:e.target.value}))}>
                  <option value="">Select</option>
                  {["Male","Female","Other"].map(g=><option key={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label style={lbl}>Blood Group</label>
                <select style={{...inp,cursor:"pointer"}} value={form.bloodGroup||""} onChange={e=>setForm(f=>({...f,bloodGroup:e.target.value}))}>
                  <option value="">Select</option>
                  {BLOOD_GROUPS.map(g=><option key={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div style={{marginBottom:12}}><label style={lbl}>Address</label><input style={inp} value={form.address||""} onChange={e=>setForm(f=>({...f,address:e.target.value}))} placeholder="City / area" /></div>
            <div style={{display:"flex",gap:10,marginTop:4}}>
              <button className="btn btn-primary" onClick={saveProfile}>Save Changes</button>
              <button className="btn btn-ghost" onClick={()=>setEdit(false)}>Cancel</button>
            </div>
          </>
        ) : (
          <div className="info-grid">
            {[
              ["Recipient ID", user.id],
              ["User Name",    user.username],
              ["Full Name",    user.name||"—"],
              ["Email",        user.email||"—"],
              ["Phone",        user.phone||"—"],
              ["Date of Birth",user.dob||"—"],
              ["Age",          user.dob ? Math.floor((Date.now()-new Date(user.dob))/31557600000)+" years" : "—"],
              ["Gender",       user.gender||"—"],
              ["Blood Group",  user.bloodGroup||"—"],
              ["Address",      user.address||"—"],
            ].map(([l,v])=>(
              <div key={l} className="info-item">
                <div className="info-item-label">{l}</div>
                <div className="info-item-val">{v}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Change Password ── */}
      <div className="card">
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
          <div style={{width:36,height:36,borderRadius:10,background:"#FFE8EC",color:"var(--crimson)",display:"flex",alignItems:"center",justifyContent:"center"}}>
            <Icon name="shield" size={18}/>
          </div>
          <div>
            <h3 className="card-title" style={{marginBottom:0}}>Change Password</h3>
            <p style={{fontSize:12,color:"var(--muted)",marginTop:2}}>Choose a strong password of at least 6 characters</p>
          </div>
        </div>

        {pwError && <div className="alert alert-error">{pwError}</div>}
        {pwOk    && <div className="alert alert-success">{pwOk}</div>}

        <div style={{marginBottom:12}}>
          <label style={lbl}>Current Password</label>
          <input style={inp} type="password" placeholder="Enter current password"
            value={pwForm.current} onChange={e=>setPwForm(f=>({...f,current:e.target.value}))} />
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
          <div>
            <label style={lbl}>New Password</label>
            <input style={inp} type="password" placeholder="Min. 6 characters"
              value={pwForm.newPw} onChange={e=>setPwForm(f=>({...f,newPw:e.target.value}))} />
          </div>
          <div>
            <label style={lbl}>Confirm New Password</label>
            <input style={inp} type="password" placeholder="Repeat new password"
              value={pwForm.confirm} onChange={e=>setPwForm(f=>({...f,confirm:e.target.value}))} />
          </div>
        </div>

        {/* Strength bar */}
        {strength > 0 && (
          <div style={{marginBottom:14}}>
            <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,color:"var(--muted)",marginBottom:4}}>
              Strength: <span style={{color:strength<6?"var(--crimson)":strength<10?"var(--warning)":"var(--success)"}}>
                {strength<6?"Weak":strength<10?"Fair":"Strong"}
              </span>
            </div>
            <div style={{height:4,borderRadius:2,background:"var(--border)",overflow:"hidden"}}>
              <div style={{height:"100%",borderRadius:2,transition:"width .3s, background .3s",
                width:strength<6?"30%":strength<10?"65%":"100%",
                background:strength<6?"var(--crimson)":strength<10?"var(--warning)":"var(--success)"
              }}/>
            </div>
          </div>
        )}

        <button className="btn btn-primary" onClick={changePassword}>
          <Icon name="shield" size={16}/>Update Password
        </button>
      </div>
    </div>
  );
}

function BloodSearch({ bloodStock, users, donations, interests, setInterests, user, addNotification, requests, setRequests, navFilters, setNavFilters }) {
  const initF = navFilters || { bloodGroup:"", location:"", quantity:"", emergency:"" };
  const [filters, setFilters] = useState(initF);
  const [results, setResults] = useState(null);
  const [searched, setSearched] = useState(false);

  // Auto-run search if filters came from the navbar
  useEffect(() => {
    if (navFilters) {
      setFilters(navFilters);
      // Trigger search after state settles
      const groups = navFilters.bloodGroup ? [navFilters.bloodGroup] : BLOOD_GROUPS;
      const res = groups.map(bg => {
        const qty = bloodStock[bg] || 0;
        const hasStock = !navFilters.quantity || qty >= Number(navFilters.quantity);
        const matchedDonors = (users||[]).filter(u => u.role === "donor").filter(d =>
          d.bloodGroup === bg &&
          (!navFilters.location || (d.address||"").toLowerCase().includes(navFilters.location.toLowerCase()))
        );
        return { bg, qty, hasStock, matchedDonors };
      }).filter(r => !navFilters.quantity || r.hasStock);
      setResults(res);
      setSearched(true);
      setNavFilters(null); // consume
    }
  }, []);
  const [donorModal, setDonorModal] = useState(null);
  const [futureModal, setFutureModal] = useState(null);
  const [futureForm, setFutureForm] = useState({ scheduledDate:"", quantity:1, location:"", note:"" });
  const [futureErr, setFutureErr] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [expandedDonors, setExpandedDonors] = useState({});
  // Request panel state
  const [requestPanel, setRequestPanel] = useState(null); // blood group string or null
  const [reqForm, setReqForm] = useState({ bloodGroup:"", quantity:1, requiredDate:"", patientName:"", hospital:"", doctorName:"", contact: user.phone||"", emergency:"Normal", patientMedical:"" });
  const [reqErrors, setReqErrors] = useState({});
  const [reqSuccess, setReqSuccess] = useState("");

  const fset = (k,v) => setFilters(f=>({...f,[k]:v}));
  const rset = (k,v) => { setReqForm(f=>({...f,[k]:v})); setReqErrors(e=>({...e,[k]:""})); };

  const donors = (users||[]).filter(u => u.role === "donor");
  const today = new Date().toISOString().split("T")[0];

  const getAge = dob => dob ? Math.floor((Date.now()-new Date(dob))/31557600000) : null;

  const toast = (msg) => { setToastMsg(msg); setTimeout(()=>setToastMsg(""), 5000); };

  const doSearch = () => {
    const groups = filters.bloodGroup ? [filters.bloodGroup] : BLOOD_GROUPS;
    const res = groups.map(bg => {
      const qty = bloodStock[bg]||0;
      const hasStock = !filters.quantity || qty >= Number(filters.quantity);
      const matchedDonors = donors.filter(d =>
        d.bloodGroup === bg &&
        (!filters.location || (d.address||"").toLowerCase().includes(filters.location.toLowerCase()))
      );
      return { bg, qty, hasStock, matchedDonors };
    }).filter(r => !filters.quantity || r.hasStock);
    setResults(res);
    setSearched(true);
    setExpandedDonors({});
    setRequestPanel(null);
    setReqSuccess("");
  };

  const toggleDonors = (bg) => setExpandedDonors(e=>({...e,[bg]:!e[bg]}));

  const openRequestPanel = (bg, qty) => {
    setRequestPanel(bg);
    setReqForm(f => ({ ...f, bloodGroup: bg, quantity: Math.min(qty||1, Number(filters.quantity)||1) }));
    setReqErrors({});
    setReqSuccess("");
    setTimeout(() => document.getElementById("req-panel")?.scrollIntoView({ behavior:"smooth", block:"start" }), 80);
  };

  const openFuture = (bg) => {
    setFutureModal(bg);
    setFutureForm({ scheduledDate:"", quantity: filters.quantity||1, location: filters.location||"", note:"" });
    setFutureErr("");
  };

  const registerInterest = () => {
    setFutureErr("");
    if (!futureForm.scheduledDate) { setFutureErr("Please select a scheduled date."); return; }
    if (futureForm.scheduledDate <= today) { setFutureErr("Date must be in the future."); return; }
    if (Number(futureForm.quantity)<1) { setFutureErr("Quantity must be at least 1."); return; }
    const entry = {
      id: `INT-${Date.now()}`,
      recipientId: user.id,
      recipientName: user.name||user.username,
      bloodGroup: futureModal,
      quantity: Number(futureForm.quantity),
      scheduledDate: futureForm.scheduledDate,
      location: futureForm.location||"Any",
      note: futureForm.note,
      stockAtRegister: bloodStock[futureModal]||0,
      matchedDonors: donors.filter(d=>d.bloodGroup===futureModal).map(d=>({id:d.id,name:d.name||d.username,phone:d.phone,address:d.address,eligible:!d.lastDonation||daysSince(d.lastDonation)>=90})),
      registeredOn: today,
    };
    setInterests(prev=>[...(prev||[]),entry]);
    addNotification(`📅 Future interest registered: ${futureModal} blood on ${futureForm.scheduledDate}.`);
    toast(`✅ Interest saved! Check "My Requests → Future Interests" to contact donors on your scheduled date.`);
    setFutureModal(null);
  };

  // Inline request submit
  const validateReq = () => {
    const e = {};
    if (!reqForm.bloodGroup) e.bloodGroup = "Blood group is required.";
    if (!reqForm.patientName.trim()) e.patientName = "Patient name is required.";
    if (!reqForm.hospital.trim()) e.hospital = "Hospital name is required.";
    if (!reqForm.contact.trim()) e.contact = "Contact number is required.";
    else if (!/^[\d\s\+\-\(\)]{7,15}$/.test(reqForm.contact.trim())) e.contact = "Enter a valid phone number.";
    if (!reqForm.requiredDate) e.requiredDate = "Required date is needed.";
    else if (reqForm.requiredDate < today) e.requiredDate = "Date cannot be in the past.";
    if (!reqForm.quantity || Number(reqForm.quantity) < 1) e.quantity = "Quantity must be a positive number.";
    return e;
  };

  const submitRequest = () => {
    const e = validateReq();
    if (Object.keys(e).length) { setReqErrors(e); return; }
    const req = {
      id: genReqId(), recipientId: user.id, recipientName: user.name||user.username,
      ...reqForm, quantity: Number(reqForm.quantity),
      status: "Pending",
      date: today, remarks:""
    };
    setRequests(r => [...r, req]);
    addNotification(`✅ Request ${req.id} submitted! Sent to Doctor & Admin for review.`);
    if (reqForm.emergency === "Urgent") addNotification(`🚨 Urgent request ${req.id} flagged for priority processing!`);
    setReqSuccess(`✅ Request ${req.id} submitted! ${reqForm.emergency==="Urgent"?"⚡ Marked URGENT — priority processing.":""}`);
    setReqForm({ bloodGroup:"", quantity:1, requiredDate:"", patientName:"", hospital:"", doctorName:"", contact:user.phone||"", emergency:"Normal", patientMedical:"" });
    setReqErrors({});
    setRequestPanel(null);
    toast(`✅ Blood request submitted successfully! Track it in "My Requests".`);
  };

  const RField = ({k,label,required,children}) => (
    <div className="form-group">
      <label className="form-label">{label}{required&&" *"}</label>
      {children}
      {reqErrors[k] && <div className="form-error">⚠ {reqErrors[k]}</div>}
    </div>
  );

  const stockColor = qty => qty===0?"#FFE8EC":qty<4?"#FFF0E8":"#E8FFF0";
  const stockTextColor = qty => qty===0?"var(--crimson)":qty<4?"var(--warning)":"var(--success)";
  const expiryText = qty => qty===0?"Out of Stock":qty<4?"Near Expiry — Low":"Fresh Stock";

  return (
    <div>
      {/* Toast */}
      {toastMsg && (
        <div style={{position:"fixed",top:80,right:24,zIndex:2000,background:"white",border:"1.5px solid var(--border)",borderLeft:"4px solid var(--success)",borderRadius:"var(--radius)",padding:"14px 18px",boxShadow:"var(--shadow-lg)",maxWidth:380,fontSize:13,lineHeight:1.5}}>
          {toastMsg}
          <button onClick={()=>setToastMsg("")} style={{float:"right",background:"none",border:"none",cursor:"pointer",color:"var(--muted)",marginLeft:8}}>✕</button>
        </div>
      )}

      {/* Future Interest Modal */}
      {futureModal && (
        <div className="modal-overlay" onClick={()=>setFutureModal(null)}>
          <div className="modal" style={{maxWidth:500}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Schedule Future Interest</h2>
              <button className="btn btn-ghost btn-sm" onClick={()=>setFutureModal(null)}><Icon name="x"/></button>
            </div>
            <div className="modal-body">
              <div style={{display:"flex",alignItems:"center",gap:12,background:"#FFE8EC",borderRadius:"var(--radius-sm)",padding:"12px 16px",marginBottom:16}}>
                <span style={{fontFamily:"'Playfair Display',serif",fontSize:32,fontWeight:700,color:"var(--crimson)"}}>{futureModal}</span>
                <div>
                  <div style={{fontWeight:600,fontSize:13}}>Expressing interest for future blood need</div>
                  <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>Current stock: <strong>{bloodStock[futureModal]||0} bags</strong> · {donors.filter(d=>d.bloodGroup===futureModal).length} donor(s)</div>
                </div>
              </div>
              <div className="alert alert-info" style={{marginBottom:16,fontSize:12}}>
                Register your planned date. When that date arrives, go to <strong>My Requests → Future Interests</strong> to contact matched donors directly.
              </div>
              {futureErr && <div className="alert alert-error">{futureErr}</div>}
              <div className="form-group">
                <label className="form-label">Scheduled Date *</label>
                <input className="form-input" type="date" min={new Date(Date.now()+86400000).toISOString().split("T")[0]} value={futureForm.scheduledDate} onChange={e=>setFutureForm(f=>({...f,scheduledDate:e.target.value}))} />
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Units Needed</label>
                  <input className="form-input" type="number" min="1" value={futureForm.quantity} onChange={e=>setFutureForm(f=>({...f,quantity:e.target.value}))} />
                </div>
                <div className="form-group"><label className="form-label">Preferred Location</label>
                  <input className="form-input" value={futureForm.location} onChange={e=>setFutureForm(f=>({...f,location:e.target.value}))} placeholder="City / area" />
                </div>
              </div>
              <div className="form-group"><label className="form-label">Note (optional)</label>
                <input className="form-input" value={futureForm.note} onChange={e=>setFutureForm(f=>({...f,note:e.target.value}))} placeholder="e.g. post-surgery, thalassemia..." />
              </div>
              <div style={{display:"flex",gap:10}}>
                <button className="btn btn-primary" onClick={registerInterest}><Icon name="bell" size={16}/>Register Interest</button>
                <button className="btn btn-ghost" onClick={()=>setFutureModal(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Donor Detail Modal */}
      {donorModal && (
        <div className="modal-overlay" onClick={()=>setDonorModal(null)}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Donor Details</h2>
              <button className="btn btn-ghost btn-sm" onClick={()=>setDonorModal(null)}><Icon name="x"/></button>
            </div>
            <div className="modal-body">
              <div className="profile-card" style={{marginBottom:16}}>
                <div className="profile-avatar" style={{fontSize:22}}>{(donorModal.name||"D").slice(0,2).toUpperCase()}</div>
                <div>
                  <div className="profile-name">{donorModal.name||donorModal.username}</div>
                  <div className="profile-id">{donorModal.id}</div>
                  <div className="chips">
                    <span className="chip">🩸 {donorModal.bloodGroup}</span>
                    {donorModal.address&&<span className="chip">📍 {donorModal.address}</span>}
                    {donorModal.gender&&<span className="chip">{donorModal.gender}</span>}
                  </div>
                </div>
              </div>
              <div className="info-grid" style={{marginBottom:16}}>
                {[["Phone",donorModal.phone||"—"],["Gender",donorModal.gender||"—"],["Age",donorModal.dob?getAge(donorModal.dob)+" yrs":"—"],["Weight",donorModal.weight?donorModal.weight+" kg":"—"],["Last Donation",donorModal.lastDonation||"Never"],["Next Eligible",donorModal.lastDonation?daysAdd(donorModal.lastDonation,90):"Now"],["Eligible",!donorModal.lastDonation||daysSince(donorModal.lastDonation)>=90?"✅ Yes":"⏳ Not yet"],["Address",donorModal.address||"—"]].map(([l,v])=>(
                  <div key={l} className="info-item"><div className="info-item-label">{l}</div><div className="info-item-val">{v}</div></div>
                ))}
              </div>
              {donorModal.phone ? (
                <div style={{background:"#E8FFF0",borderRadius:"var(--radius-sm)",padding:"14px 16px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}>
                  <div><div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,color:"var(--success)",marginBottom:2}}>Contact This Donor</div>
                  <div style={{fontWeight:700,fontSize:16,color:"var(--ink)"}}>📞 {donorModal.phone}</div></div>
                  <div style={{fontSize:12,color:"var(--muted)"}}>Call or message directly</div>
                </div>
              ) : <div className="alert alert-info">No phone number on record.</div>}
            </div>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="page-header">
        <h1 className="page-title">Search & Request Blood</h1>
        <p className="page-sub">Find available blood, view donors, and submit a request — all in one place</p>
      </div>

      {/* ── Filter Panel ── */}
      <div className="card" style={{marginBottom:20}}>
        <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:17,fontWeight:700,marginBottom:16,display:"flex",alignItems:"center",gap:8}}>
          <Icon name="search" size={17}/> Search Filters
        </h3>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Blood Group</label>
            <select className="form-select" value={filters.bloodGroup} onChange={e=>fset("bloodGroup",e.target.value)}>
              <option value="">All Groups</option>
              {BLOOD_GROUPS.map(g=><option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Emergency / Urgency Level</label>
            <select className="form-select" value={filters.emergency} onChange={e=>fset("emergency",e.target.value)}>
              <option value="">Any</option>
              <option value="Normal">Normal</option>
              <option value="Urgent">Urgent</option>
              <option value="In Future">In Future — Schedule Interest</option>
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Location <span style={{fontWeight:400,textTransform:"none",letterSpacing:0,color:"var(--muted)"}}>(optional)</span></label>
            <input className="form-input" value={filters.location} onChange={e=>fset("location",e.target.value)} placeholder="City or area e.g. Dhaka, Mirpur" />
          </div>
          <div className="form-group">
            <label className="form-label">Required Quantity (bags) <span style={{fontWeight:400,textTransform:"none",letterSpacing:0,color:"var(--muted)"}}>(optional)</span></label>
            <input className="form-input" type="number" min="1" value={filters.quantity} onChange={e=>fset("quantity",e.target.value)} placeholder="e.g. 2" />
          </div>
        </div>
        {filters.emergency==="In Future" && (
          <div className="alert alert-info" style={{marginBottom:12}}>
            <strong>📅 In Future mode:</strong> Each result will show a "Schedule Interest" button to register your planned date.
          </div>
        )}
        <button className="btn btn-primary" onClick={doSearch}><Icon name="search" size={16}/>Search Blood Availability</button>
      </div>

      {/* ── Results ── */}
      {searched && results !== null && (
        <div>
          {reqSuccess && <div className="alert alert-success">{reqSuccess}</div>}
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
            <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:700}}>
              Results &nbsp;<span style={{fontSize:14,fontWeight:400,color:"var(--muted)"}}>
                {results.length} group{results.length!==1?"s":""} found
                {filters.bloodGroup ? ` for ${filters.bloodGroup}` : ""}
                {filters.location ? ` in "${filters.location}"` : ""}
              </span>
            </h3>
            <button className="btn btn-ghost btn-sm" onClick={()=>{setResults(null);setSearched(false);setRequestPanel(null);}}>Clear</button>
          </div>

          {results.length===0 ? (
            <div className="empty-state card"><div className="empty-state-icon">🩸</div><p>No results match your filters. Try broadening your search.</p></div>
          ) : results.map(({bg, qty, matchedDonors})=>{
            const isExpanded = expandedDonors[bg];
            const eligible = matchedDonors.filter(d=>!d.lastDonation||daysSince(d.lastDonation)>=90);
            const isRequestOpen = requestPanel === bg;

            return (
              <div key={bg}>
                <div className="card" style={{marginBottom: isRequestOpen ? 0 : 14, borderBottom: isRequestOpen ? "none" : undefined, borderBottomLeftRadius: isRequestOpen ? 0 : undefined, borderBottomRightRadius: isRequestOpen ? 0 : undefined, border: qty===0?"1.5px solid #FFB0B0":qty<4?"1.5px solid #FFD0A0":"1.5px solid var(--border)"}}>

                  {/* Result row */}
                  <div style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:0}}>
                    {/* Blood group tile */}
                    <div style={{width:80,flexShrink:0,textAlign:"center",background:stockColor(qty),borderRadius:"var(--radius-sm)",padding:"10px 4px",marginRight:16}}>
                      <div style={{fontFamily:"'Playfair Display',serif",fontSize:28,fontWeight:700,color:"var(--crimson)",lineHeight:1}}>{bg}</div>
                      <div style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:1,color:stockTextColor(qty),marginTop:4}}>{qty===0?"None":qty<4?"Low":"Good"}</div>
                    </div>

                    {/* Info */}
                    <div style={{flex:1,minWidth:160}}>
                      <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center",marginBottom:6}}>
                        <span style={{fontWeight:700,fontSize:16}}>{qty} bag{qty!==1?"s":""}</span>
                        <span className={`status ${qty>0?"status-approved":"status-rejected"}`}>Available: {qty>0?"YES":"NO"}</span>
                        <span className={`stock-tag ${qty===0?"stock-out":qty<4?"stock-low":"stock-good"}`}>{stockStatus(qty)}</span>
                      </div>
                      <div style={{display:"flex",gap:16,flexWrap:"wrap",fontSize:12,color:"var(--muted)"}}>
                        <span>📍 {filters.location||"Dhaka Blood Bank"}</span>
                        <span style={{color:stockTextColor(qty),fontWeight:600}}>🧪 {expiryText(qty)}</span>
                        <span>👥 {matchedDonors.length} donor{matchedDonors.length!==1?"s":""} · {eligible.length} eligible</span>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div style={{display:"flex",gap:8,flexWrap:"wrap",flexShrink:0,marginLeft:8}}>
                      {matchedDonors.length>0 && (
                        <button className="btn btn-ghost btn-sm" onClick={()=>toggleDonors(bg)}>
                          <Icon name="user" size={14}/>{isExpanded?"Hide":"View"} Donors ({matchedDonors.length})
                        </button>
                      )}
                      <button className="btn btn-outline btn-sm" onClick={()=>openFuture(bg)}>
                        <Icon name="bell" size={14}/>Schedule Interest
                      </button>
                      <button
                        className={`btn btn-sm ${isRequestOpen?"btn-ghost":"btn-primary"}`}
                        onClick={()=>{ if(isRequestOpen){setRequestPanel(null);}else{openRequestPanel(bg,qty);} }}>
                        <Icon name="heart" size={14}/>{isRequestOpen?"Close Request":"Request Blood"}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Donors */}
                  {isExpanded && (
                    <div style={{marginTop:16,paddingTop:16,borderTop:"1px solid var(--border)"}}>
                      <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:2,color:"var(--muted)",marginBottom:12}}>
                        Donor Information — {matchedDonors.length} match{matchedDonors.length!==1?"es":""}
                      </div>
                      {matchedDonors.length===0 ? (
                        <div style={{fontSize:13,color:"var(--muted)"}}>No donors match applied filters.</div>
                      ) : (
                        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:10}}>
                          {matchedDonors.map(d=>{
                            const isEligible = !d.lastDonation||daysSince(d.lastDonation)>=90;
                            const age = d.dob ? getAge(d.dob) : null;
                            return (
                              <div key={d.id}
                                style={{border:`1.5px solid ${isEligible?"#B8E6CC":"var(--border)"}`,borderRadius:"var(--radius-sm)",padding:12,background:isEligible?"#F0FFF6":"white",cursor:"pointer"}}
                                onClick={()=>setDonorModal(d)}>
                                <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
                                  <div style={{width:38,height:38,borderRadius:"50%",background:isEligible?"var(--success)":"var(--muted)",color:"white",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:13,flexShrink:0}}>
                                    {(d.name||d.username||"D").slice(0,2).toUpperCase()}
                                  </div>
                                  <div style={{flex:1,minWidth:0}}>
                                    <div style={{fontWeight:600,fontSize:13,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{d.name||d.username}</div>
                                    <div style={{fontSize:11,color:"var(--muted)"}}>{d.id}</div>
                                  </div>
                                  <span style={{fontSize:10,fontWeight:700,padding:"2px 7px",borderRadius:20,background:isEligible?"#E8FFF0":"#FFF0E8",color:isEligible?"var(--success)":"var(--warning)",flexShrink:0}}>
                                    {isEligible?"✓ Eligible":"⏳ Waiting"}
                                  </span>
                                </div>
                                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:4,fontSize:11,marginBottom:8}}>
                                  <span style={{color:"var(--muted)"}}>📍 {d.address||"—"}</span>
                                  <span style={{color:"var(--muted)"}}>{d.gender||"—"}{age?`, ${age}yrs`:""}</span>
                                  <span style={{color:"var(--muted)"}}>⚖ {d.weight?d.weight+"kg":"—"}</span>
                                  <span style={{color:"var(--muted)"}}>Last: {d.lastDonation||"Never"}</span>
                                </div>
                                <div style={{fontSize:11,fontWeight:600,color:"var(--crimson)",textAlign:"right"}}>Tap for details & contact →</div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* ── Inline Request Panel ── */}
                {isRequestOpen && (
                  <div id="req-panel" style={{marginBottom:14,background:"#FFFBFB",border:"1.5px solid #E8D5D8",borderTop:"3px solid #C0152A",borderTopLeftRadius:0,borderTopRightRadius:0,borderRadius:"0 0 12px 12px",padding:24}}>
                    <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16}}>
                      <div style={{width:40,height:40,borderRadius:10,background:"#FFE8EC",color:"#C0152A",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                        <Icon name="heart" size={20}/>
                      </div>
                      <div>
                        <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:700,color:"#1A0A0D"}}>
                          Request <BloodBadge bg={bg}/> Blood
                        </h3>
                        <p style={{fontSize:12,color:"#7A5C63",marginTop:2}}>
                          {qty>0 ? `${qty} unit${qty!==1?"s":""} currently available · ` : "Currently out of stock · "}
                          Sent to Doctor → Admin for approval
                        </p>
                      </div>
                    </div>

                    {qty===0 && <div style={{background:"#FFE8EC",border:"1.5px solid #F5C0C8",borderRadius:8,padding:"10px 14px",fontSize:13,color:"#C0152A",marginBottom:16}}>⚠ Out of stock — request will be queued until replenished.</div>}

                    {/* Patient Information */}
                    <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:2,color:"#C0152A",borderBottom:"1px solid #E8D5D8",paddingBottom:6,marginBottom:14}}>Patient Information</div>

                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
                      <div>
                        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,color:"#7A5C63",marginBottom:5}}>Patient Full Name *</div>
                        <input value={reqForm.patientName} onChange={e=>rset("patientName",e.target.value)} placeholder="e.g. Karim Uddin"
                          style={{display:"block",width:"100%",padding:"10px 13px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,fontFamily:"'DM Sans',sans-serif",color:"#1A0A0D",background:"#fff",outline:"none",boxSizing:"border-box"}} />
                        {reqErrors.patientName && <div style={{color:"#C0152A",fontSize:11,marginTop:3}}>⚠ {reqErrors.patientName}</div>}
                      </div>
                      <div>
                        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,color:"#7A5C63",marginBottom:5}}>Hospital Name *</div>
                        <input value={reqForm.hospital} onChange={e=>rset("hospital",e.target.value)} placeholder="e.g. Dhaka Medical College"
                          style={{display:"block",width:"100%",padding:"10px 13px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,fontFamily:"'DM Sans',sans-serif",color:"#1A0A0D",background:"#fff",outline:"none",boxSizing:"border-box"}} />
                        {reqErrors.hospital && <div style={{color:"#C0152A",fontSize:11,marginTop:3}}>⚠ {reqErrors.hospital}</div>}
                      </div>
                    </div>

                    <div style={{marginBottom:12}}>
                      <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,color:"#7A5C63",marginBottom:5}}>Patient Medical Details</div>
                      <textarea value={reqForm.patientMedical} onChange={e=>rset("patientMedical",e.target.value)}
                        placeholder="e.g. diagnosis, medical condition, reason for blood need…"
                        rows={3}
                        style={{display:"block",width:"100%",padding:"10px 13px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,fontFamily:"'DM Sans',sans-serif",color:"#1A0A0D",background:"#fff",outline:"none",boxSizing:"border-box",resize:"vertical"}} />
                    </div>

                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
                      <div>
                        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,color:"#7A5C63",marginBottom:5}}>Doctor's Name</div>
                        <input value={reqForm.doctorName} onChange={e=>rset("doctorName",e.target.value)} placeholder="e.g. Dr. Rahman (optional)"
                          style={{display:"block",width:"100%",padding:"10px 13px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,fontFamily:"'DM Sans',sans-serif",color:"#1A0A0D",background:"#fff",outline:"none",boxSizing:"border-box"}} />
                      </div>
                      <div>
                        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,color:"#7A5C63",marginBottom:5}}>Contact Number *</div>
                        <input value={reqForm.contact} onChange={e=>rset("contact",e.target.value)} placeholder="e.g. 01711234567"
                          style={{display:"block",width:"100%",padding:"10px 13px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,fontFamily:"'DM Sans',sans-serif",color:"#1A0A0D",background:"#fff",outline:"none",boxSizing:"border-box"}} />
                        {reqErrors.contact && <div style={{color:"#C0152A",fontSize:11,marginTop:3}}>⚠ {reqErrors.contact}</div>}
                      </div>
                    </div>

                    {/* Blood Requirements */}
                    <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:2,color:"#C0152A",borderBottom:"1px solid #E8D5D8",paddingBottom:6,marginBottom:14}}>Blood Requirements</div>

                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
                      <div>
                        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,color:"#7A5C63",marginBottom:5}}>Blood Group *</div>
                        <select value={reqForm.bloodGroup} onChange={e=>rset("bloodGroup",e.target.value)}
                          style={{display:"block",width:"100%",padding:"10px 13px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,fontFamily:"'DM Sans',sans-serif",color:"#1A0A0D",background:"#fff",outline:"none",boxSizing:"border-box"}}>
                          <option value="">Select group…</option>
                          {BLOOD_GROUPS.map(g=><option key={g}>{g}</option>)}
                        </select>
                        {reqErrors.bloodGroup && <div style={{color:"#C0152A",fontSize:11,marginTop:3}}>⚠ {reqErrors.bloodGroup}</div>}
                      </div>
                      <div>
                        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,color:"#7A5C63",marginBottom:5}}>Quantity (bags) *</div>
                        <input type="number" min="1" value={reqForm.quantity} onChange={e=>rset("quantity",e.target.value)}
                          style={{display:"block",width:"100%",padding:"10px 13px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,fontFamily:"'DM Sans',sans-serif",color:"#1A0A0D",background:"#fff",outline:"none",boxSizing:"border-box"}} />
                        {reqErrors.quantity && <div style={{color:"#C0152A",fontSize:11,marginTop:3}}>⚠ {reqErrors.quantity}</div>}
                      </div>
                    </div>

                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
                      <div>
                        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,color:"#7A5C63",marginBottom:5}}>Required Date *</div>
                        <input type="date" min={today} value={reqForm.requiredDate} onChange={e=>rset("requiredDate",e.target.value)}
                          style={{display:"block",width:"100%",padding:"10px 13px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,fontFamily:"'DM Sans',sans-serif",color:"#1A0A0D",background:"#fff",outline:"none",boxSizing:"border-box"}} />
                        {reqErrors.requiredDate && <div style={{color:"#C0152A",fontSize:11,marginTop:3}}>⚠ {reqErrors.requiredDate}</div>}
                      </div>
                      <div>
                        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,color:"#7A5C63",marginBottom:5}}>Emergency Level *</div>
                        <select value={reqForm.emergency} onChange={e=>rset("emergency",e.target.value)}
                          style={{display:"block",width:"100%",padding:"10px 13px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,fontFamily:"'DM Sans',sans-serif",color:"#1A0A0D",background:"#fff",outline:"none",boxSizing:"border-box"}}>
                          <option value="Normal">✓ Normal</option>
                          <option value="Urgent">🚨 Urgent</option>
                          <option value="In Future">📅 In Future</option>
                        </select>
                      </div>
                    </div>

                    {reqForm.emergency==="Urgent" && <div style={{background:"#FFE8EC",border:"1.5px solid #F5C0C8",borderRadius:8,padding:"8px 12px",fontSize:12,color:"#C0152A",fontWeight:600,marginBottom:12}}>🚨 Urgent — priority processing by Doctor & Admin</div>}
                    {reqForm.emergency==="In Future" && <div style={{background:"#E8F0FF",border:"1.5px solid #B8CCEE",borderRadius:8,padding:"8px 12px",fontSize:12,color:"#1A4A7A",marginBottom:12}}>📅 In Future — queued for your required date</div>}

                    <div style={{borderTop:"1.5px solid #E8D5D8",paddingTop:14,display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
                      <div style={{fontSize:11,color:"#7A5C63",lineHeight:1.6}}>
                        ✓ Sent to: <strong>Doctor → Admin → Donor</strong><br/>
                        ✓ Pending → Approved / Rejected → Completed
                      </div>
                      <div style={{display:"flex",gap:10}}>
                        <button onClick={()=>setRequestPanel(null)}
                          style={{padding:"9px 16px",background:"#F5EDE8",border:"1.5px solid #E8D5D8",borderRadius:8,fontWeight:600,fontSize:13,cursor:"pointer",color:"#7A5C63",fontFamily:"'DM Sans',sans-serif"}}>
                          Cancel
                        </button>
                        <button onClick={submitRequest}
                          style={{padding:"9px 16px",background:"#C0152A",color:"white",border:"none",borderRadius:8,fontWeight:700,fontSize:13,cursor:"pointer",display:"flex",alignItems:"center",gap:6,fontFamily:"'DM Sans',sans-serif"}}>
                          <Icon name="heart" size={14}/>Submit Request
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function RequestBloodForm({ user, requests, setRequests, addNotification }) {
  const [form, setForm] = useState({
    bloodGroup:"", quantity:1, requiredDate:"", patientName:"",
    hospital:"", doctorName:"", contact: user.phone||"", emergency:"Normal", patientMedical:""
  });
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState("");
  const today = new Date().toISOString().split("T")[0];

  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({...e, [k]:""})); };

  const validate = () => {
    const e = {};
    if (!form.bloodGroup)          e.bloodGroup   = "Blood group is required.";
    if (!form.patientName.trim())  e.patientName  = "Patient name is required.";
    if (!form.hospital.trim())     e.hospital     = "Hospital name is required.";
    if (!form.contact.trim())      e.contact      = "Contact number is required.";
    else if (!/^[\d\s\+\-\(\)]{7,15}$/.test(form.contact.trim())) e.contact = "Enter a valid phone number.";
    if (!form.requiredDate)        e.requiredDate = "Required date is needed.";
    else if (form.requiredDate < today) e.requiredDate = "Date cannot be in the past.";
    if (!form.quantity || Number(form.quantity) < 1) e.quantity = "Quantity must be a positive number.";
    return e;
  };

  const submit = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    const req = { id: genReqId(), recipientId: user.id, recipientName: user.name||user.username, ...form, quantity: Number(form.quantity), status:"Pending", date: today, remarks:"" };
    setRequests(r => [...r, req]);
    addNotification(`Request ${req.id} submitted!`);
    if (form.emergency === "Urgent") addNotification(`Urgent request ${req.id} flagged!`);
    setSuccess(`Request ${req.id} submitted! ${form.emergency==="Urgent"?"Marked URGENT.":""}`);
    setForm({ bloodGroup:"", quantity:1, requiredDate:"", patientName:"", hospital:"", doctorName:"", contact:user.phone||"", emergency:"Normal", patientMedical:"" });
    setErrors({});
  };

  const inp = {display:"block",width:"100%",padding:"11px 14px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,fontFamily:"'DM Sans',sans-serif",color:"#1A0A0D",background:"#fff",outline:"none",boxSizing:"border-box"};
  const lbl = {display:"block",fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:"1px",color:"#7A5C63",marginBottom:6};
  const err = (k) => errors[k] ? <div style={{color:"#C0152A",fontSize:12,marginTop:4}}>{errors[k]}</div> : null;
  const row = {display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14};

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Request Blood</h1>
        <p className="page-sub">Submit a blood request — reviewed by doctor and admin</p>
      </div>
      {success && <div className="alert alert-success">{success}</div>}
      <div className="card">
        <div className="alert alert-info" style={{marginBottom:16}}>
          Use <strong>Search &amp; Request Blood</strong> to check availability and see matching donors first.
        </div>

        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:2,color:"#C0152A",borderBottom:"1px solid #E8D5D8",paddingBottom:6,marginBottom:14}}>Patient Information</div>

        <div style={row}>
          <div>
            <label style={lbl}>Patient Full Name *</label>
            <input style={inp} value={form.patientName} onChange={e=>set("patientName",e.target.value)} placeholder="e.g. Karim Uddin" />
            {err("patientName")}
          </div>
          <div>
            <label style={lbl}>Hospital Name *</label>
            <input style={inp} value={form.hospital} onChange={e=>set("hospital",e.target.value)} placeholder="e.g. Dhaka Medical College" />
            {err("hospital")}
          </div>
        </div>

        <div style={{marginBottom:14}}>
          <label style={lbl}>Patient Medical Details</label>
          <textarea style={{...inp,resize:"vertical",minHeight:80}} value={form.patientMedical} onChange={e=>set("patientMedical",e.target.value)}
            placeholder="e.g. diagnosis, medical condition, reason for blood need..." rows={3} />
        </div>

        <div style={row}>
          <div>
            <label style={lbl}>Doctor's Name</label>
            <input style={inp} value={form.doctorName} onChange={e=>set("doctorName",e.target.value)} placeholder="Optional" />
          </div>
          <div>
            <label style={lbl}>Contact Number *</label>
            <input style={inp} value={form.contact} onChange={e=>set("contact",e.target.value)} placeholder="e.g. 01711234567" />
            {err("contact")}
          </div>
        </div>

        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:2,color:"#C0152A",borderBottom:"1px solid #E8D5D8",paddingBottom:6,marginBottom:14}}>Blood Requirements</div>

        <div style={row}>
          <div>
            <label style={lbl}>Blood Group *</label>
            <select style={{...inp,cursor:"pointer"}} value={form.bloodGroup} onChange={e=>set("bloodGroup",e.target.value)}>
              <option value="">Select group...</option>
              {BLOOD_GROUPS.map(g=><option key={g}>{g}</option>)}
            </select>
            {err("bloodGroup")}
          </div>
          <div>
            <label style={lbl}>Required Quantity (bags) *</label>
            <input style={inp} type="number" min="1" value={form.quantity} onChange={e=>set("quantity",e.target.value)} placeholder="e.g. 2" />
            {err("quantity")}
          </div>
        </div>

        <div style={row}>
          <div>
            <label style={lbl}>Required Date *</label>
            <input style={inp} type="date" min={today} value={form.requiredDate} onChange={e=>set("requiredDate",e.target.value)} />
            {err("requiredDate")}
          </div>
          <div>
            <label style={lbl}>Emergency Level *</label>
            <select style={{...inp,cursor:"pointer"}} value={form.emergency} onChange={e=>set("emergency",e.target.value)}>
              <option value="Normal">Normal</option>
              <option value="Urgent">Urgent</option>
              <option value="In Future">In Future</option>
            </select>
          </div>
        </div>

        {form.emergency==="Urgent" && <div className="alert alert-error" style={{marginBottom:12}}>Urgent - flagged for priority processing.</div>}
        {form.emergency==="In Future" && <div className="alert alert-info" style={{marginBottom:12}}>In Future - queued for your required date.</div>}

        <div style={{borderTop:"1.5px solid #E8D5D8",paddingTop:14,marginTop:4}}>
          <div style={{fontSize:12,color:"#7A5C63",marginBottom:12}}>Sent to: <strong>Doctor to Admin to Donor</strong></div>
          <button className="btn btn-primary" onClick={submit}><Icon name="heart"/>Submit Blood Request</button>
        </div>
      </div>
    </div>
  );
}

const NavRow = ({children}) => (
  <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:0}}>{children}</div>
);

function NavRequestModal({ user, bloodStock, requests, setRequests, addNotification, onClose }) {
  const today = new Date().toISOString().split("T")[0];
  const [form, setForm] = useState({
    bloodGroup:"", quantity:1, requiredDate:"", patientName:"",
    hospital:"", doctorName:"", contact: user.phone||"", emergency:"Normal", patientMedical:""
  });
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState("");

  // Lock body scroll while modal is open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const set = (k, v) => { setForm(f=>({...f,[k]:v})); setErrors(e=>({...e,[k]:""})); };

  const validate = () => {
    const e = {};
    if (!form.bloodGroup)          e.bloodGroup  = "Required";
    if (!form.patientName.trim())  e.patientName = "Required";
    if (!form.hospital.trim())     e.hospital    = "Required";
    if (!form.contact.trim())      e.contact     = "Required";
    else if (!/^[\d\s\+\-\(\)]{7,15}$/.test(form.contact.trim())) e.contact = "Invalid phone number";
    if (!form.requiredDate)        e.requiredDate = "Required";
    else if (form.requiredDate < today) e.requiredDate = "Cannot be a past date";
    if (Number(form.quantity) < 1) e.quantity    = "Must be at least 1";
    return e;
  };

  const submit = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    const req = {
      id: genReqId(), recipientId: user.id, recipientName: user.name||user.username,
      ...form, quantity: Number(form.quantity), status:"Pending", date: today, remarks:""
    };
    setRequests(r => [...r, req]);
    addNotification(`✅ Request ${req.id} submitted! Sent to Doctor & Admin.`);
    if (form.emergency === "Urgent") addNotification(`🚨 Urgent request ${req.id} flagged for priority!`);
    setSuccess(`Request ${req.id} submitted successfully!`);
    setTimeout(() => onClose(), 2500);
  };

  const F = ({k, label, required, children}) => (
    <div className="form-group">
      <label className="form-label">{label}{required ? " *" : ""}</label>
      {children}
      {errors[k] && <div className="form-error">⚠ {errors[k]}</div>}
    </div>
  );

  // Inline styles for the overlay and card — no className dependencies so nothing can override
  const overlayStyle = {
    position:"fixed", inset:0,
    background:"rgba(26,10,13,0.65)",
    zIndex:999999,
    display:"flex", alignItems:"center", justifyContent:"center",
    padding:20,
    isolation:"isolate",
  };

  const cardStyle = {
    background:"#fff",
    borderRadius:12,
    width:"100%", maxWidth:540,
    maxHeight:"92vh",
    overflowY:"auto",
    boxShadow:"0 24px 80px rgba(0,0,0,0.35)",
    position:"relative",
    zIndex:1,
    isolation:"isolate",
  };

  const inputStyle = {
    display:"block", width:"100%", minWidth:0,
    padding:"11px 14px",
    border:"1.5px solid #E8D5D8",
    borderRadius:8,
    fontSize:14,
    fontFamily:"'DM Sans',sans-serif",
    color:"#1A0A0D",
    background:"#fff",
    outline:"none",
    boxSizing:"border-box",
    pointerEvents:"all",
    userSelect:"text",
    WebkitUserSelect:"text",
    cursor:"text",
  };

  const selectStyle = { ...inputStyle, cursor:"pointer", appearance:"auto" };

  const labelStyle = {
    display:"block",
    fontSize:11, fontWeight:700,
    textTransform:"uppercase",
    letterSpacing:"1px",
    color:"#7A5C63",
    marginBottom:6,
  };

  const sectionStyle = {
    fontSize:11, fontWeight:700,
    textTransform:"uppercase",
    letterSpacing:2,
    color:"#C0152A",
    borderBottom:"1px solid #E8D5D8",
    paddingBottom:6,
    marginBottom:14,
    marginTop:4,
  };

  const errStyle = { color:"#C0152A", fontSize:12, marginTop:4 };

  return (
    <div style={overlayStyle} onClick={e=>{ if(e.target===e.currentTarget) onClose(); }}>
      <div style={cardStyle}>

        {/* Header */}
        <div style={{padding:"20px 24px 16px", borderBottom:"1.5px solid #E8D5D8", display:"flex", alignItems:"flex-start", justifyContent:"space-between", position:"sticky", top:0, background:"#fff", zIndex:2}}>
          <div>
            <div style={{fontFamily:"'Playfair Display',serif", fontSize:22, fontWeight:700, color:"#1A0A0D", marginBottom:4}}>
              Request Blood for a Patient
            </div>
            <div style={{fontSize:12, color:"#7A5C63"}}>Fields marked * are required · Sent to Doctor → Admin</div>
          </div>
          <button onClick={onClose}
            style={{background:"#F5EDE8",border:"none",borderRadius:"50%",width:34,height:34,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginLeft:12}}>
            <Icon name="x" size={16}/>
          </button>
        </div>

        {/* Body */}
        <div style={{padding:"20px 24px 24px"}}>

          {success && (
            <div style={{background:"#E8FFF0",border:"1.5px solid #B8E6CC",borderRadius:8,padding:"12px 16px",fontSize:13,color:"#1A7A4A",marginBottom:16,fontWeight:600}}>
              ✅ {success}
            </div>
          )}

          {/* ── Patient Information ── */}
          <div style={sectionStyle}>Patient Information</div>

          <div style={{marginBottom:12}}>
            <label style={labelStyle}>Patient Full Name *</label>
            <input style={inputStyle} value={form.patientName}
              onChange={e=>set("patientName",e.target.value)}
              placeholder="e.g. Karim Uddin" />
            {errors.patientName && <div style={errStyle}>⚠ {errors.patientName}</div>}
          </div>

          <div style={{marginBottom:12}}>
            <label style={labelStyle}>Hospital Name *</label>
            <input style={inputStyle} value={form.hospital}
              onChange={e=>set("hospital",e.target.value)}
              placeholder="e.g. Dhaka Medical College Hospital" />
            {errors.hospital && <div style={errStyle}>⚠ {errors.hospital}</div>}
          </div>

          <div style={{marginBottom:12}}>
            <label style={labelStyle}>Patient Medical Details</label>
            <textarea value={form.patientMedical} onChange={e=>set("patientMedical",e.target.value)}
              placeholder="e.g. diagnosis, medical condition, reason for blood need…"
              rows={3}
              style={{...inputStyle,resize:"vertical",minHeight:80,cursor:"text"}} />
          </div>

          <div style={{marginBottom:12}}>
            <label style={labelStyle}>Doctor's Name</label>
            <input style={inputStyle} value={form.doctorName}
              onChange={e=>set("doctorName",e.target.value)}
              placeholder="Optional" />
          </div>

          <div style={{marginBottom:12}}>
            <label style={labelStyle}>Contact Number *</label>
            <input style={inputStyle} type="tel" value={form.contact}
              onChange={e=>set("contact",e.target.value)}
              placeholder="e.g. 01711234567" />
            {errors.contact && <div style={errStyle}>⚠ {errors.contact}</div>}
          </div>

          {/* ── Blood Requirements ── */}
          <div style={sectionStyle}>Blood Requirements</div>

          <NavRow>
            <div style={{marginBottom:12}}>
              <label style={labelStyle}>Blood Group *</label>
              <select style={selectStyle} value={form.bloodGroup}
                onChange={e=>set("bloodGroup",e.target.value)}>
                <option value="">Select group…</option>
                {BLOOD_GROUPS.map(g=><option key={g} value={g}>{g}</option>)}
              </select>
              {errors.bloodGroup && <div style={errStyle}>⚠ {errors.bloodGroup}</div>}
            </div>
            <div style={{marginBottom:12}}>
              <label style={labelStyle}>Quantity (bags) *</label>
              <input style={inputStyle} type="number" min="1" value={form.quantity}
                onChange={e=>set("quantity",e.target.value)}
                placeholder="e.g. 2" />
              {errors.quantity && <div style={errStyle}>⚠ {errors.quantity}</div>}
            </div>
          </NavRow>

          {/* Live stock preview */}
          {form.bloodGroup && (
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderRadius:8,marginBottom:14,background:(bloodStock[form.bloodGroup]||0)===0?"#FFE8EC":(bloodStock[form.bloodGroup]||0)<4?"#FFF8E8":"#E8FFF0"}}>
              <span style={{fontFamily:"'Playfair Display',serif",fontWeight:700,fontSize:18,color:"#C0152A"}}>{form.bloodGroup}</span>
              <span style={{fontSize:13,fontWeight:600,color:(bloodStock[form.bloodGroup]||0)===0?"#C0152A":(bloodStock[form.bloodGroup]||0)<4?"#B85C00":"#1A7A4A"}}>
                {bloodStock[form.bloodGroup]||0} bags &nbsp;·&nbsp; {stockStatus(bloodStock[form.bloodGroup]||0)}
              </span>
            </div>
          )}

          <NavRow>
            <div style={{marginBottom:12}}>
              <label style={labelStyle}>Required Date *</label>
              <input style={inputStyle} type="date" min={today} value={form.requiredDate}
                onChange={e=>set("requiredDate",e.target.value)} />
              {errors.requiredDate && <div style={errStyle}>⚠ {errors.requiredDate}</div>}
            </div>
            <div style={{marginBottom:12}}>
              <label style={labelStyle}>Emergency Level *</label>
              <select style={selectStyle} value={form.emergency}
                onChange={e=>set("emergency",e.target.value)}>
                <option value="Normal">✓ Normal</option>
                <option value="Urgent">🚨 Urgent</option>
                <option value="In Future">📅 In Future</option>
              </select>
            </div>
          </NavRow>

          {form.emergency==="Urgent" && (
            <div style={{background:"#FFE8EC",border:"1.5px solid #F5C0C8",borderRadius:8,padding:"10px 14px",fontSize:13,color:"#C0152A",fontWeight:600,marginBottom:12}}>
              🚨 Urgent — flagged for priority processing by Doctor & Admin
            </div>
          )}
          {form.emergency==="In Future" && (
            <div style={{background:"#E8F0FF",border:"1.5px solid #B8CCEE",borderRadius:8,padding:"10px 14px",fontSize:13,color:"#1A4A7A",marginBottom:12}}>
              📅 In Future — request will be queued for your required date
            </div>
          )}

          {/* Footer */}
          <div style={{borderTop:"1.5px solid #E8D5D8",paddingTop:16,marginTop:8}}>
            <div style={{fontSize:11,color:"#7A5C63",marginBottom:14,lineHeight:1.6}}>
              ✓ Sent to: <strong>Doctor → Admin → Donor</strong> &nbsp;·&nbsp;
              Track status in <strong>History → Blood Request Status</strong>
            </div>
            <div style={{display:"flex",gap:10}}>
              <button onClick={submit}
                style={{flex:1,padding:"12px",background:"#C0152A",color:"white",border:"none",borderRadius:8,fontWeight:700,fontSize:14,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8,fontFamily:"'DM Sans',sans-serif"}}>
                <Icon name="heart" size={16}/> Submit Blood Request
              </button>
              <button onClick={onClose}
                style={{padding:"12px 20px",background:"#F5EDE8",border:"1.5px solid #E8D5D8",borderRadius:8,fontWeight:600,fontSize:14,cursor:"pointer",color:"#7A5C63",fontFamily:"'DM Sans',sans-serif"}}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DoctorApp({ user, page, setPage, requests, setRequests, addNotification, users, setUsers, bloodStock }) {
  const [remarkModal, setRemarkModal] = useState(null);
  const [remark, setRemark] = useState("");
  const [remarkErr, setRemarkErr] = useState("");
  const [viewModal, setViewModal] = useState(null); // request id to view detail

  // Profile state
  const [edit, setEdit]     = useState(false);
  const [form, setForm]     = useState({ ...user });
  const [saveOk, setSaveOk] = useState("");

  // Password state
  const [pwForm, setPwForm]   = useState({ current:"", newPw:"", confirm:"" });
  const [pwError, setPwError] = useState("");
  const [pwOk, setPwOk]       = useState("");

  const saveProfile = () => {
    if (setUsers) setUsers(us => us.map(u => u.id === user.id ? { ...u, ...form } : u));
    Object.assign(user, form);
    setSaveOk("Profile updated successfully!");
    setEdit(false);
    setTimeout(() => setSaveOk(""), 3000);
  };

  const changePassword = () => {
    setPwError(""); setPwOk("");
    if (!pwForm.current || !pwForm.newPw || !pwForm.confirm) { setPwError("All password fields are required."); return; }
    if (pwForm.current !== user.password) { setPwError("Current password is incorrect."); return; }
    if (pwForm.newPw.length < 6) { setPwError("New password must be at least 6 characters."); return; }
    if (pwForm.newPw !== pwForm.confirm) { setPwError("Passwords do not match."); return; }
    if (setUsers) setUsers(us => us.map(u => u.id === user.id ? { ...u, password: pwForm.newPw } : u));
    user.password = pwForm.newPw;
    setPwOk("Password changed successfully!");
    setPwForm({ current:"", newPw:"", confirm:"" });
    setTimeout(() => setPwOk(""), 4000);
  };

  const inp = {display:"block",width:"100%",padding:"11px 14px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,fontFamily:"'DM Sans',sans-serif",color:"#1A0A0D",background:"#fff",outline:"none",boxSizing:"border-box"};
  const lbl = {display:"block",fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:"1px",color:"#7A5C63",marginBottom:6};
  const strength = pwForm.newPw.length;

  const [docSearch, setDocSearch] = useState("");
  const [docFilter, setDocFilter] = useState("all");

  const decide = (id, decision) => {
    if (!remark.trim()) { setRemarkErr("Remark is required before submitting your decision."); return; }
    const req = requests.find(r => r.id === id);
    if (req && req.submittedById === user.id) { setRemarkErr("You cannot review a request you submitted."); return; }
    const newStatus = decision === "Approved" ? "Pre-Approved" : "Rejected";
    setRequests(rs => rs.map(r => r.id === id ? { ...r, status: newStatus, doctorRemark: remark } : r));
    addNotification(`Request ${id} ${newStatus} by Dr. ${user.name || user.username}. ${decision === "Approved" ? "Sent to Admin for final approval." : "Rejected."}`);
    setRemarkModal(null); setRemark(""); setRemarkErr("");
  };

  if (page === "profile") return (
    <div>
      <div className="page-header"><h1 className="page-title">My Profile</h1></div>
      {saveOk && <div className="alert alert-success">{saveOk}</div>}

      {/* ── Personal & Professional Information ── */}
      <div className="card" style={{marginBottom:20}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <h3 className="card-title">Personal & Professional Information</h3>
          <button className="btn btn-outline btn-sm" onClick={()=>{ setEdit(e=>!e); setForm({...user}); }}>
            <Icon name="edit" size={14}/>{edit ? "Cancel" : "Edit Profile"}
          </button>
        </div>

        {edit ? (
          <>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
              <div><label style={lbl}>Full Name</label><input style={inp} value={form.name||""} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Full name" /></div>
              <div><label style={lbl}>Email</label><input style={inp} type="email" value={form.email||""} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="example@email.com" /></div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
              <div><label style={lbl}>Phone</label><input style={inp} value={form.phone||""} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} placeholder="e.g. 01711234567" /></div>
              <div><label style={lbl}>Qualification</label><input style={inp} value={form.qualification||""} onChange={e=>setForm(f=>({...f,qualification:e.target.value}))} placeholder="e.g. MBBS, MD" /></div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
              <div><label style={lbl}>Hospital</label><input style={inp} value={form.hospital||""} onChange={e=>setForm(f=>({...f,hospital:e.target.value}))} placeholder="Hospital name" /></div>
              <div>
                <label style={lbl}>Date of Birth</label>
                <input style={inp} type="date"
                  max={new Date(Date.now()-18*31557600000).toISOString().split("T")[0]}
                  value={form.dob||""} onChange={e=>setForm(f=>({...f,dob:e.target.value}))} />
              </div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
              <div>
                <label style={lbl}>Gender</label>
                <select style={{...inp,cursor:"pointer"}} value={form.gender||""} onChange={e=>setForm(f=>({...f,gender:e.target.value}))}>
                  <option value="">Select</option>
                  {["Male","Female","Other"].map(g=><option key={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label style={lbl}>Blood Group</label>
                <select style={{...inp,cursor:"pointer"}} value={form.bloodGroup||""} onChange={e=>setForm(f=>({...f,bloodGroup:e.target.value}))}>
                  <option value="">Select</option>
                  {BLOOD_GROUPS.map(g=><option key={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div style={{marginBottom:12}}><label style={lbl}>Address</label><input style={inp} value={form.address||""} onChange={e=>setForm(f=>({...f,address:e.target.value}))} placeholder="City / area" /></div>
            <div style={{display:"flex",gap:10,marginTop:4}}>
              <button className="btn btn-primary" onClick={saveProfile}>Save Changes</button>
              <button className="btn btn-ghost" onClick={()=>setEdit(false)}>Cancel</button>
            </div>
          </>
        ) : (
          <div className="info-grid">
            {[
              ["Doctor ID",    user.id],
              ["Full Name",    user.name||"—"],
              ["Email",        user.email||"—"],
              ["Phone",        user.phone||"—"],
              ["Qualification",user.qualification||"—"],
              ["Hospital",     user.hospital||"—"],
              ["Date of Birth",user.dob||"—"],
              ["Age",          user.dob ? Math.floor((Date.now()-new Date(user.dob))/31557600000)+" years" : "—"],
              ["Gender",       user.gender||"—"],
              ["Blood Group",  user.bloodGroup||"—"],
              ["Address",      user.address||"—"],
            ].map(([l,v])=>(
              <div key={l} className="info-item">
                <div className="info-item-label">{l}</div>
                <div className="info-item-val">{v}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Change Password ── */}
      <div className="card">
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
          <div style={{width:36,height:36,borderRadius:10,background:"#FFE8EC",color:"var(--crimson)",display:"flex",alignItems:"center",justifyContent:"center"}}>
            <Icon name="shield" size={18}/>
          </div>
          <div>
            <h3 className="card-title" style={{marginBottom:0}}>Change Password</h3>
            <p style={{fontSize:12,color:"var(--muted)",marginTop:2}}>Choose a strong password of at least 6 characters</p>
          </div>
        </div>

        {pwError && <div className="alert alert-error">{pwError}</div>}
        {pwOk    && <div className="alert alert-success">{pwOk}</div>}

        <div style={{marginBottom:12}}>
          <label style={lbl}>Current Password</label>
          <input style={inp} type="password" placeholder="Enter current password"
            value={pwForm.current} onChange={e=>setPwForm(f=>({...f,current:e.target.value}))} />
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
          <div>
            <label style={lbl}>New Password</label>
            <input style={inp} type="password" placeholder="Min. 6 characters"
              value={pwForm.newPw} onChange={e=>setPwForm(f=>({...f,newPw:e.target.value}))} />
          </div>
          <div>
            <label style={lbl}>Confirm New Password</label>
            <input style={inp} type="password" placeholder="Repeat new password"
              value={pwForm.confirm} onChange={e=>setPwForm(f=>({...f,confirm:e.target.value}))} />
          </div>
        </div>

        {strength > 0 && (
          <div style={{marginBottom:14}}>
            <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:1,color:"var(--muted)",marginBottom:4}}>
              Strength:&nbsp;
              <span style={{color:strength<6?"var(--crimson)":strength<10?"var(--warning)":"var(--success)"}}>
                {strength<6?"Weak":strength<10?"Fair":"Strong"}
              </span>
            </div>
            <div style={{height:4,borderRadius:2,background:"var(--border)",overflow:"hidden"}}>
              <div style={{height:"100%",borderRadius:2,transition:"width .3s, background .3s",
                width:strength<6?"30%":strength<10?"65%":"100%",
                background:strength<6?"var(--crimson)":strength<10?"var(--warning)":"var(--success)"
              }}/>
            </div>
          </div>
        )}

        <button className="btn btn-primary" onClick={changePassword}>
          <Icon name="shield" size={16}/>Update Password
        </button>
      </div>
    </div>
  );

  if (page === "bloodrequest") return <DoctorBloodRequestForm user={user} requests={requests} setRequests={setRequests} addNotification={addNotification} bloodStock={bloodStock||{}} />;

  const pending = requests.filter(r => r.status === "Pending");

  // Requests visible to doctor (all requests for review page, pending for dashboard)
  const allForDoctor = page === "requests" ? requests : pending;

  // Search + filter
  const q = docSearch.toLowerCase();
  const displayed = allForDoctor.filter(r => {
    const matchSearch = !q ||
      (r.id||"").toLowerCase().includes(q) ||
      (r.patientName||"").toLowerCase().includes(q) ||
      (r.bloodGroup||"").toLowerCase().includes(q) ||
      (r.hospital||"").toLowerCase().includes(q) ||
      (r.emergency||"").toLowerCase().includes(q) ||
      (r.status||"").toLowerCase().includes(q);
    const matchFilter =
      docFilter === "all" ? true :
      docFilter === "pending" ? r.status === "Pending" :
      docFilter === "preapproved" ? r.status === "Pre-Approved" :
      docFilter === "rejected" ? r.status === "Rejected" :
      docFilter === "approved" ? r.status === "Approved" : true;
    return matchSearch && matchFilter;
  });

  return (
    <div>
      <div className="page-header"><h1 className="page-title">{page === "requests" ? "Blood Requests" : "Doctor Dashboard"}</h1></div>

      {/* Review remark modal */}
      {remarkModal && (
        <div className="modal-overlay" onClick={() => { setRemarkModal(null); setRemark(""); setRemarkErr(""); }}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Review Request</h2>
              <button className="btn btn-ghost btn-sm" onClick={()=>{ setRemarkModal(null); setRemark(""); setRemarkErr(""); }}><Icon name="x"/></button>
            </div>
            <div className="modal-body">
              {(() => {
                const req = requests.find(r => r.id === remarkModal);
                return req ? (
                  <div style={{background:"var(--warm-gray)",borderRadius:8,padding:"12px 14px",marginBottom:14,display:"flex",gap:12,alignItems:"center"}}>
                    <BloodBadge bg={req.bloodGroup}/>
                    <div style={{fontSize:13}}>
                      <div style={{fontWeight:600}}>{req.patientName} · {req.hospital}</div>
                      <div style={{color:"var(--muted)",fontSize:12}}>{req.quantity} bag{req.quantity>1?"s":""} · <EmergencyBadge e={req.emergency}/></div>
                    </div>
                  </div>
                ) : null;
              })()}
              <div className="form-group">
                <label className="form-label">
                  Medical Remark / Justification *
                </label>
                <textarea className="form-textarea"
                  value={remark}
                  onChange={e=>{ setRemark(e.target.value); if(e.target.value.trim()) setRemarkErr(""); }}
                  placeholder="Enter medical notes, urgency assessment, or justification for your decision…"
                  style={{minHeight:100, border: remarkErr ? "1.5px solid var(--crimson)" : undefined}} />
                {remarkErr && <div style={{color:"var(--crimson)",fontSize:12,marginTop:4,fontWeight:500}}>⚠ {remarkErr}</div>}
              </div>
              <div style={{fontSize:12,color:"var(--muted)",marginBottom:14}}>
                Pre-approving sends the request to Admin for final approval. Rejecting closes the request.
              </div>
              <div style={{display:"flex",gap:10}}>
                <button className="btn btn-success" onClick={()=>decide(remarkModal,"Approved")}>
                  <Icon name="check"/>Pre-Approve → Admin
                </button>
                <button className="btn btn-danger" onClick={()=>decide(remarkModal,"Rejected")}>
                  <Icon name="x"/>Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {page === "dashboard" && (
        <div className="stat-grid">
          <StatCard icon="clipboard" color="red"    num={requests.filter(r=>r.status==="Pending").length}      label="Pending Review" />
          <StatCard icon="check"     color="green"  num={requests.filter(r=>r.status==="Pre-Approved").length} label="Pre-Approved" />
          <StatCard icon="check"     color="blue"   num={requests.filter(r=>r.status==="Approved").length}     label="Approved by Admin" />
          <StatCard icon="x"         color="orange" num={requests.filter(r=>r.status==="Rejected").length}     label="Rejected" />
        </div>
      )}

      <div className="card">
        <h3 className="card-title">{page === "requests" ? "All Blood Requests" : "Requests Pending Your Review"}</h3>

        {page === "requests" && (
          <div style={{display:"flex",gap:10,alignItems:"center",margin:"12px 0",flexWrap:"wrap"}}>
            <div style={{position:"relative",flex:1,minWidth:200}}>
              <span style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:"var(--muted)",display:"flex"}}><Icon name="search" size={14}/></span>
              <input value={docSearch} onChange={e=>setDocSearch(e.target.value)}
                placeholder="Search patient, hospital, blood group…"
                style={{width:"100%",paddingLeft:32,padding:"8px 12px 8px 32px",border:"1.5px solid var(--border)",borderRadius:8,fontSize:13,fontFamily:"'DM Sans',sans-serif",outline:"none"}} />
            </div>
            {[
              {k:"all",        label:"All"},
              {k:"pending",    label:"Pending"},
              {k:"preapproved",label:"Pre-Approved"},
              {k:"approved",   label:"Approved"},
              {k:"rejected",   label:"Rejected"},
            ].map(f=>(
              <button key={f.k} onClick={()=>setDocFilter(f.k)}
                style={{padding:"7px 13px",borderRadius:6,border:`1.5px solid ${docFilter===f.k?"var(--crimson)":"var(--border)"}`,background:docFilter===f.k?"var(--crimson)":"transparent",color:docFilter===f.k?"white":"var(--muted)",cursor:"pointer",fontSize:12,fontFamily:"'DM Sans',sans-serif",fontWeight:600}}>
                {f.label}
              </button>
            ))}
          </div>
        )}

        <div className="table-wrap" style={{marginTop:page==="requests"?0:12}}>
          <table>
            <thead><tr><th>ID</th><th>Patient</th><th>Blood</th><th>Bags</th><th>Hospital</th><th>Emergency</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
      {/* ── View Request Detail Modal ── */}
      {viewModal && (() => {
        const r = requests.find(x => x.id === viewModal);
        if (!r) return null;
        const field = (label, value) => (
          <div style={{marginBottom:14}}>
            <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:"1px",color:"#7A5C63",marginBottom:5}}>{label}</div>
            <div style={{padding:"11px 14px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,background:"#FAFAFA",color:"#1A0A0D",minHeight:42,display:"flex",alignItems:"center"}}>{value||"—"}</div>
          </div>
        );
        return (
          <div className="modal-overlay" onClick={()=>setViewModal(null)}>
            <div className="modal" onClick={e=>e.stopPropagation()} style={{maxWidth:560,maxHeight:"90vh",overflowY:"auto"}}>
              <div className="modal-header" style={{position:"sticky",top:0,background:"#fff",zIndex:2}}>
                <div>
                  <h2 className="modal-title">Blood Request — {r.id}</h2>
                  <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>Read-only view · submitted {r.date||"—"}</div>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={()=>setViewModal(null)}><Icon name="x"/></button>
              </div>
              <div className="modal-body">
                {/* Status banner */}
                <div style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderRadius:8,marginBottom:18,background:"#F9F5F5",border:"1.5px solid #E8D5D8"}}>
                  <StatusBadge s={r.status}/>
                  <EmergencyBadge e={r.emergency}/>
                  {r.submittedByRole==="doctor" && <span style={{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:20,background:"#EEF2FF",color:"#4B5EBD",border:"1px solid #C7D0F5"}}>Doctor Submitted</span>}
                </div>

                {/* Patient Info */}
                <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"1.5px",color:"var(--crimson)",marginBottom:12,paddingBottom:6,borderBottom:"1.5px solid #F5E8E8"}}>Patient Information</div>
                {field("Patient Full Name", r.patientName)}
                {field("Hospital", r.hospital)}
                {field("Patient Medical Details", r.patientMedical)}

                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  <div>{field("Doctor's Name", r.doctorName)}</div>
                  <div>{field("Contact Number", r.contact)}</div>
                </div>

                {/* Blood Requirements */}
                <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"1.5px",color:"var(--crimson)",marginBottom:12,paddingBottom:6,borderBottom:"1.5px solid #F5E8E8",marginTop:8}}>Blood Requirements</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  <div>{field("Blood Group", r.bloodGroup ? <BloodBadge bg={r.bloodGroup}/> : "—")}</div>
                  <div>{field("Quantity (bags)", r.quantity)}</div>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  <div>{field("Required Date", r.requiredDate)}</div>
                  <div>{field("Emergency Level", r.emergency ? <EmergencyBadge e={r.emergency}/> : "—")}</div>
                </div>

                {/* Remarks */}
                {(r.remarks||r.doctorRemark) && (
                  <>
                    <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"1.5px",color:"var(--crimson)",marginBottom:12,paddingBottom:6,borderBottom:"1.5px solid #F5E8E8",marginTop:8}}>Remarks</div>
                    {r.remarks && field("Submission Remarks", r.remarks)}
                    {r.doctorRemark && field("Doctor's Remark", r.doctorRemark)}
                  </>
                )}

                {/* Action if Pending and not own request */}
                {r.status === "Pending" && r.submittedById !== user.id && (
                  <div style={{marginTop:8,paddingTop:14,borderTop:"1.5px solid #E8D5D8"}}>
                    <button className="btn btn-primary" onClick={()=>{ setViewModal(null); setRemarkModal(r.id); setRemark(""); setRemarkErr(""); }}>
                      <Icon name="clipboard" size={14}/>Review This Request
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

              {displayed.map(r => (
                <tr key={r.id} onClick={()=>setViewModal(r.id)}
                  style={{cursor:"pointer"}}
                  onMouseEnter={e=>e.currentTarget.style.background="rgba(192,21,42,0.03)"}
                  onMouseLeave={e=>e.currentTarget.style.background=""}>
                  <td>{r.id}</td>
                  <td>{r.patientName}</td>
                  <td><BloodBadge bg={r.bloodGroup}/></td>
                  <td>{r.quantity}</td>
                  <td style={{fontSize:12}}>{r.hospital||"—"}</td>
                  <td><EmergencyBadge e={r.emergency}/></td>
                  <td><StatusBadge s={r.status}/></td>
                  <td onClick={e=>e.stopPropagation()}>
                    {r.submittedById === user.id ? (
                      <span style={{fontSize:11,fontWeight:700,padding:"3px 9px",borderRadius:20,background:"#EEF2FF",color:"#4B5EBD",border:"1px solid #C7D0F5"}}>Your Request</span>
                    ) : r.status === "Pending" ? (
                      <button className="btn btn-outline btn-sm" onClick={()=>{ setRemarkModal(r.id); setRemark(""); setRemarkErr(""); }}>
                        <Icon name="clipboard" size={13}/>Review
                      </button>
                    ) : (
                      <span style={{color:"var(--muted)",fontSize:12,fontStyle:"italic"}}>
                        {r.doctorRemark || r.remarks || "—"}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {displayed.length === 0 && (
                <tr><td colSpan={8} style={{textAlign:"center",color:"var(--muted)",padding:24}}>
                  {docSearch ? `No requests match "${docSearch}".` : "No requests found."}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── ADMIN APP ────────────────────────────────────────────────────────────────
// ─── DOCTOR BLOOD REQUEST FORM ────────────────────────────────────────────────
function DoctorBloodRequestForm({ user, requests, setRequests, addNotification, bloodStock }) {
  const today = new Date().toISOString().split("T")[0];
  const [form, setForm] = useState({
    bloodGroup:"", quantity:1, requiredDate:"", patientName:"",
    hospital: user.hospital||"", doctorName: user.name||"",
    contact: user.phone||"", emergency:"Normal", patientMedical:""
  });
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState("");

  const set = (k, v) => { setForm(f=>({...f,[k]:v})); setErrors(e=>({...e,[k]:""})); };

  const validate = () => {
    const e = {};
    if (!form.bloodGroup)          e.bloodGroup  = "Blood group is required.";
    if (!form.patientName.trim())  e.patientName = "Patient name is required.";
    if (!form.hospital.trim())     e.hospital    = "Hospital name is required.";
    if (!form.contact.trim())      e.contact     = "Contact number is required.";
    else if (!/^[\d\s\+\-\(\)]{7,15}$/.test(form.contact.trim())) e.contact = "Enter a valid phone number.";
    if (!form.requiredDate)        e.requiredDate = "Required date is needed.";
    else if (form.requiredDate < today) e.requiredDate = "Date cannot be in the past.";
    if (Number(form.quantity) < 1) e.quantity    = "Quantity must be at least 1.";
    return e;
  };

  const submit = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    const req = {
      id: genReqId(),
      recipientId: user.id,
      recipientName: user.name||user.username,
      submittedById: user.id,
      submittedByRole: "doctor",
      ...form,
      quantity: Number(form.quantity),
      status: "Pending",
      date: today,
      remarks: `Submitted by Dr. ${user.name||user.username}`
    };
    setRequests(r => [...r, req]);
    addNotification(`Blood request ${req.id} submitted by Dr. ${user.name||user.username} — awaiting Admin approval.`);
    if (form.emergency === "Urgent") addNotification(`🚨 Urgent request ${req.id} needs immediate Admin attention!`);
    setSuccess(`Request ${req.id} submitted successfully. Awaiting Admin approval.`);
    setForm({ bloodGroup:"", quantity:1, requiredDate:"", patientName:"", hospital:user.hospital||"", doctorName:user.name||"", contact:user.phone||"", emergency:"Normal", patientMedical:"" });
    setErrors({});
  };

  const inp = {display:"block",width:"100%",padding:"11px 14px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,fontFamily:"'DM Sans',sans-serif",color:"#1A0A0D",background:"#fff",outline:"none",boxSizing:"border-box"};
  const lbl = {display:"block",fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:"1px",color:"#7A5C63",marginBottom:6};
  const err = (k) => errors[k] ? <div style={{color:"#C0152A",fontSize:12,marginTop:4}}>⚠ {errors[k]}</div> : null;
  const row = {display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14};

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Request Blood</h1>
        <p className="page-sub">Submit a blood request for a patient — your requests are pre-approved</p>
      </div>
      {success && <div className="alert alert-success">{success}</div>}
      <div className="card">
        {/* Patient Information */}
        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:2,color:"#C0152A",borderBottom:"1px solid #E8D5D8",paddingBottom:6,marginBottom:14}}>Patient Information</div>

        <div style={row}>
          <div>
            <label style={lbl}>Patient Full Name *</label>
            <input style={inp} value={form.patientName} onChange={e=>set("patientName",e.target.value)} placeholder="e.g. Karim Uddin" />
            {err("patientName")}
          </div>
          <div>
            <label style={lbl}>Hospital Name *</label>
            <input style={inp} value={form.hospital} onChange={e=>set("hospital",e.target.value)} placeholder="e.g. Dhaka Medical College" />
            {err("hospital")}
          </div>
        </div>

        <div style={{marginBottom:14}}>
          <label style={lbl}>Patient Medical Details</label>
          <textarea style={{...inp,resize:"vertical",minHeight:80}} value={form.patientMedical} onChange={e=>set("patientMedical",e.target.value)}
            placeholder="e.g. diagnosis, medical condition, reason for blood need…" rows={3} />
        </div>

        <div style={row}>
          <div>
            <label style={lbl}>Doctor's Name</label>
            <input style={inp} value={form.doctorName} onChange={e=>set("doctorName",e.target.value)} placeholder="Your name" />
          </div>
          <div>
            <label style={lbl}>Contact Number *</label>
            <input style={inp} value={form.contact} onChange={e=>set("contact",e.target.value)} placeholder="e.g. 01711234567" />
            {err("contact")}
          </div>
        </div>

        {/* Blood Requirements */}
        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:2,color:"#C0152A",borderBottom:"1px solid #E8D5D8",paddingBottom:6,marginBottom:14}}>Blood Requirements</div>

        <div style={row}>
          <div>
            <label style={lbl}>Blood Group *</label>
            <select style={{...inp,cursor:"pointer"}} value={form.bloodGroup} onChange={e=>set("bloodGroup",e.target.value)}>
              <option value="">Select group…</option>
              {BLOOD_GROUPS.map(g=><option key={g}>{g}</option>)}
            </select>
            {err("bloodGroup")}
          </div>
          <div>
            <label style={lbl}>Quantity (bags) *</label>
            <input style={inp} type="number" min="1" value={form.quantity} onChange={e=>set("quantity",e.target.value)} placeholder="e.g. 2" />
            {err("quantity")}
          </div>
        </div>

        {/* Live stock preview */}
        {form.bloodGroup && (
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderRadius:8,marginBottom:14,background:(bloodStock[form.bloodGroup]||0)===0?"#FFE8EC":(bloodStock[form.bloodGroup]||0)<4?"#FFF8E8":"#E8FFF0"}}>
            <span style={{fontFamily:"'Playfair Display',serif",fontWeight:700,fontSize:18,color:"#C0152A"}}>{form.bloodGroup}</span>
            <span style={{fontSize:13,fontWeight:600,color:(bloodStock[form.bloodGroup]||0)===0?"#C0152A":(bloodStock[form.bloodGroup]||0)<4?"#B85C00":"#1A7A4A"}}>
              {bloodStock[form.bloodGroup]||0} bags in stock &nbsp;·&nbsp; {stockStatus(bloodStock[form.bloodGroup]||0)}
            </span>
          </div>
        )}

        <div style={row}>
          <div>
            <label style={lbl}>Required Date *</label>
            <input style={inp} type="date" min={today} value={form.requiredDate} onChange={e=>set("requiredDate",e.target.value)} />
            {err("requiredDate")}
          </div>
          <div>
            <label style={lbl}>Emergency Level *</label>
            <select style={{...inp,cursor:"pointer"}} value={form.emergency} onChange={e=>set("emergency",e.target.value)}>
              <option value="Normal">✓ Normal</option>
              <option value="Urgent">🚨 Urgent</option>
              <option value="In Future">📅 In Future</option>
            </select>
          </div>
        </div>

        {form.emergency==="Urgent" && <div className="alert alert-error" style={{marginBottom:12}}>🚨 Urgent — will be flagged for immediate processing.</div>}
        {form.emergency==="In Future" && <div className="alert alert-info" style={{marginBottom:12}}>📅 In Future — request will be queued for the required date.</div>}

        <div style={{borderTop:"1.5px solid #E8D5D8",paddingTop:14,marginTop:4}}>
          <div style={{fontSize:12,color:"#7A5C63",marginBottom:12,lineHeight:1.6}}>
            ✓ As a doctor, your request is sent directly to <strong>Admin</strong> for approval.
          </div>
          <button className="btn btn-primary" onClick={submit}><Icon name="heart" size={16}/>Submit Blood Request</button>
        </div>
      </div>
    </div>
  );
}

function AdminApp({ user, page, setPage, users, setUsers, bloodStock, setBloodStock, stockBatches, setStockBatches, requests, setRequests, donations, addNotification }) {
  const [addStockModal, setAddStockModal] = useState(false);
  const [stockForm, setStockForm] = useState({ bloodGroup:"", quantity:1, collectionDate:"", expiryDate:"", collectionLocation:"" });
  const [addUserModal, setAddUserModal] = useState(null);
  const [userForm, setUserForm] = useState({});
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [stockFilter, setStockFilter] = useState("all");
  const [batchSearch, setBatchSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [requestSearch, setRequestSearch] = useState("");
  const [adminViewModal, setAdminViewModal] = useState(null);
  const [userViewModal, setUserViewModal] = useState(null);

  const donors = users.filter(u => u.role === "donor");
  const recipients = users.filter(u => u.role === "recipient");
  const doctors = users.filter(u => u.role === "doctor");

  const today = new Date().toISOString().split("T")[0];
  const isExpired   = (b) => b.expiryDate && b.expiryDate < today;
  const isExpiring  = (b) => b.expiryDate && !isExpired(b) && new Date(b.expiryDate) - new Date() < 7 * 86400000;
  const daysToExpiry = (b) => {
    if (!b.expiryDate) return null;
    return Math.ceil((new Date(b.expiryDate) - new Date()) / 86400000);
  };

  const addStock = () => {
    if (!stockForm.bloodGroup || !stockForm.quantity) return;
    const newBatch = {
      id: genBatchId(),
      bloodGroup: stockForm.bloodGroup,
      units: Number(stockForm.quantity),
      collectionDate: stockForm.collectionDate || today,
      expiryDate: stockForm.expiryDate || "",
      collectionLocation: stockForm.collectionLocation || "",
    };
    setStockBatches(bs => [...bs, newBatch]);
    setBloodStock(s => ({ ...s, [stockForm.bloodGroup]: (s[stockForm.bloodGroup]||0) + Number(stockForm.quantity) }));
    addNotification(`Added ${stockForm.quantity} bags of ${stockForm.bloodGroup} (Batch ${newBatch.id})`);
    setAddStockModal(false); setStockForm({ bloodGroup:"", quantity:1, collectionDate:"", expiryDate:"", collectionLocation:"" });
  };

  const deleteBatch = (batchId) => {
    const batch = stockBatches.find(b => b.id === batchId);
    if (!batch) return;
    setStockBatches(bs => bs.filter(b => b.id !== batchId));
    setBloodStock(s => ({ ...s, [batch.bloodGroup]: Math.max(0, (s[batch.bloodGroup]||0) - batch.units) }));
    addNotification(`🗑 Batch ${batchId} (${batch.bloodGroup}, ${batch.units} bags) removed — ${isExpired(batch) ? "expired" : "manual delete"}.`);
    setDeleteConfirm(null);
  };

  const purgeExpired = () => {
    const expired = stockBatches.filter(isExpired);
    if (expired.length === 0) return;
    const reductions = {};
    expired.forEach(b => { reductions[b.bloodGroup] = (reductions[b.bloodGroup]||0) + b.units; });
    setStockBatches(bs => bs.filter(b => !isExpired(b)));
    setBloodStock(s => {
      const next = { ...s };
      Object.entries(reductions).forEach(([g, qty]) => { next[g] = Math.max(0, (next[g]||0) - qty); });
      return next;
    });
    addNotification(`🧹 Purged ${expired.length} expired batch(es) — ${Object.entries(reductions).map(([g,q])=>`${g}: -${q}`).join(", ")}.`);
  };

  const deleteUser = (id) => setUsers(us => us.filter(u => u.id !== id));

  const approveRequest = (id) => {
    setRequests(rs => rs.map(r => r.id === id ? { ...r, status: "Approved" } : r));
    addNotification(`Request ${id} approved by admin.`);
  };
  const rejectRequest = (id) => {
    setRequests(rs => rs.map(r => r.id === id ? { ...r, status: "Rejected" } : r));
  };

  const totalStock = Object.values(bloodStock).reduce((a,b)=>a+b,0);
  const lowStock = Object.entries(bloodStock).filter(([,v])=>v<4).length;

  const renderStock = () => {
    const expiredCount  = stockBatches.filter(isExpired).length;
    const expiringCount = stockBatches.filter(isExpiring).length;

    const filtered = stockBatches.filter(b => {
      const matchSearch = batchSearch === "" ||
        b.bloodGroup.toLowerCase().includes(batchSearch.toLowerCase()) ||
        b.id.toLowerCase().includes(batchSearch.toLowerCase()) ||
        (b.collectionLocation || "").toLowerCase().includes(batchSearch.toLowerCase());
      const matchFilter =
        stockFilter === "all" ? true :
        stockFilter === "expired"  ? isExpired(b)  :
        stockFilter === "expiring" ? isExpiring(b) : true;
      return matchSearch && matchFilter;
    }).sort((a, b) => {
      const groupOrder = BLOOD_GROUPS.indexOf(a.bloodGroup) - BLOOD_GROUPS.indexOf(b.bloodGroup);
      if (groupOrder !== 0) return groupOrder;
      return (a.expiryDate || "9999") < (b.expiryDate || "9999") ? -1 : 1;
    });

    const expiryTag = (b) => {
      const days = daysToExpiry(b);
      if (!b.expiryDate) return <span style={{color:"var(--muted)",fontSize:11}}>—</span>;
      if (isExpired(b)) return (
        <span style={{background:"#FFE8EC",color:"var(--crimson)",padding:"2px 8px",borderRadius:20,fontSize:11,fontWeight:700}}>
          ✕ Expired {Math.abs(days)}d ago
        </span>
      );
      if (isExpiring(b)) return (
        <span style={{background:"#FFF0E8",color:"var(--warning)",padding:"2px 8px",borderRadius:20,fontSize:11,fontWeight:700}}>
          ⚠ {days}d left
        </span>
      );
      return (
        <span style={{background:"#E8FFF0",color:"var(--success)",padding:"2px 8px",borderRadius:20,fontSize:11,fontWeight:700}}>
          ✓ {days}d left
        </span>
      );
    };

    return (
      <div>
        {/* ── Delete confirmation modal ── */}
        {deleteConfirm && (() => {
          const b = stockBatches.find(x => x.id === deleteConfirm);
          if (!b) return null;
          return (
            <div className="modal-overlay" onClick={()=>setDeleteConfirm(null)}>
              <div className="modal" onClick={e=>e.stopPropagation()} style={{maxWidth:400}}>
                <div className="modal-header">
                  <h2 className="modal-title" style={{color:"var(--crimson)"}}>⚠ Confirm Delete</h2>
                  <button className="btn btn-ghost btn-sm" onClick={()=>setDeleteConfirm(null)}><Icon name="x"/></button>
                </div>
                <div className="modal-body">
                  <div style={{background:"#FFF8F0",border:"1.5px solid #E8D5D8",borderRadius:8,padding:"14px 16px",marginBottom:16}}>
                    <div style={{display:"flex",gap:12,alignItems:"center"}}>
                      <span style={{fontFamily:"'Playfair Display',serif",fontWeight:700,fontSize:24,color:"var(--crimson)"}}>{b.bloodGroup}</span>
                      <div>
                        <div style={{fontWeight:600,fontSize:13}}>{b.units} bag{b.units>1?"s":""}</div>
                        <div style={{fontSize:12,color:"var(--muted)"}}>Batch: {b.id}</div>
                        {b.collectionLocation && <div style={{fontSize:12,color:"var(--muted)"}}>Location: {b.collectionLocation}</div>}
                        {b.expiryDate && <div style={{fontSize:12,color:isExpired(b)?"var(--crimson)":"var(--muted)"}}>
                          Expiry: {b.expiryDate} {isExpired(b)?"(EXPIRED)":""}
                        </div>}
                      </div>
                    </div>
                  </div>
                  <p style={{fontSize:13,color:"var(--muted)",marginBottom:18,lineHeight:1.6}}>
                    This will permanently remove <strong>{b.units} bags of {b.bloodGroup}</strong> from stock.
                    {isExpired(b) && " This batch has already expired and should be safely discarded."}
                    {" "}This action cannot be undone.
                  </p>
                  <div style={{display:"flex",gap:10}}>
                    <button className="btn btn-danger" onClick={()=>deleteBatch(deleteConfirm)}>
                      <Icon name="trash" size={15}/>Delete Batch
                    </button>
                    <button className="btn btn-ghost" onClick={()=>setDeleteConfirm(null)}>Cancel</button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        <div className="page-header">
          <h1 className="page-title">Blood Stock Management</h1>
          <div className="header-actions">
            {expiredCount > 0 && (
              <button className="btn btn-danger btn-sm" onClick={purgeExpired}>
                <Icon name="trash" size={14}/>Purge All Expired ({expiredCount})
              </button>
            )}
            <button className="btn btn-primary" onClick={()=>setAddStockModal(true)}>
              <Icon name="plus"/>Add Blood Units
            </button>
          </div>
        </div>

        {/* Alert banners */}
        {expiredCount > 0 && (
          <div className="alert alert-error" style={{marginBottom:12}}>
            <strong>🗑 {expiredCount} expired batch{expiredCount>1?"es":""}</strong> must be discarded. Use "Purge All Expired" or delete individually below.
          </div>
        )}
        {expiringCount > 0 && (
          <div className="alert alert-error" style={{marginBottom:12,background:"#FFF8E8",border:"1.5px solid #F5D8A0",color:"var(--warning)"}}>
            <strong>⚠ {expiringCount} batch{expiringCount>1?"es":""} expiring within 7 days!</strong> Consider prioritising these.
          </div>
        )}
        {lowStock > 0 && (
          <div className="alert alert-error" style={{marginBottom:16}}>
            <strong>⚠ Low Stock Alert:</strong> {Object.entries(bloodStock).filter(([,v])=>v<4).map(([g])=>g).join(", ")} running low!
          </div>
        )}

        {/* Blood group summary grid */}
        <div className="blood-grid" style={{marginBottom:24}}>
          {BLOOD_GROUPS.map(bg => (
            <div key={bg} className={`blood-cell${bloodStock[bg]===0?" out":bloodStock[bg]<4?" low":""}`}>
              <div className="blood-group">{bg}</div>
              <div className="blood-qty">{bloodStock[bg]||0}</div>
              <div className="blood-unit">bags</div>
              <div className={`stock-tag${bloodStock[bg]===0?" stock-out":bloodStock[bg]<4?" stock-low":" stock-good"}`}>
                {stockStatus(bloodStock[bg]||0)}
              </div>
              {stockBatches.filter(b=>b.bloodGroup===bg&&isExpired(b)).length > 0 && (
                <div style={{fontSize:10,color:"var(--crimson)",fontWeight:700,marginTop:4}}>
                  ✕ {stockBatches.filter(b=>b.bloodGroup===bg&&isExpired(b)).length} expired
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Batch table */}
        <div className="card">
          {/* Table controls */}
          <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:16,flexWrap:"wrap"}}>
            <div style={{position:"relative",flex:1,minWidth:180}}>
              <span style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:"var(--muted)",display:"flex"}}><Icon name="search" size={14}/></span>
              <input
                value={batchSearch} onChange={e=>setBatchSearch(e.target.value)}
                placeholder="Search batch ID, blood group or location…"
                style={{width:"100%",paddingLeft:32,padding:"8px 12px 8px 32px",border:"1.5px solid var(--border)",borderRadius:8,fontSize:13,fontFamily:"'DM Sans',sans-serif",outline:"none"}}
              />
            </div>
            {[
              { key:"all",      label:`All (${stockBatches.length})` },
              { key:"expired",  label:`Expired (${expiredCount})`,  color:"var(--crimson)" },
              { key:"expiring", label:`Expiring Soon (${expiringCount})`, color:"var(--warning)" },
            ].map(f => (
              <button key={f.key} onClick={()=>setStockFilter(f.key)}
                style={{
                  padding:"7px 14px",borderRadius:6,border:`1.5px solid ${stockFilter===f.key?(f.color||"var(--crimson)"):"var(--border)"}`,
                  background:stockFilter===f.key?(f.color||"var(--crimson)"):"transparent",
                  color:stockFilter===f.key?"white":(f.color||"var(--muted)"),
                  cursor:"pointer",fontSize:12,fontFamily:"'DM Sans',sans-serif",fontWeight:600,
                  transition:"all .15s"
                }}>
                {f.label}
              </button>
            ))}
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Batch ID</th>
                  <th>Blood Group</th>
                  <th>Bags</th>
                  <th>Location</th>
                  <th>Collection Date</th>
                  <th>Expiry Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr><td colSpan={8} style={{textAlign:"center",color:"var(--muted)",padding:28}}>
                    {stockFilter==="expired" ? "No expired batches 🎉" : stockFilter==="expiring" ? "No batches expiring soon." : "No batches found."}
                  </td></tr>
                )}
                {filtered.map((b, idx) => {
                  const groupBatches = filtered.filter(x => x.bloodGroup === b.bloodGroup);
                  const groupCount = groupBatches.length;
                  const multiLocation = groupCount > 1;
                  const isFirstOfGroup = idx === 0 || filtered[idx - 1].bloodGroup !== b.bloodGroup;
                  const totalGroupBags = groupBatches.reduce((s, x) => s + x.units, 0);
                  return [
                    isFirstOfGroup && (
                      <tr key={`grp-${b.bloodGroup}`} style={{background:"rgba(192,21,42,0.05)",borderTop:"2px solid rgba(192,21,42,0.15)"}}>
                        <td colSpan={8} style={{padding:"7px 14px"}}>
                          <div style={{display:"flex",alignItems:"center",gap:10}}>
                            <BloodBadge bg={b.bloodGroup}/>
                            <span style={{fontSize:12,fontWeight:600,color:"var(--ink)"}}>
                              {groupCount} batch{groupCount>1?"es":""}&nbsp;·&nbsp;{totalGroupBags} bag{totalGroupBags>1?"s":""}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ),
                    <tr key={b.id} style={{
                      background: isExpired(b) ? "rgba(192,21,42,0.03)" : isExpiring(b) ? "rgba(184,92,0,0.03)" : "",
                      borderLeft: multiLocation ? "3px solid #e57373" : "3px solid transparent",
                    }}>
                      <td style={{fontFamily:"monospace",fontSize:12,fontWeight:600,color:"var(--muted)"}}>{b.id}</td>
                      <td><BloodBadge bg={b.bloodGroup}/></td>
                      <td style={{fontWeight:700}}>{b.units}</td>
                      <td style={{fontSize:12}}>
                        {b.collectionLocation
                          ? <span style={{color:"var(--ink)"}}>{b.collectionLocation}</span>
                          : <span style={{color:"var(--muted)"}}>—</span>}
                      </td>
                      <td style={{fontSize:13}}>{b.collectionDate||"—"}</td>
                      <td style={{fontSize:13,fontWeight:600,color:isExpired(b)?"var(--crimson)":isExpiring(b)?"var(--warning)":"var(--ink)"}}>
                        {b.expiryDate||"—"}
                      </td>
                      <td>{expiryTag(b)}</td>
                      <td>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeleteConfirm(b.id)}
                          style={{gap:5}}
                        >
                          <Icon name="trash" size={13}/>
                          {isExpired(b) ? "Discard" : "Delete"}
                        </button>
                      </td>
                    </tr>
                  ];
                })}
              </tbody>
            </table>
          </div>

          {filtered.length > 0 && (
            <div style={{fontSize:12,color:"var(--muted)",marginTop:10,paddingTop:10,borderTop:"1px solid var(--border)",display:"flex",gap:20,flexWrap:"wrap"}}>
              <span>Total batches shown: <strong>{filtered.length}</strong></span>
              <span>Total bags: <strong>{filtered.reduce((a,b)=>a+b.units,0)}</strong></span>
              {expiredCount>0 && <span style={{color:"var(--crimson)",fontWeight:600}}>⚠ {expiredCount} expired — should be discarded</span>}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderUsers = (list, role) => {
    const q = userSearch.toLowerCase();
    const filtered = q === "" ? list : list.filter(u =>
      (u.name||"").toLowerCase().includes(q) ||
      (u.username||"").toLowerCase().includes(q) ||
      (u.email||"").toLowerCase().includes(q) ||
      (u.phone||"").toLowerCase().includes(q) ||
      (u.bloodGroup||"").toLowerCase().includes(q) ||
      (u.address||"").toLowerCase().includes(q) ||
      (u.hospital||"").toLowerCase().includes(q)
    );

    const viewUser = userViewModal ? list.find(u => u.id === userViewModal) : null;

    const field = (label, value) => (
      <div style={{marginBottom:14}}>
        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:"1px",color:"#7A5C63",marginBottom:5}}>{label}</div>
        <div style={{padding:"11px 14px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,background:"#FAFAFA",color:"#1A0A0D",minHeight:42,display:"flex",alignItems:"center"}}>{value||"—"}</div>
      </div>
    );

    const age = (dob) => dob ? Math.floor((Date.now() - new Date(dob)) / 31557600000) + " years" : "—";

    return (
    <div>
      {/* ── Profile Detail Modal ── */}
      {viewUser && (
        <div className="modal-overlay" onClick={()=>setUserViewModal(null)}>
          <div className="modal" onClick={e=>e.stopPropagation()} style={{maxWidth:560,maxHeight:"90vh",overflowY:"auto"}}>
            <div className="modal-header" style={{position:"sticky",top:0,background:"#fff",zIndex:2}}>
              <div>
                <h2 className="modal-title">{viewUser.name||viewUser.username}</h2>
                <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>{viewUser.id} · {role.charAt(0).toUpperCase()+role.slice(1)}</div>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={()=>setUserViewModal(null)}><Icon name="x"/></button>
            </div>
            <div className="modal-body">
              {/* Blood group badge for donors */}
              {role === "donor" && viewUser.bloodGroup && (
                <div style={{display:"flex",alignItems:"center",gap:12,padding:"10px 14px",borderRadius:8,marginBottom:18,background:"#F9F5F5",border:"1.5px solid #E8D5D8"}}>
                  <BloodBadge bg={viewUser.bloodGroup}/>
                  <span style={{fontSize:13,color:"var(--muted)"}}>Blood Group</span>
                </div>
              )}

              {/* Personal Info */}
              <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"1.5px",color:"var(--crimson)",marginBottom:12,paddingBottom:6,borderBottom:"1.5px solid #F5E8E8"}}>Personal Information</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <div>{field("Full Name", viewUser.name)}</div>
                <div>{field("Username", viewUser.username)}</div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <div>{field("Email", viewUser.email)}</div>
                <div>{field("Phone", viewUser.phone)}</div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <div>{field("Gender", viewUser.gender)}</div>
                <div>{field("Date of Birth", viewUser.dob)}</div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <div>{field("Age", age(viewUser.dob))}</div>
                <div>{field("National ID", viewUser.nationalId)}</div>
              </div>
              {field("Address", viewUser.address)}

              {/* Donor-specific */}
              {role === "donor" && (
                <>
                  <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"1.5px",color:"var(--crimson)",marginBottom:12,paddingBottom:6,borderBottom:"1.5px solid #F5E8E8",marginTop:8}}>Donor Details</div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                    <div>{field("Blood Group", viewUser.bloodGroup ? <BloodBadge bg={viewUser.bloodGroup}/> : "—")}</div>
                    <div>{field("Weight", viewUser.weight ? `${viewUser.weight} kg` : "—")}</div>
                  </div>
                  {field("Last Donation", viewUser.lastDonation || "No donations yet")}
                </>
              )}

              {/* Doctor-specific */}
              {role === "doctor" && (
                <>
                  <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"1.5px",color:"var(--crimson)",marginBottom:12,paddingBottom:6,borderBottom:"1.5px solid #F5E8E8",marginTop:8}}>Professional Details</div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                    <div>{field("Qualification", viewUser.qualification)}</div>
                    <div>{field("Hospital", viewUser.hospital)}</div>
                  </div>
                </>
              )}

              {/* Account */}
              <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"1.5px",color:"var(--crimson)",marginBottom:12,paddingBottom:6,borderBottom:"1.5px solid #F5E8E8",marginTop:8}}>Account</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <div>{field("User ID", viewUser.id)}</div>
                <div>{field("Role", viewUser.role?.charAt(0).toUpperCase()+viewUser.role?.slice(1))}</div>
              </div>

              {/* Remove action */}
              <div style={{marginTop:8,paddingTop:14,borderTop:"1.5px solid #E8D5D8"}}>
                <button className="btn btn-danger" onClick={()=>{ deleteUser(viewUser.id); setUserViewModal(null); }}>
                  <Icon name="trash" size={14}/>Remove Account
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="page-header"><h1 className="page-title">{role.charAt(0).toUpperCase()+role.slice(1)}s</h1><p className="page-sub">Manage {role} accounts · click a row to view full profile</p></div>
      <div className="card">
        <div style={{padding:"12px 16px 0"}}>
          <div style={{position:"relative",maxWidth:380,marginBottom:14}}>
            <span style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:"var(--muted)",display:"flex"}}><Icon name="search" size={14}/></span>
            <input
              value={userSearch} onChange={e=>setUserSearch(e.target.value)}
              placeholder={`Search by name, ${role==="donor"?"blood group, address":""}${role==="doctor"?"hospital":""}${role==="recipient"?"address":""}, email…`}
              style={{width:"100%",paddingLeft:32,padding:"8px 12px 8px 32px",border:"1.5px solid var(--border)",borderRadius:8,fontSize:13,fontFamily:"'DM Sans',sans-serif",outline:"none"}}
            />
          </div>
        </div>
        <div className="table-wrap"><table>
          <thead><tr><th>ID</th><th>Name</th><th>Username</th><th>Email</th><th>Phone</th>{role==="donor"&&<><th>Blood</th><th>Address</th></>}{role==="doctor"&&<th>Hospital</th>}{role==="recipient"&&<th>Address</th>}<th>Action</th></tr></thead>
          <tbody>{filtered.map(u=>(
            <tr key={u.id} onClick={()=>setUserViewModal(u.id)} style={{cursor:"pointer"}}
              onMouseEnter={e=>e.currentTarget.style.background="rgba(192,21,42,0.03)"}
              onMouseLeave={e=>e.currentTarget.style.background=""}>
              <td>{u.id}</td><td>{u.name||"—"}</td><td>{u.username}</td><td>{u.email||"—"}</td><td>{u.phone||"—"}</td>
              {role==="donor"&&<><td><BloodBadge bg={u.bloodGroup}/></td><td style={{fontSize:12}}>{u.address||"—"}</td></>}
              {role==="doctor"&&<td style={{fontSize:12}}>{u.hospital||"—"}</td>}
              {role==="recipient"&&<td style={{fontSize:12}}>{u.address||"—"}</td>}
              <td onClick={e=>e.stopPropagation()}>
                <button className="btn btn-danger btn-sm" onClick={()=>deleteUser(u.id)}><Icon name="trash" size={13}/>Remove</button>
              </td>
            </tr>
          ))}{filtered.length===0&&<tr><td colSpan={9} style={{textAlign:"center",color:"var(--muted)",padding:24}}>{q ? `No ${role}s match "${userSearch}".` : `No ${role}s found.`}</td></tr>}</tbody>
        </table></div>
      </div>
    </div>
    );
  };

  const renderRequests = () => {
    const q = requestSearch.toLowerCase();
    const filteredReqs = q === "" ? requests : requests.filter(r =>
      (r.id||"").toLowerCase().includes(q) ||
      (r.recipientName||"").toLowerCase().includes(q) ||
      (r.patientName||"").toLowerCase().includes(q) ||
      (r.bloodGroup||"").toLowerCase().includes(q) ||
      (r.hospital||"").toLowerCase().includes(q) ||
      (r.doctorName||"").toLowerCase().includes(q) ||
      (r.status||"").toLowerCase().includes(q) ||
      (r.emergency||"").toLowerCase().includes(q)
    );

    const viewReq = adminViewModal ? requests.find(r => r.id === adminViewModal) : null;
    const field = (label, value) => (
      <div style={{marginBottom:14}}>
        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:"1px",color:"#7A5C63",marginBottom:5}}>{label}</div>
        <div style={{padding:"11px 14px",border:"1.5px solid #E8D5D8",borderRadius:8,fontSize:14,background:"#FAFAFA",color:"#1A0A0D",minHeight:42,display:"flex",alignItems:"center"}}>{value||"—"}</div>
      </div>
    );

    return (
    <div>
      {/* ── Detail Modal ── */}
      {viewReq && (
        <div className="modal-overlay" onClick={()=>setAdminViewModal(null)}>
          <div className="modal" onClick={e=>e.stopPropagation()} style={{maxWidth:560,maxHeight:"90vh",overflowY:"auto"}}>
            <div className="modal-header" style={{position:"sticky",top:0,background:"#fff",zIndex:2}}>
              <div>
                <h2 className="modal-title">Blood Request — {viewReq.id}</h2>
                <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>Read-only view · submitted {viewReq.date||"—"}</div>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={()=>setAdminViewModal(null)}><Icon name="x"/></button>
            </div>
            <div className="modal-body">
              {/* Status row */}
              <div style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderRadius:8,marginBottom:18,background:"#F9F5F5",border:"1.5px solid #E8D5D8",flexWrap:"wrap"}}>
                <StatusBadge s={viewReq.status}/>
                <EmergencyBadge e={viewReq.emergency}/>
                {viewReq.submittedByRole==="doctor" && <span style={{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:20,background:"#EEF2FF",color:"#4B5EBD",border:"1px solid #C7D0F5"}}>Doctor Submitted</span>}
              </div>

              {/* Patient Info */}
              <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"1.5px",color:"var(--crimson)",marginBottom:12,paddingBottom:6,borderBottom:"1.5px solid #F5E8E8"}}>Patient Information</div>
              {field("Submitted By (Recipient)", viewReq.recipientName)}
              {field("Patient Full Name", viewReq.patientName)}
              {field("Hospital", viewReq.hospital)}
              {field("Patient Medical Details", viewReq.patientMedical)}
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <div>{field("Doctor's Name", viewReq.doctorName)}</div>
                <div>{field("Contact Number", viewReq.contact)}</div>
              </div>

              {/* Blood Requirements */}
              <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"1.5px",color:"var(--crimson)",marginBottom:12,paddingBottom:6,borderBottom:"1.5px solid #F5E8E8",marginTop:8}}>Blood Requirements</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <div>{field("Blood Group", viewReq.bloodGroup ? <BloodBadge bg={viewReq.bloodGroup}/> : "—")}</div>
                <div>{field("Quantity (bags)", viewReq.quantity)}</div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <div>{field("Required Date", viewReq.requiredDate)}</div>
                <div>{field("Emergency Level", viewReq.emergency ? <EmergencyBadge e={viewReq.emergency}/> : "—")}</div>
              </div>

              {/* Remarks */}
              {(viewReq.remarks||viewReq.doctorRemark) && (
                <>
                  <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"1.5px",color:"var(--crimson)",marginBottom:12,paddingBottom:6,borderBottom:"1.5px solid #F5E8E8",marginTop:8}}>Remarks</div>
                  {viewReq.remarks && field("Submission Remarks", viewReq.remarks)}
                  {viewReq.doctorRemark && field("Doctor's Remark", viewReq.doctorRemark)}
                </>
              )}

              {/* Admin actions */}
              {viewReq.status !== "Completed" && (
                <div style={{marginTop:8,paddingTop:14,borderTop:"1.5px solid #E8D5D8",display:"flex",gap:10}}>
                  {viewReq.status !== "Approved" && (
                    <button className="btn btn-success" onClick={()=>{ approveRequest(viewReq.id); setAdminViewModal(null); }}>
                      <Icon name="check" size={14}/>Approve
                    </button>
                  )}
                  {viewReq.status !== "Rejected" && (
                    <button className="btn btn-danger" onClick={()=>{ rejectRequest(viewReq.id); setAdminViewModal(null); }}>
                      <Icon name="x" size={14}/>Reject
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="page-header"><h1 className="page-title">All Blood Requests</h1></div>
      <div className="card">
        <div style={{padding:"12px 16px 0"}}>
          <div style={{position:"relative",maxWidth:400,marginBottom:14}}>
            <span style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:"var(--muted)",display:"flex"}}><Icon name="search" size={14}/></span>
            <input
              value={requestSearch} onChange={e=>setRequestSearch(e.target.value)}
              placeholder="Search by patient, hospital, blood group, status…"
              style={{width:"100%",paddingLeft:32,padding:"8px 12px 8px 32px",border:"1.5px solid var(--border)",borderRadius:8,fontSize:13,fontFamily:"'DM Sans',sans-serif",outline:"none"}}
            />
          </div>
        </div>
        <div className="table-wrap"><table>
          <thead><tr><th>ID</th><th>Recipient</th><th>Patient</th><th>Hospital</th><th>Blood</th><th>Qty</th><th>Emergency</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{filteredReqs.map(r=>(
            <tr key={r.id} onClick={()=>setAdminViewModal(r.id)} style={{cursor:"pointer"}}
              onMouseEnter={e=>e.currentTarget.style.background="rgba(192,21,42,0.03)"}
              onMouseLeave={e=>e.currentTarget.style.background=""}>
              <td>{r.id}</td><td>{r.recipientName}</td><td>{r.patientName}</td>
              <td style={{fontSize:12}}>{r.hospital||"—"}</td>
              <td><BloodBadge bg={r.bloodGroup}/></td><td>{r.quantity}</td>
              <td><EmergencyBadge e={r.emergency}/></td><td><StatusBadge s={r.status}/></td>
              <td style={{display:"flex",gap:6,flexWrap:"wrap"}} onClick={e=>e.stopPropagation()}>
                {r.status !== "Completed" ? (
                  <>
                    {r.status !== "Approved" && (
                      <button className="btn btn-success btn-sm" onClick={()=>approveRequest(r.id)}>
                        <Icon name="check" size={12}/>Approve
                      </button>
                    )}
                    {r.status !== "Rejected" && (
                      <button className="btn btn-danger btn-sm" onClick={()=>rejectRequest(r.id)}>
                        <Icon name="x" size={12}/>Reject
                      </button>
                    )}
                  </>
                ) : (
                  <span style={{color:"var(--muted)",fontSize:12}}>Completed</span>
                )}
              </td>
            </tr>
          ))}{filteredReqs.length===0&&<tr><td colSpan={9} style={{textAlign:"center",color:"var(--muted)",padding:24}}>{q ? `No requests match "${requestSearch}".` : "No requests found."}</td></tr>}</tbody>
        </table></div>
      </div>
    </div>
    );
  };

  return (
    <div>
      {addStockModal && (
        <div className="modal-overlay" onClick={()=>setAddStockModal(false)}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Blood Units</h2><button className="btn btn-ghost btn-sm" onClick={()=>setAddStockModal(false)}><Icon name="x"/></button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Blood Group</label>
                <select className="form-select" value={stockForm.bloodGroup} onChange={e=>setStockForm(f=>({...f,bloodGroup:e.target.value}))}>
                  <option value="">Select</option>{BLOOD_GROUPS.map(g=><option key={g}>{g}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Quantity (bags)</label><input className="form-input" type="number" min="1" value={stockForm.quantity} onChange={e=>setStockForm(f=>({...f,quantity:e.target.value}))} /></div>
              <div className="form-group">
                <label className="form-label">Location <span style={{fontWeight:400,color:"var(--muted)",textTransform:"none",letterSpacing:0}}>(where blood was collected)</span></label>
                <input className="form-input" value={stockForm.collectionLocation} onChange={e=>setStockForm(f=>({...f,collectionLocation:e.target.value}))} placeholder="e.g. Dhaka Medical College Hospital, Blood Drive – Mirpur" />
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Collection Date</label><input className="form-input" type="date" value={stockForm.collectionDate} onChange={e=>setStockForm(f=>({...f,collectionDate:e.target.value}))} /></div>
                <div className="form-group"><label className="form-label">Expiry Date</label><input className="form-input" type="date" value={stockForm.expiryDate} onChange={e=>setStockForm(f=>({...f,expiryDate:e.target.value}))} /></div>
              </div>
              <button className="btn btn-primary" onClick={addStock}><Icon name="plus"/>Add to Stock</button>
            </div>
          </div>
        </div>
      )}

      {page === "dashboard" && (
        <div>
          <div className="page-header"><h1 className="page-title">Admin Dashboard</h1><p className="page-sub">System overview and control center</p></div>
          <div className="stat-grid">
            <StatCard icon="user" color="red" num={donors.length} label="Total Donors" />
            <StatCard icon="heart" color="blue" num={recipients.length} label="Recipients" />
            <StatCard icon="shield" color="green" num={doctors.length} label="Doctors" />
            <StatCard icon="drop" color="orange" num={totalStock} label="Blood Units" />
            <StatCard icon="clipboard" color="red" num={requests.filter(r=>r.status==="Pending").length} label="Pending Requests" />
            <StatCard icon="activity" color="green" num={requests.filter(r=>r.status==="Approved").length} label="Approved" />
            <StatCard icon="shield" color="orange" num={users.filter(u=>u.role==="admin"&&u.accountStatus==="pending_approval").length} label="Pending Admins" />
          </div>
          {users.filter(u=>u.role==="admin"&&u.accountStatus==="pending_approval").length > 0 && (
            <div className="alert alert-error" style={{marginBottom:12,cursor:"pointer"}} onClick={()=>setPage("pendingadmins")}>
              <strong>⚠ {users.filter(u=>u.role==="admin"&&u.accountStatus==="pending_approval").length} admin account{users.filter(u=>u.role==="admin"&&u.accountStatus==="pending_approval").length>1?"s":""} awaiting your approval.</strong> Click to review →
            </div>
          )}
          {lowStock > 0 && <div className="alert alert-error" style={{marginBottom:16}}><strong>⚠ Low Stock:</strong> {Object.entries(bloodStock).filter(([,v])=>v<4).map(([g])=>g).join(", ")} are running low!</div>}
          <div className="blood-grid">
            {BLOOD_GROUPS.map(bg => (
              <div key={bg} className={`blood-cell${bloodStock[bg]===0?" out":bloodStock[bg]<4?" low":""}`}>
                <div className="blood-group">{bg}</div>
                <div className="blood-qty">{bloodStock[bg]||0}</div>
                <div className="blood-unit">bags</div>
                <div className={`stock-tag${bloodStock[bg]===0?" stock-out":bloodStock[bg]<4?" stock-low":" stock-good"}`}>{stockStatus(bloodStock[bg]||0)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {page === "stock" && renderStock()}
      {page === "donors" && renderUsers(donors, "donor")}
      {page === "recipients" && renderUsers(recipients, "recipient")}
      {page === "doctors" && renderUsers(doctors, "doctor")}
      {page === "allrequests" && renderRequests()}
      {page === "pendingadmins" && (() => {
        const pendingAdmins = users.filter(u => u.role === "admin" && u.accountStatus === "pending_approval");
        const rejectedAdmins = users.filter(u => u.role === "admin" && u.accountStatus === "rejected");

        const approveAdmin = (id) => {
          setUsers(us => us.map(u => u.id === id ? { ...u, accountStatus: "approved" } : u));
          addNotification(`✅ Admin account ${id} approved. They can now log in.`);
        };
        const rejectAdmin = (id) => {
          setUsers(us => us.map(u => u.id === id ? { ...u, accountStatus: "rejected" } : u));
          addNotification(`❌ Admin account ${id} rejected.`);
        };

        return (
          <div>
            <div className="page-header">
              <h1 className="page-title">Pending Admin Accounts</h1>
              <p className="page-sub">Review and approve or reject new admin account registrations</p>
            </div>

            {pendingAdmins.length === 0 && rejectedAdmins.length === 0 && (
              <div className="card" style={{padding:32,textAlign:"center",color:"var(--muted)"}}>
                <div style={{fontSize:32,marginBottom:12}}>✅</div>
                <div style={{fontWeight:600,fontSize:15}}>No pending admin accounts</div>
                <div style={{fontSize:13,marginTop:6}}>All admin registrations have been reviewed.</div>
              </div>
            )}

            {pendingAdmins.length > 0 && (
              <div className="card" style={{marginBottom:20}}>
                <div className="card-label">AWAITING APPROVAL — {pendingAdmins.length} account{pendingAdmins.length>1?"s":""}</div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>ID</th><th>Name</th><th>Username</th><th>Email</th><th>Phone</th><th>Registered</th><th>Action</th></tr></thead>
                    <tbody>
                      {pendingAdmins.map(u => (
                        <tr key={u.id}>
                          <td style={{fontFamily:"monospace",fontSize:12}}>{u.id}</td>
                          <td>{u.name||"—"}</td>
                          <td>{u.username}</td>
                          <td>{u.email||"—"}</td>
                          <td>{u.phone||"—"}</td>
                          <td style={{fontSize:12,color:"var(--muted)"}}>—</td>
                          <td style={{display:"flex",gap:8}}>
                            <button className="btn btn-success btn-sm" onClick={()=>approveAdmin(u.id)}>
                              <Icon name="check" size={13}/>Approve
                            </button>
                            <button className="btn btn-danger btn-sm" onClick={()=>rejectAdmin(u.id)}>
                              <Icon name="x" size={13}/>Reject
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {rejectedAdmins.length > 0 && (
              <div className="card">
                <div className="card-label">REJECTED ACCOUNTS — {rejectedAdmins.length}</div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>ID</th><th>Name</th><th>Username</th><th>Email</th><th>Status</th><th>Action</th></tr></thead>
                    <tbody>
                      {rejectedAdmins.map(u => (
                        <tr key={u.id}>
                          <td style={{fontFamily:"monospace",fontSize:12}}>{u.id}</td>
                          <td>{u.name||"—"}</td>
                          <td>{u.username}</td>
                          <td>{u.email||"—"}</td>
                          <td><span style={{fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:20,background:"#FFE8EC",color:"var(--crimson)"}}>Rejected</span></td>
                          <td>
                            <button className="btn btn-outline btn-sm" onClick={()=>approveAdmin(u.id)}>
                              <Icon name="check" size={13}/>Re-approve
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}

// ─── SHARED COMPONENTS ────────────────────────────────────────────────────────
function StatCard({ icon, color, num, label }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}><Icon name={icon} size={20} /></div>
      <div className="stat-num">{num}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

function BloodBadge({ bg }) {
  if (!bg) return <span style={{color:"var(--muted)"}}>—</span>;
  return <span style={{fontFamily:"'Playfair Display',serif",fontWeight:700,color:"var(--crimson)",background:"#FFE8EC",padding:"2px 8px",borderRadius:6,fontSize:13}}>{bg}</span>;
}

function StatusBadge({ s }) {
  const cls = { Pending:"status-pending", Approved:"status-approved", "Pre-Approved":"status-approved", Rejected:"status-rejected", Completed:"status-completed" }[s] || "";
  const label = s === "Pre-Approved" ? "Pre-Approved ✓" : s;
  return <span className={`status ${cls}`} style={s==="Pre-Approved"?{background:"#E8F0FF",color:"#1A4A7A",border:"1.5px solid #B8CCEE"}:{}}>{label}</span>;
}

function EmergencyBadge({ e }) {
  const style = { Urgent:{background:"#FFE8EC",color:"var(--crimson)"}, Normal:{background:"#E8FFF0",color:"var(--success)"}, "In Future":{background:"#E8F0FF",color:"var(--info)"} }[e] || {};
  return <span style={{...style,padding:"2px 8px",borderRadius:20,fontSize:11,fontWeight:700}}>{e}</span>;
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function daysSince(dateStr) {
  if (!dateStr) return 999;
  return Math.floor((Date.now() - new Date(dateStr)) / 86400000);
}
function daysAdd(dateStr, days) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}
