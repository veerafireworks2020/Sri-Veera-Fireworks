import React, { useState, useEffect, useCallback, createContext, useContext, useRef } from 'react';
import { Outlet, NavLink, useNavigate, useParams, Navigate } from 'react-router-dom';
import { downloadAdminOrderPDF } from '../utils/generateOrderPDF';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { toast } from 'react-hot-toast';
import {
  Package, Tag, LogOut, Menu, X,
  Search, Plus, Edit2, Trash2, ToggleLeft, ToggleRight,
  Eye, EyeOff, Zap, Sun, Star, Flame,
  Sparkles, Box, Gift, Layers, Shield, TrendingUp, Users,
  CheckCircle, Clock, XCircle, ArrowUpRight, RefreshCw, Save, Lock, Mail, ChevronDown, Check, Megaphone, Bell, Image, Upload, Settings, ShoppingCart, Download, GripVertical, Copy
} from 'lucide-react';
import '../Admin.css';
import LOGO from '../assets/websitelogo.jpeg';

/* ── Supabase ─────────────────────────────────────── */
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=representation' };
export const parseSupabaseError = (rawText) => {
  if (!rawText) return 'An unexpected error occurred.';
  try {
    const json = typeof rawText === 'string' ? JSON.parse(rawText) : rawText;
    const msg = json.message || json.details || (typeof rawText === 'string' ? rawText : JSON.stringify(rawText));
    if (typeof msg === 'string') {
      if (msg.includes('null value in column "price"')) return 'Selling Price (₹) is required.';
      if (msg.includes('null value in column "name"')) return 'Product Name is required.';
      if (msg.includes('null value in column "category"')) return 'Category is required.';
      if (msg.includes('null value in column "product_code"')) return 'Product Code is required.';
      if (msg.includes('duplicate key value violates unique constraint')) return 'A product with this information already exists.';
      return msg;
    }
    return String(msg);
  } catch (e) {
    return String(rawText);
  }
};

export const api = async (path, options = {}) => {
  const res = await fetch(`${SUPABASE_URL}/rest/v1${path}`, { headers, ...options });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(parseSupabaseError(text));
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
};

/* ── Helpers ──────────────────────────────────────── */
export const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
export const fmtDate = (d) => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/* ── Savings Scheme Helpers ───────────────────────── */
export function generateCouponCode(schemeYear) {
  const yr    = String(schemeYear).slice(-2);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 5; i++) rand += chars[Math.floor(Math.random() * chars.length)];
  return `SVF${yr}-${rand}`;
}
export const SCHEME_MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

/* ── Cloudflare R2 Upload / Delete ────────────────── */
import { uploadToR2, deleteFromR2 } from '../lib/r2.js';

export const STATUS_CONFIG = {
  'Payment Pending':   { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)',  icon: Clock },
  'Payment Confirmed': { color: '#10b981', bg: 'rgba(16,185,129,0.12)',  icon: CheckCircle },
  'Shipped':           { color: '#3b82f6', bg: 'rgba(59,130,246,0.12)',  icon: RefreshCw },
  'Delivered':         { color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)',  icon: CheckCircle },
};

/* ── Custom Select Component ─────────────────────── */
export function CustomSelect({ value, options, onChange, placeholder = 'Select option', style = {}, minWidth }) {
  const [open, setOpen] = useState(false);
  const [dropPos, setDropPos] = useState({ top: 0, left: 0, width: 0, openUp: false });
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpen = () => {
    if (!open && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < 230;
      setDropPos({
        left: rect.left,
        width: Math.max(rect.width, 180),
        top: openUp ? rect.top - 6 : rect.bottom + 6,
        openUp,
      });
    }
    setOpen(o => !o);
  };

  const selectedOption = options.find(o => typeof o === 'object' ? String(o.value) === String(value) : String(o) === String(value));
  const selectedLabel = selectedOption ? (typeof selectedOption === 'object' ? selectedOption.label : selectedOption) : value || placeholder;

  const dropStyle = {
    position: 'fixed',
    zIndex: 9999,
    left: dropPos.left,
    width: dropPos.width,
    ...(dropPos.openUp
      ? { bottom: window.innerHeight - dropPos.top, top: 'auto' }
      : { top: dropPos.top }),
  };

  return (
    <div ref={ref} className="adm-custom-select-wrap" style={{ position: 'relative', width: '100%', minWidth, ...style }}>
      <button
        type="button"
        className={`adm-custom-select-trigger ${open ? 'active' : ''}`}
        onClick={handleOpen}
      >
        <span className="adm-select-val">{selectedLabel}</span>
        <ChevronDown className={`adm-select-chevron ${open ? 'open' : ''}`} />
      </button>

      {open && (
        <div className="adm-custom-select-dropdown" style={dropStyle}>
          <div className="adm-custom-select-list">
            {options.map((opt, idx) => {
              const val = typeof opt === 'object' ? opt.value : opt;
              const lbl = typeof opt === 'object' ? opt.label : opt;
              const isSelected = String(val) === String(value);
              return (
                <div
                  key={idx}
                  className={`adm-custom-select-item ${isSelected ? 'selected' : ''}`}
                  onClick={() => { onChange(val); setOpen(false); }}
                >
                  <span>{lbl}</span>
                  {isSelected && <Check style={{ width: 14, height: 14, color: '#ff6b35' }} />}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export const getCategoryIcon = (name = '') => {
  const n = name.toLowerCase();
  if (n.includes('sparkler') || n.includes('star')) return Sparkles;
  if (n.includes('pot') || n.includes('fountain')) return Sun;
  if (n.includes('bomb') || n.includes('sound')) return Zap;
  if (n.includes('chakkar') || n.includes('wheel') || n.includes('chakkara')) return RefreshCw;
  if (n.includes('gift') || n.includes('combo')) return Gift;
  if (n.includes('sky') || n.includes('rocket')) return ArrowUpRight;
  if (n.includes('kids') || n.includes('children')) return Shield;
  if (n.includes('fancy')) return Flame;
  return Layers;
};

/* ── Admin Data Context ───────────────────────────── */
export const AdminCtx = createContext(null);
export const useAdmin = () => useContext(AdminCtx);


export function CategoriesSkeleton() {
  return (
    <>
      <div style={{marginBottom:24}}>
        <div className="adm-skeleton" style={{width:120,height:24,marginBottom:8}} />
        <div className="adm-skeleton" style={{width:200,height:14}} />
      </div>
      <div className="adm-skeleton" style={{width:150,height:14,marginBottom:20}} />
      <div className="cats-grid">
        {[1,2,3,4,5,6,7,8].map(i => (
          <div key={i} className="cat-card" style={{pointerEvents:'none'}}>
            <div className="adm-skeleton" style={{width:48,height:48,borderRadius:12,marginBottom:14}} />
            <div className="adm-skeleton" style={{width:120,height:16,marginBottom:8}} />
            <div className="adm-skeleton" style={{width:140,height:12}} />
          </div>
        ))}
      </div>
    </>
  );
}

export function ProductsSkeleton() {
  const isMobile = window.innerWidth < 768;
  return (
    <div className="adm-page-container">
      <div className="adm-page-header">
        <div style={{marginBottom:16}}>
          <div className="adm-skeleton" style={{width:120,height:22,marginBottom:6,borderRadius:4}} />
          <div className="adm-skeleton" style={{width:160,height:13,borderRadius:4}} />
        </div>

        <div className="adm-search-bar">
          <div className="adm-skeleton" style={{flex:1,height:44,borderRadius:10}} />
          {!isMobile && <div className="adm-skeleton" style={{width:220,height:44,borderRadius:10}} />}
          <div className="adm-skeleton" style={{width: isMobile ? 100 : 135,height:44,borderRadius:9}} />
        </div>

        <div style={{marginBottom:12}}>
          <div className="adm-skeleton" style={{width:180,height:13,borderRadius:4}} />
        </div>
      </div>

      {/* Desktop table skeleton */}
      {!isMobile && (
        <div className="adm-card adm-scroll-card">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>#</th><th>Product</th><th>Category</th><th>MRP</th>
                  <th>Discount</th><th>Price</th><th>Unit</th><th>Status</th>
                  <th style={{textAlign:'right'}}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {[1,2,3,4,5,6,7,8].map(i => (
                  <tr key={i}>
                    <td><div className="adm-skeleton" style={{width:16,height:12,borderRadius:3}} /></td>
                    <td>
                      <div style={{display:'flex',alignItems:'center',gap:12}}>
                        <div className="adm-skeleton" style={{width:44,height:44,borderRadius:8,flexShrink:0}} />
                        <div>
                          <div className="adm-skeleton" style={{width:140+(i%3)*25,height:14,marginBottom:6,borderRadius:4}} />
                          <div className="adm-skeleton" style={{width:85,height:11,borderRadius:3}} />
                        </div>
                      </div>
                    </td>
                    <td><div className="adm-skeleton" style={{width:110,height:13,borderRadius:4}} /></td>
                    <td><div className="adm-skeleton" style={{width:50,height:13,borderRadius:4}} /></td>
                    <td><div className="adm-skeleton" style={{width:40,height:13,borderRadius:4}} /></td>
                    <td><div className="adm-skeleton" style={{width:55,height:13,borderRadius:4}} /></td>
                    <td><div className="adm-skeleton" style={{width:45,height:12,borderRadius:3}} /></td>
                    <td>
                      <div style={{display:'flex',alignItems:'center',gap:8}}>
                        <div className="adm-skeleton" style={{width:38,height:22,borderRadius:12,flexShrink:0}} />
                        <div className="adm-skeleton" style={{width:40,height:12,borderRadius:3}} />
                      </div>
                    </td>
                    <td>
                      <div style={{display:'flex',gap:6,justifyContent:'flex-end'}}>
                        <div className="adm-skeleton" style={{width:30,height:30,borderRadius:8}} />
                        <div className="adm-skeleton" style={{width:30,height:30,borderRadius:8}} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Mobile card skeletons */}
      {isMobile && (
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          {[1,2,3,4,5,6].map(i => (
            <div key={i} style={{background:'#fff',borderRadius:14,border:'1px solid #e8edf2',boxShadow:'0 2px 8px rgba(0,0,0,0.06)',overflow:'hidden'}}>
              {/* Top row */}
              <div style={{display:'flex',gap:12,padding:'12px 12px 10px',alignItems:'flex-start'}}>
                <div className="adm-skeleton" style={{width:58,height:58,borderRadius:10,flexShrink:0}} />
                <div style={{flex:1,minWidth:0}}>
                  <div className="adm-skeleton" style={{width:'80%',height:14,borderRadius:4,marginBottom:6}} />
                  <div className="adm-skeleton" style={{width:60,height:10,borderRadius:3,marginBottom:8}} />
                  <div className="adm-skeleton" style={{width:90,height:18,borderRadius:6}} />
                </div>
                <div className="adm-skeleton" style={{width:38,height:22,borderRadius:12,flexShrink:0}} />
              </div>
              {/* Price strip */}
              <div style={{display:'flex',gap:8,padding:'8px 12px',background:'#fafbfc',borderTop:'1px solid #f1f5f9',borderBottom:'1px solid #f1f5f9'}}>
                {[50,40,55,45].map((w,j) => (
                  <div key={j} style={{flex:1}}>
                    <div className="adm-skeleton" style={{width:'60%',height:9,borderRadius:3,marginBottom:5}} />
                    <div className="adm-skeleton" style={{width:`${w}%`,height:13,borderRadius:4}} />
                  </div>
                ))}
              </div>
              {/* Actions row */}
              <div style={{display:'flex',justifyContent:'flex-end',gap:8,padding:'8px 12px'}}>
                <div className="adm-skeleton" style={{width:64,height:30,borderRadius:8}} />
                <div className="adm-skeleton" style={{width:64,height:30,borderRadius:8}} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


/* ══════════════════════════════════════════════════
   LOGIN PAGE  →  /admin/login
══════════════════════════════════════════════════ */
export function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('sriveerafireworks_admin_logged_in') === 'true') navigate('/admin/dashboard', { replace: true });
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    await new Promise(r => setTimeout(r, 500));
    if (email.trim() === 'veerafireworks2020@gmail.com' && password.trim() === 'Sriveera$77') {
      localStorage.setItem('sriveerafireworks_admin_logged_in', 'true');
      navigate('/admin/dashboard', { replace: true });
    } else {
      setError('Invalid email or password. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div className="adm">
      <div className="login-root">
        <div className="login-glow" />
        <div className="login-card">
          <div className="login-logo">
            <img src={LOGO} alt="Sri Veera Fireworks" style={{height:72,width:'auto',objectFit:'contain',borderRadius:10,marginBottom:6}} />
          </div>
          <div className="login-title">Admin Sign In</div>
          <div className="login-desc">Enter your credentials to access the dashboard</div>
          {error && <div className="adm-err-box">{error}</div>}
          <form onSubmit={handleLogin}>
            <div className="adm-form-group">
              <label className="adm-form-lbl">Email Address</label>
              <div className="adm-inp-wrap">
                <Mail className="adm-inp-icon" />
                <input className="adm-form-input" type="email" placeholder="admin@example.com" value={email} onChange={e=>setEmail(e.target.value)} required />
              </div>
            </div>
            <div className="adm-form-group">
              <label className="adm-form-lbl">Password</label>
              <div className="adm-inp-wrap">
                <Lock className="adm-inp-icon" />
                <input className="adm-form-input" type={showPw?'text':'password'} placeholder="Enter password" value={password} onChange={e=>setPassword(e.target.value)} required />
                <button type="button" className="adm-inp-eye" onClick={()=>setShowPw(!showPw)}>
                  {showPw ? <EyeOff style={{width:16,height:16}} /> : <Eye style={{width:16,height:16}} />}
                </button>
              </div>
            </div>
            <button className="login-btn" type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   SHARED LAYOUT  →  /admin/*
   Provides sidebar + header + data context
══════════════════════════════════════════════════ */
const DEFAULT_CATEGORIES_DATA = [
  { id: 'cat-1', name: 'Single Sound Crackers', image_url: '', description: 'Loud single sound crackers & Lakshmi crackers' },
  { id: 'cat-2', name: 'Chakkars', image_url: '', description: 'Ground spinning chakkars and wheels' },
  { id: 'cat-3', name: 'Flower Pots & Fountains', image_url: '', description: 'Sparkling colorful fountains & flower pots' },
  { id: 'cat-4', name: 'Sparklers', image_url: '', description: 'Handheld electric and colorful sparklers' },
  { id: 'cat-5', name: 'Rockets & Sky Shots', image_url: '', description: 'High aerial sky shots and rockets' },
  { id: 'cat-6', name: 'Fancy Novelties', image_url: '', description: 'Special light, sound and color novelties' },
  { id: 'cat-7', name: 'Kids Special', image_url: '', description: 'Safe & fun soundless crackers for children' },
  { id: 'cat-8', name: 'Gift Boxes & Combos', image_url: '', description: 'Assorted Diwali crackers gift boxes' },
];

export function AdminLayout() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const isLoggedIn = localStorage.getItem('sriveerafireworks_admin_logged_in') === 'true';

  const [categoryData, setCategoryData] = useState(() => {
    try {
      const saved = localStorage.getItem('sriveerafireworks_admin_categories_v3');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.filter(c => {
          const name = typeof c === 'object' ? c?.name : String(c);
          return name && !name.startsWith('__');
        });
      }
    } catch (e) {}
    return DEFAULT_CATEGORIES_DATA;
  });
  const [loading, setLoading] = useState(false);

  // Auth guard — moved to useEffect to avoid hooks-after-return violation
  useEffect(() => {
    if (!isLoggedIn) navigate('/admin/login', { replace: true });
  }, [isLoggedIn, navigate]);

  const fetchAll = useCallback(async () => {
    if (products.length === 0) {
      setLoading(true);
    }
    try {
      const [prods] = await Promise.all([
        api('/products?order=product_code.asc'),
      ]);
      const ps = (prods || [])
        .filter(p => !p.category || !p.category.startsWith('__'))
        .sort((a, b) => (parseInt(a.product_code, 10) || 0) - (parseInt(b.product_code, 10) || 0));
      setProducts(ps);

      // Merge any category names found in DB products into categoryData
      const dbCatNames = [...new Set(ps.map(p => p.category).filter(n => n && !n.startsWith('__')))];
      setCategoryData(prev => {
        const existingNames = new Set(prev.map(c => c.name));
        const missing = dbCatNames.filter(n => !existingNames.has(n)).map((name, idx) => ({
          id: 'cat-db-' + idx + '-' + Date.now(),
          name,
          image_url: '',
          description: ''
        }));
        if (missing.length > 0) {
          const updated = [...prev, ...missing];
          try { localStorage.setItem('sriveerafireworks_admin_categories_v3', JSON.stringify(updated)); } catch (e) {}
          return updated;
        }
        return prev;
      });
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [products.length]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const saveCategory = async (catObj) => {
    let nextList = [...categoryData];
    const isEdit = !!catObj.id;

    if (isEdit) {
      nextList = nextList.map(c => c.id === catObj.id ? { ...c, ...catObj } : c);
      if (catObj.oldName && catObj.oldName !== catObj.name) {
        try {
          await api(`/products?category=eq.${encodeURIComponent(catObj.oldName)}`, {
            method: 'PATCH',
            body: JSON.stringify({ category: catObj.name })
          });
          await fetchAll();
        } catch (e) {
          console.error('Failed to update product categories:', e);
        }
      }
    } else {
      const newCat = {
        id: 'cat-' + Date.now(),
        name: catObj.name,
        image_url: catObj.image_url || '',
        description: catObj.description || '',
      };
      nextList.push(newCat);
    }

    setCategoryData(nextList);
    try {
      localStorage.setItem('sriveerafireworks_admin_categories_v3', JSON.stringify(nextList));
    } catch (e) {}
  };

  const deleteCategory = async (catObj) => {
    if (catObj.image_url) {
      deleteFromR2(catObj.image_url);
    }
    const nextList = categoryData.filter(c => c.id !== catObj.id && c.name !== catObj.name);
    setCategoryData(nextList);
    try {
      localStorage.setItem('sriveerafireworks_admin_categories_v3', JSON.stringify(nextList));
    } catch (e) {}
  };

  if (!isLoggedIn) return null;

  const categories = categoryData.map(c => c.name);

  const handleLogout = () => {
    localStorage.removeItem('sriveerafireworks_admin_logged_in');
    navigate('/admin/login', { replace: true });
  };

  const navItems = [
    { to: '/admin/dashboard',              label: 'Dashboard',          icon: TrendingUp,  section: 'Store' },
    { to: '/admin/orders',                 label: 'Orders',             icon: ShoppingCart },
    { to: '/admin/categories',             label: 'Categories',         icon: Tag,         badge: categoryData.length || null },
    { to: '/admin/products',               label: 'Products',           icon: Package,     badge: products.length || null },
    { to: '/admin/banners',                label: 'Hero Banners',       icon: Image },
    { to: '/admin/promo',                  label: 'Promo Images',       icon: Layers },
    { to: '/admin/announcement',           label: 'Important Message',  icon: Megaphone },
    { to: '/admin/settings',               label: 'Settings',           icon: Settings },
    { to: '/admin/savings/dashboard',      label: 'Scheme Dashboard',   icon: Star,        section: 'Savings Scheme (சீட்டு)' },
    { to: '/admin/savings/customers',      label: 'All Customers',      icon: Users },
    { to: '/admin/savings/customers/new',  label: 'Create Customer',    icon: Plus },
    { to: '/admin/savings/collections',    label: 'Monthly Collections',icon: CheckCircle },
    { to: '/admin/savings/coupons',        label: 'Coupon Management',  icon: Gift },
    { to: '/admin/savings/redemptions',    label: 'Redemption History', icon: ArrowUpRight },
  ];

  return (
    <AdminCtx.Provider value={{ products, setProducts, categories, categoryData, saveCategory, deleteCategory, loading, fetchAll }}>
      <div className="adm">
        <div className="adm-layout">
          {sidebarOpen && <div className="sb-ov" onClick={()=>setSidebarOpen(false)} />}

          {/* Sidebar */}
          <aside className={`adm-sidebar${sidebarOpen ? ' sb-open' : ''}`}>
            <div className="sb-logo">
              <img src={LOGO} alt="Sri Veera Fireworks" style={{height:40,width:'auto',objectFit:'contain',borderRadius:8,flexShrink:0}} />
              <div><div className="sb-brand">Sri Veera Fireworks</div><div className="sb-sub">Admin Panel</div></div>
            </div>
            <nav className="sb-nav">
              {navItems.map((item, idx) => (
                <React.Fragment key={item.to}>
                  {item.section && (idx === 0 || navItems[idx-1].section !== item.section) && (
                    <div className="sb-section">{item.section}</div>
                  )}
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({isActive})=>`sb-item${isActive?' active':''}`}
                    onClick={()=>setSidebarOpen(false)}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                    {item.badge ? <span className="sb-badge">{item.badge}</span> : null}
                  </NavLink>
                </React.Fragment>
              ))}
            </nav>
            <div className="sb-section">Account</div>
            <div style={{padding:'4px 20px 12px',fontSize:12,color:'#64748b'}}>
              <div style={{fontWeight:600,color:'#94a3b8',marginBottom:2}}>admin@sriveerafireworks.com</div>
              <div>Super Administrator</div>
            </div>
            <div className="sb-footer">
              <button className="logout-btn" onClick={handleLogout}><LogOut style={{width:16,height:16}} />Sign Out</button>
            </div>
          </aside>

          {/* Main */}
          <main className="adm-main">
            <header className="adm-header">
              <div className="hdr-left">
                <button className="menu-toggle" onClick={()=>setSidebarOpen(!sidebarOpen)}>
                  {sidebarOpen ? <X style={{width:18,height:18}} /> : <Menu style={{width:18,height:18}} />}
                </button>
                <img src={LOGO} alt="Sri Veera Fireworks" className="hdr-title" style={{height:36,width:'auto',objectFit:'contain'}} />
              </div>
              <div className="hdr-right">
                <button className="adm-btn adm-btn-secondary adm-btn-sm" onClick={fetchAll} disabled={loading}>
                  <RefreshCw style={{width:14,height:14}} className={loading?'spinning':''} />
                  {loading?'Loading...':'Refresh'}
                </button>
                <div className="hdr-adm-info" style={{textAlign:'right'}}>
                  <div className="adm-name">Admin</div>
                  <div className="adm-role">Super Administrator</div>
                </div>
                <div className="avatar">A</div>
              </div>
            </header>

            {/* Page content rendered here */}
            <div className="adm-content">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </AdminCtx.Provider>
  );
}

/* ══════════════════════════════════════════════════
   CATEGORY MODAL (Add & Edit Category with R2 Image Upload)
══════════════════════════════════════════════════ */
function CategoryModal({ category, onClose, onSave }) {
  const isEdit = !!category;
  const [name, setName] = useState(category?.name || '');
  const [imageUrl, setImageUrl] = useState(category?.image_url || '');
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const uploadFile = async (file) => {
    if (!file) return;
    if (imageUrl) deleteFromR2(imageUrl);
    setUploading(true);
    setErr('');
    try {
      const url = await uploadToR2(file);
      setImageUrl(url);
    } catch (err) {
      setErr('Image upload failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setErr('Category Name is required.');
      return;
    }
    onSave({
      id: category?.id,
      name: name.trim(),
      oldName: category?.name,
      image_url: imageUrl,
    });
    onClose();
  };

  return (
    <div className="adm-modal-ov">
      <div className="adm-modal" style={{maxWidth:480}}>
        <div className="adm-modal-hdr">
          <div className="adm-modal-title">{isEdit ? '✏ Edit Category' : '＋ Add New Category'}</div>
          <button className="adm-close-btn" onClick={onClose}><X style={{width:16,height:16}} /></button>
        </div>
        <form onSubmit={handleSubmit} className="adm-modal-body">
          {err && <div className="adm-err-box" style={{marginBottom:16}}>{err}</div>}
          <div className="adm-form-group">
            <label className="adm-form-lbl">Category Name *</label>
            <input
              className="adm-form-input"
              placeholder="e.g. Mega Sky Shots"
              value={name}
              onChange={e => setName(e.target.value)}
              autoFocus
            />
          </div>
          <div className="adm-form-group">
            <label className="adm-form-lbl">Category Banner Image</label>
            {imageUrl ? (
              <div className="adm-img-preview-box">
                <img src={imageUrl} alt="Category" className="adm-img-preview" style={{width:90,height:65,objectFit:'cover',borderRadius:8}} />
                <div className="adm-img-preview-info">
                  <div style={{fontSize:13,fontWeight:600,color:'#0f172a'}}>Category Image Uploaded</div>
                  <div style={{fontSize:11,color:'#10b981',marginTop:2}}>✓ Ready for saving</div>
                  <div className="adm-img-preview-actions" style={{marginTop:6}}>
                    <label className="adm-btn adm-btn-secondary adm-btn-sm" style={{cursor:'pointer',padding:'4px 8px',fontSize:11}}>
                      <RefreshCw style={{width:11,height:11}} /> Change
                      <input type="file" accept="image/*" onChange={handleImageUpload} style={{display:'none'}} disabled={uploading} />
                    </label>
                    <button
                      type="button"
                      className="adm-btn adm-btn-danger adm-btn-sm"
                      onClick={() => {
                        if (imageUrl) {
                          deleteFromR2(imageUrl);
                        }
                        setImageUrl('');
                        if (category?.id) {
                          onSave({
                            id: category.id,
                            name: name.trim() || category.name,
                            oldName: category.name,
                            image_url: '',
                          });
                        }
                      }}
                      style={{padding:'4px 8px',fontSize:11}}
                    >
                      <Trash2 style={{width:11,height:11}} /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <label
                className="adm-gallery-dropzone"
                style={{
                  cursor: 'pointer',
                  height: 90,
                  border: isDragging ? '2.5px dashed #ff6b35' : '1.5px dashed #cbd5e1',
                  background: isDragging ? '#fff5ee' : '#ffffff',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  borderRadius: '12px'
                }}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) uploadFile(file);
                }}
              >
                {uploading ? (
                  <RefreshCw className="spinning" style={{width:20,height:20,color:'#ff6b35'}} />
                ) : (
                  <>
                    <Plus style={{width:20,height:20,color:'#ff6b35'}} />
                    <span style={{fontSize:12,fontWeight:600,color:'#ff6b35'}}>Upload or Drag & Drop Category Image</span>
                  </>
                )}
                <input type="file" accept="image/*" onChange={handleImageUpload} style={{display:'none'}} disabled={uploading} />
              </label>
            )}
          </div>
          <div className="adm-modal-ftr" style={{padding:'12px 0 0 0',marginTop:16,borderTop:'1px solid #e2e8f0'}}>
            <button type="button" className="adm-btn adm-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="adm-btn adm-btn-primary">
              <Save style={{width:14,height:14}} /> {isEdit ? 'Update Category' : 'Add Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   CATEGORIES  →  /admin/categories
══════════════════════════════════════════════════ */
export function AdminCategories() {
  const { categoryData, products, saveCategory, deleteCategory, loading } = useAdmin();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [modalCat, setModalCat] = useState(null); // null = closed, false = new, object = edit
  const [confirmDelete, setConfirmDelete] = useState(null);

  const colors = ['#ff6b35','#3b82f6','#10b981','#8b5cf6','#f59e0b','#ec4899','#14b8a6','#f97316'];

  const cleanCategories = (categoryData || []).filter(c => {
    const name = typeof c === 'object' ? (c?.name || '') : String(c || '');
    return name && !name.startsWith('__');
  });

  const filtered = cleanCategories.filter(c => {
    const q = search.toLowerCase();
    const name = typeof c === 'object' ? (c?.name || '') : String(c || '');
    return !q || name.toLowerCase().includes(q);
  });

  if (loading) return <CategoriesSkeleton />;

  return (
    <div className="adm-page-container">
      {modalCat !== null && (
        <CategoryModal
          category={modalCat || null}
          onClose={() => setModalCat(null)}
          onSave={(catObj) => {
            saveCategory(catObj);
            setModalCat(null);
          }}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="Delete Category?"
          message={`Permanently delete category "${confirmDelete.name}"? Products in this category will remain, but the category card will be removed.`}
          onConfirm={() => {
            deleteCategory(confirmDelete);
            setConfirmDelete(null);
          }}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      <div className="adm-page-header">
        <div style={{marginBottom:16,display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12}}>
          <div>
            <div className="pg-title">Categories</div>
            <div className="pg-sub">{cleanCategories.length} product categories</div>
          </div>
          <button className="adm-btn adm-btn-primary" onClick={() => setModalCat(false)}>
            <Plus /> Add Category
          </button>
        </div>

        <div className="adm-search-bar" style={{marginBottom:12}}>
          <div className="adm-search-wrap" style={{flex:1}}>
            <Search className="si" />
            <input
              className="adm-form-input"
              placeholder="Search categories by name..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div style={{marginBottom:12,fontSize:13,color:'#64748b'}}>
          Showing {filtered.length} of {cleanCategories.length} categories
        </div>
      </div>

      <div className="cats-grid">
        {filtered.map((cat, i) => {
          const catName = typeof cat === 'object' ? (cat?.name || 'Uncategorized') : String(cat || '');
          const catImg = typeof cat === 'object' ? (cat?.image_url || '') : '';
          const Icon = getCategoryIcon(catName);

          const prods = products.filter(p => (p.category || '').toLowerCase() === catName.toLowerCase());
          const count = prods.length;
          const activeCount = prods.filter(p => p.is_active !== false).length;
          const color = colors[i % colors.length];

          return (
            <div
              key={typeof cat === 'object' ? (cat.id || catName) : catName}
              className="cat-card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '18px',
                minHeight: '140px',
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                transition: 'all 0.2s ease',
                position: 'relative',
              }}
            >
              {/* Header row: Icon/Image on left + Edit/Delete action buttons on right */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: `${color}15`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    flexShrink: 0,
                    border: `1px solid ${color}33`,
                  }}
                >
                  {catImg ? (
                    <img src={catImg} alt={catName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <Icon style={{ width: 22, height: 22, color }} />
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="adm-btn adm-btn-secondary adm-btn-sm"
                    title="Edit Category"
                    style={{ padding: '5px 9px', fontSize: 12, borderRadius: 8 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setModalCat(typeof cat === 'object' ? cat : { name: catName, image_url: '' });
                    }}
                  >
                    <Edit2 style={{ width: 13, height: 13 }} />
                  </button>
                  <button
                    type="button"
                    className="adm-btn adm-btn-danger adm-btn-sm"
                    title="Delete Category"
                    style={{ padding: '5px 9px', fontSize: 12, borderRadius: 8 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmDelete(typeof cat === 'object' ? cat : { name: catName, image_url: '' });
                    }}
                  >
                    <Trash2 style={{ width: 13, height: 13 }} />
                  </button>
                </div>
              </div>

              {/* Body: Category Title + Product Counts */}
              <div
                style={{ cursor: 'pointer', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}
                onClick={() => navigate(`/admin/products?cat=${encodeURIComponent(catName)}`)}
              >
                <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', lineHeight: 1.3, marginBottom: 4 }}>
                  {catName}
                </div>
                <div style={{ fontSize: 12, fontWeight: 500, color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>{activeCount} active · {count} total products</span>
                  <ArrowUpRight style={{ width: 15, height: 15, color: '#ff6b35', flexShrink: 0, marginLeft: 4 }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   PRODUCTS  →  /admin/products
══════════════════════════════════════════════════ */
function ConfirmDialog({ title, message, onConfirm, onCancel }) {
  return (
    <div className="adm-modal-ov">
      <div className="adm-modal adm-modal-sm">
        <div className="adm-modal-hdr">
          <div className="adm-modal-title" style={{color:'#ef4444'}}>⚠ Confirm Delete</div>
          <button className="adm-close-btn" onClick={onCancel}><X style={{width:16,height:16}} /></button>
        </div>
        <div className="adm-modal-body">
          <div style={{fontSize:16,fontWeight:700,color:'#0f172a',marginBottom:8}}>{title}</div>
          <div style={{fontSize:13,color:'#64748b',lineHeight:1.6}}>{message}</div>
        </div>
        <div className="adm-modal-ftr">
          <button className="adm-btn adm-btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="adm-btn adm-btn-danger" onClick={onConfirm}>Yes, Delete</button>
        </div>
      </div>
    </div>
  );
}

function ProductModal({ product, categories, onClose, onSaved }) {
  const isEdit = !!product;
  const { products } = useAdmin();
  const nameRef = useRef(null);
  const priceRef = useRef(null);
  const [fieldErrors, setFieldErrors] = useState({ category: false, name: false, price: false });

  const [form, setForm] = useState({
    name: product?.name || '',
    category: product?.category || categories[0] || '',
    mrp: product?.mrp || '',
    price: product?.price || '',
    image_url: product?.image_url || '',
    is_active: product?.is_active !== false,
  });

  const initUnitParsed = (() => {
    const raw = (product?.order_unit || product?.quantity || product?.unit || '').trim();
    if (!raw) return { unitType: '1 Box', subQty: '10', customStr: '' };
    if (raw === '1 Piece' || raw === '1 Pc' || raw.toLowerCase().includes('single item')) {
      return { unitType: '1 Piece', subQty: '', customStr: '' };
    }
    const boxMatch = raw.match(/1\s*Box/i);
    if (boxMatch) {
      const q = raw.match(/\((\d+)/);
      return { unitType: '1 Box', subQty: q ? q[1] : '10', customStr: '' };
    }
    const pktMatch = raw.match(/1\s*(Pkt|Packet)/i);
    if (pktMatch) {
      const q = raw.match(/\((\d+)/);
      return { unitType: '1 Packet', subQty: q ? q[1] : '5', customStr: '' };
    }
    const bdlMatch = raw.match(/1\s*Bundle/i);
    if (bdlMatch) {
      const q = raw.match(/\((\d+)/);
      return { unitType: '1 Bundle', subQty: q ? q[1] : '10', customStr: '' };
    }
    return { unitType: 'Custom', subQty: '', customStr: raw };
  })();

  const [unitType, setUnitType] = useState(initUnitParsed.unitType);
  const [subQty, setSubQty] = useState(initUnitParsed.subQty);
  const [customUnit, setCustomUnit] = useState(initUnitParsed.customStr);

  const computedUnit = (() => {
    if (unitType === '1 Box') return `1 Box (${subQty || '1'} Pcs)`;
    if (unitType === '1 Packet') return `1 Packet (${subQty || '1'} Pcs)`;
    if (unitType === '1 Bundle') return `1 Bundle (${subQty || '1'} Pkts)`;
    if (unitType === '1 Piece') return '1 Piece';
    return customUnit || '';
  })();

  const parseImages = (raw) => {
    if (!raw) return ['', '', '', ''];
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return [
          parsed[0] || '',
          parsed[1] || '',
          parsed[2] || '',
          parsed[3] || '',
        ];
      }
    } catch (e) {}
    return [raw, '', '', ''];
  };

  const [images, setImages] = useState(() => parseImages(product?.image_url));
  const [uploadingIdx, setUploadingIdx] = useState(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const calcDiscount = (mrpVal, priceVal) => {
    const m = parseFloat(mrpVal);
    const p = parseFloat(priceVal);
    if (!isNaN(m) && !isNaN(p) && m > 0 && m >= p) {
      return Math.round(((m - p) / m) * 100);
    }
    return 0;
  };

  const [dragOverIdx, setDragOverIdx] = useState(null);

  const uploadSlotFile = async (file, slotIdx) => {
    if (!file) return;
    const oldUrl = images[slotIdx];
    if (oldUrl) deleteFromR2(oldUrl);
    setUploadingIdx(slotIdx);
    setErr('');
    try {
      const url = await uploadToR2(file);
      setImages(prev => {
        const next = [...prev];
        next[slotIdx] = url;
        return next;
      });
    } catch (err) {
      setErr('Image upload failed: ' + err.message);
    } finally {
      setUploadingIdx(null);
    }
  };

  const handleSlotImageUpload = (e, slotIdx) => {
    const file = e.target.files?.[0];
    if (file) uploadSlotFile(file, slotIdx);
  };

  const removeSlotImage = async (slotIdx) => {
    const oldUrl = images[slotIdx];
    if (oldUrl) {
      deleteFromR2(oldUrl);
    }
    const nextImages = [...images];
    nextImages[slotIdx] = '';
    setImages(nextImages);

    if (isEdit && product?.id) {
      const activeImgs = nextImages.filter(url => url && url.trim() !== '');
      let finalImageUrl = null;
      if (activeImgs.length === 1) {
        finalImageUrl = activeImgs[0];
      } else if (activeImgs.length > 1) {
        finalImageUrl = JSON.stringify(activeImgs);
      }
      try {
        await api(`/products?id=eq.${product.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ image_url: finalImageUrl })
        });
      } catch (e) {
        console.error('Failed to immediately clear image from Supabase:', e);
      }
    }
  };

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    if (fieldErrors[k]) {
      setFieldErrors(prev => ({ ...prev, [k]: false }));
    }
  };

  const save = async () => {
    const errs = {
      category: !form.category,
      name: !form.name || !form.name.trim(),
      price: !form.price || isNaN(parseFloat(form.price)),
    };

    if (errs.category || errs.name || errs.price) {
      setFieldErrors(errs);
      if (errs.category) {
        const msg = 'Please select a Category';
        setErr(msg);
        toast.error(msg);
      } else if (errs.name) {
        const msg = 'Please fill out Product Name';
        setErr(msg);
        toast.error(msg);
        if (nameRef.current) {
          nameRef.current.focus();
          nameRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      } else if (errs.price) {
        const msg = 'Please fill out Selling Price (₹)';
        setErr(msg);
        toast.error(msg);
        if (priceRef.current) {
          priceRef.current.focus();
          priceRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      return;
    }
    setFieldErrors({ category: false, name: false, price: false });
    setSaving(true); setErr('');
    try {
      const disc = calcDiscount(form.mrp, form.price);
      const activeImgs = images.filter(url => url && url.trim() !== '');
      let finalImageUrl = null;
      if (activeImgs.length === 1) {
        finalImageUrl = activeImgs[0];
      } else if (activeImgs.length > 1) {
        finalImageUrl = JSON.stringify(activeImgs);
      }

      let assignedCode = product?.product_code;
      if (!isEdit || !assignedCode) {
        const maxCodeNum = (products || []).reduce((max, p) => {
          const n = parseInt(p.product_code, 10);
          return !isNaN(n) && n > max ? n : max;
        }, 0);
        assignedCode = String(maxCodeNum + 1);
      }

      const body = {
        product_code: assignedCode,
        name: form.name,
        category: form.category,
        mrp: form.mrp ? parseFloat(form.mrp) : null,
        price: form.price ? parseFloat(form.price) : null,
        discount_percentage: disc,
        order_unit: computedUnit || null,
        image_url: finalImageUrl,
        is_active: form.is_active,
      };
      if (isEdit) await api(`/products?id=eq.${product.id}`,{method:'PATCH',body:JSON.stringify(body)});
      else await api('/products',{method:'POST',body:JSON.stringify(body)});
      onSaved();
    } catch(e) {
      const errMsg = parseSupabaseError(e.message);
      setErr(errMsg);
      toast.error(errMsg);
    }
    setSaving(false);
  };

  return (
    <div className="adm-modal-ov">
      <div className="adm-modal" style={{maxWidth:680}}>
        <div className="adm-modal-hdr">
          <div className="adm-modal-title">{isEdit ? '✏ Edit Product' : '＋ Add New Product'}</div>
          <button className="adm-close-btn" onClick={onClose}><X style={{width:16,height:16}} /></button>
        </div>
        <div className="adm-modal-body">
          {err && <div className="adm-err-box" style={{marginBottom:16}}>{err}</div>}
          <div className="adm-form-group">
            <label className="adm-form-lbl">Category <span style={{color:'#ef4444'}}>*</span></label>
            <CustomSelect
              value={form.category}
              options={categories}
              onChange={val => set('category', val)}
              placeholder="Select category"
            />
            {fieldErrors.category && (
              <div style={{fontSize:11, color:'#ef4444', marginTop:4, fontWeight:600}}>
                ⚠️ Please select a Category
              </div>
            )}
          </div>
          <div className="adm-form-group">
            <label className="adm-form-lbl">Product Name <span style={{color:'#ef4444'}}>*</span></label>
            <input
              ref={nameRef}
              className="adm-form-input"
              style={fieldErrors.name ? { border: '1.5px solid #ef4444', backgroundColor: '#fef2f2' } : {}}
              placeholder="e.g. Premium Sparklers 4 inch"
              value={form.name}
              onChange={e=>set('name',e.target.value)}
            />
            {fieldErrors.name && (
              <div style={{fontSize:11, color:'#ef4444', marginTop:4, fontWeight:600}}>
                ⚠️ Please fill out Product Name
              </div>
            )}
          </div>
          <div className="adm-form-row-3">
            <div className="adm-form-group">
              <label className="adm-form-lbl">MRP Price (₹)</label>
              <input className="adm-form-input" type="number" placeholder="e.g. 1000" value={form.mrp} onChange={e=>set('mrp',e.target.value)} />
            </div>
            <div className="adm-form-group">
              <label className="adm-form-lbl">Selling Price (₹) <span style={{color:'#ef4444'}}>*</span></label>
              <input
                ref={priceRef}
                className="adm-form-input"
                type="number"
                style={fieldErrors.price ? { border: '1.5px solid #ef4444', backgroundColor: '#fef2f2' } : {}}
                placeholder="e.g. 800"
                value={form.price}
                onChange={e=>set('price',e.target.value)}
              />
              {fieldErrors.price && (
                <div style={{fontSize:11, color:'#ef4444', marginTop:4, fontWeight:600}}>
                  ⚠️ Please fill out Selling Price
                </div>
              )}
            </div>
            <div className="adm-form-group">
              <label className="adm-form-lbl">Discount (%)</label>
              <input className="adm-form-input" type="text" value={form.mrp && form.price ? `${calcDiscount(form.mrp, form.price)}% OFF` : '0%'} style={{background:'#f8fafc',fontWeight:700,color:'#f59e0b'}} disabled />
            </div>
          </div>
          {form.mrp && form.price && parseFloat(form.mrp) >= parseFloat(form.price) && (
            <div className="adm-price-calc">
              Auto-calculated Discount: MRP ₹{form.mrp} − Selling Price ₹{form.price} = Save ₹{parseFloat(form.mrp) - parseFloat(form.price)} (<strong style={{color:'#f59e0b'}}>{calcDiscount(form.mrp, form.price)}% OFF</strong>)
            </div>
          )}

          <div className="adm-form-row" style={{alignItems:'flex-start'}}>
            <div className="adm-form-group">
              <label className="adm-form-lbl">Packaging Unit Type</label>
              <CustomSelect
                value={unitType}
                options={[
                  { label: '📦 1 Box', value: '1 Box' },
                  { label: '🏷 1 Packet', value: '1 Packet' },
                  { label: '🎁 1 Bundle', value: '1 Bundle' },
                  { label: '✨ 1 Piece', value: '1 Piece' },
                  { label: '✍ Custom Unit...', value: 'Custom' },
                ]}
                onChange={(val) => setUnitType(val)}
                placeholder="Select unit type"
              />
            </div>

            {unitType === '1 Box' && (
              <div className="adm-form-group">
                <label className="adm-form-lbl">Pieces Inside Box (Pcs)</label>
                <input
                  className="adm-form-input"
                  type="number"
                  placeholder="e.g. 10"
                  min="1"
                  value={subQty}
                  onChange={e => setSubQty(e.target.value)}
                />
              </div>
            )}

            {unitType === '1 Packet' && (
              <div className="adm-form-group">
                <label className="adm-form-lbl">Pieces Inside Packet (Pcs)</label>
                <input
                  className="adm-form-input"
                  type="number"
                  placeholder="e.g. 5"
                  min="1"
                  value={subQty}
                  onChange={e => setSubQty(e.target.value)}
                />
              </div>
            )}

            {unitType === '1 Bundle' && (
              <div className="adm-form-group">
                <label className="adm-form-lbl">Packets Inside Bundle (Pkts)</label>
                <input
                  className="adm-form-input"
                  type="number"
                  placeholder="e.g. 10"
                  min="1"
                  value={subQty}
                  onChange={e => setSubQty(e.target.value)}
                />
              </div>
            )}

            {unitType === 'Custom' && (
              <div className="adm-form-group">
                <label className="adm-form-lbl">Custom Unit Text</label>
                <input
                  className="adm-form-input"
                  placeholder="e.g. 1 Roll / 25 Pcs"
                  value={customUnit}
                  onChange={e => setCustomUnit(e.target.value)}
                />
              </div>
            )}

            <div className="adm-form-group">
              <label className="adm-form-lbl">Status</label>
              <CustomSelect
                value={form.is_active ? 'true' : 'false'}
                options={[
                  { label: 'Active', value: 'true' },
                  { label: 'Inactive', value: 'false' }
                ]}
                onChange={val => set('is_active', val === 'true')}
              />
            </div>
          </div>

          <div style={{marginTop: -6, marginBottom: 16, padding: '8px 12px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 8}}>
            <span style={{fontSize: 12, fontWeight: 600, color: '#64748b'}}>Live Unit Preview:</span>
            <strong style={{color: '#ff6b35', fontSize: 13, background: '#fff3ee', padding: '2px 8px', borderRadius: 6, border: '1px solid #ff6b3533'}}>{computedUnit || '—'}</strong>
          </div>

          <div className="adm-form-group" style={{marginTop:12}}>
            <label className="adm-form-lbl">Product Image Gallery</label>
            <div className="adm-gallery-layout">
              {/* Row 1: Main Display Image */}
              <div className="adm-gallery-main-row">
                <div className="adm-gallery-card main-card">
                  <div className="adm-gallery-card-hdr">
                    <span className="adm-gallery-tag main">★ Main Display Image (Primary)</span>
                    {images[0] && <span style={{fontSize:11,color:'#10b981',fontWeight:600}}>✓ Uploaded</span>}
                  </div>
                  {images[0] ? (
                    <div className="adm-gallery-main-body">
                      <div className="adm-gallery-main-thumb-wrap">
                        <img src={images[0]} alt="Main Display" className="adm-gallery-main-thumb" />
                      </div>
                      <div className="adm-gallery-main-info">
                        <div style={{fontSize:13,fontWeight:600,color:'#0f172a'}}>Main Product Photo</div>
                        <div style={{fontSize:11,color:'#64748b',marginTop:2}}>Appears on search results, cards & catalog view</div>
                        <div className="adm-gallery-actions" style={{marginTop:10,justifyContent:'flex-start'}}>
                          <label className="adm-btn adm-btn-secondary adm-btn-sm" style={{cursor:'pointer',padding:'6px 12px',fontSize:12}}>
                            <RefreshCw style={{width:12,height:12}} /> Change Main Image
                            <input type="file" accept="image/*" onChange={(e) => handleSlotImageUpload(e, 0)} style={{display:'none'}} disabled={uploadingIdx === 0} />
                          </label>
                          <button type="button" className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => removeSlotImage(0)} style={{padding:'6px 12px',fontSize:12}}>
                            <Trash2 style={{width:12,height:12}} /> Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <label
                      className="adm-gallery-dropzone main-dropzone"
                      style={{
                        cursor: 'pointer',
                        border: dragOverIdx === 0 ? '2.5px dashed #ff6b35' : '1.5px dashed #cbd5e1',
                        background: dragOverIdx === 0 ? '#fff5ee' : '#ffffff',
                        transition: 'all 0.2s ease',
                      }}
                      onDragOver={(e) => { e.preventDefault(); setDragOverIdx(0); }}
                      onDragLeave={() => setDragOverIdx(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverIdx(null);
                        const file = e.dataTransfer.files?.[0];
                        if (file) uploadSlotFile(file, 0);
                      }}
                    >
                      {uploadingIdx === 0 ? (
                        <div className="adm-dropzone-content">
                          <RefreshCw className="spinning" style={{width:22,height:22,color:'#ff6b35'}} />
                          <span style={{fontSize:13,fontWeight:600,color:'#ff6b35'}}>Uploading Image...</span>
                        </div>
                      ) : (
                        <div className="adm-dropzone-content">
                          <div className="adm-dropzone-icon">
                            <Plus style={{width:20,height:20,color:'#ff6b35'}} />
                          </div>
                          <div>
                            <div style={{fontSize:13,fontWeight:600,color:'#0f172a'}}>Click or Drag & Drop Main Display Image</div>
                            <div style={{fontSize:11,color:'#94a3b8',marginTop:2}}>Primary thumbnail for product card</div>
                          </div>
                        </div>
                      )}
                      <input type="file" accept="image/*" onChange={(e) => handleSlotImageUpload(e, 0)} style={{display:'none'}} disabled={uploadingIdx === 0} />
                    </label>
                  )}
                </div>
              </div>

              {/* Row 2: 3 Slide Gallery Images */}
              <div>
                <div style={{fontSize:12,fontWeight:600,color:'#64748b',marginBottom:8}}>Additional Gallery Slide Images (3 Slots)</div>
                <div className="adm-gallery-slides-grid">
                  {[1, 2, 3].map((slotIdx) => (
                    <div key={slotIdx} className="adm-gallery-card slide-card">
                      <span className="adm-gallery-tag slide">Slide Image {slotIdx}</span>
                      {images[slotIdx] ? (
                        <>
                          <div className="adm-gallery-thumb-wrap">
                            <img src={images[slotIdx]} alt={`Slide ${slotIdx}`} className="adm-gallery-thumb" />
                          </div>
                          <div className="adm-gallery-actions">
                            <label className="adm-btn adm-btn-secondary adm-btn-sm" style={{cursor:'pointer',padding:'4px 8px',fontSize:11}}>
                              <RefreshCw style={{width:11,height:11}} />
                              <input type="file" accept="image/*" onChange={(e) => handleSlotImageUpload(e, slotIdx)} style={{display:'none'}} disabled={uploadingIdx === slotIdx} />
                            </label>
                            <button type="button" className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => removeSlotImage(slotIdx)} style={{padding:'4px 8px',fontSize:11}}>
                              <Trash2 style={{width:11,height:11}} />
                            </button>
                          </div>
                        </>
                      ) : (
                        <label
                          className="adm-gallery-dropzone"
                          style={{
                            cursor: 'pointer',
                            border: dragOverIdx === slotIdx ? '2.5px dashed #ff6b35' : '1.5px dashed #cbd5e1',
                            background: dragOverIdx === slotIdx ? '#fff5ee' : '#ffffff',
                            transition: 'all 0.2s ease',
                          }}
                          onDragOver={(e) => { e.preventDefault(); setDragOverIdx(slotIdx); }}
                          onDragLeave={() => setDragOverIdx(null)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setDragOverIdx(null);
                            const file = e.dataTransfer.files?.[0];
                            if (file) uploadSlotFile(file, slotIdx);
                          }}
                        >
                          {uploadingIdx === slotIdx ? (
                            <RefreshCw className="spinning" style={{width:18,height:18,color:'#64748b'}} />
                          ) : (
                            <>
                              <Plus style={{width:18,height:18,color:'#94a3b8'}} />
                              <span style={{fontSize:11,color:'#64748b'}}>+ Slide {slotIdx}</span>
                            </>
                          )}
                          <input type="file" accept="image/*" onChange={(e) => handleSlotImageUpload(e, slotIdx)} style={{display:'none'}} disabled={uploadingIdx === slotIdx} />
                        </label>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="adm-modal-ftr">
          <button className="adm-btn adm-btn-secondary" onClick={onClose}>Cancel</button>
          <button className="adm-btn adm-btn-primary" onClick={save} disabled={saving}>
            <Save style={{width:14,height:14}} />
            {saving ? 'Saving...' : isEdit ? 'Update Product' : 'Add Product'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminProducts() {
  const { products, setProducts, categories, loading, fetchAll } = useAdmin();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [modalProd, setModalProd] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [toggling, setToggling] = useState(null);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const fn = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);

  // Support ?cat= from categories page
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('cat');
    if (p) setCatFilter(decodeURIComponent(p));
  }, []);

  const filtered = products.filter(p => {
    const q = search.toLowerCase();
    return (!q || ((p.product_code||'').toLowerCase().includes(q) || (p.name||'').toLowerCase().includes(q)))
        && (!catFilter || p.category === catFilter);
  });

  const toggleActive = async (prod) => {
    const newVal = !prod.is_active;
    setToggling(prod.id);
    setProducts(prev => prev.map(p => p.id === prod.id ? { ...p, is_active: newVal } : p));
    try {
      await api(`/products?id=eq.${prod.id}`, { method: 'PATCH', body: JSON.stringify({ is_active: newVal }) });
    } catch(e) {
      setProducts(prev => prev.map(p => p.id === prod.id ? { ...p, is_active: prod.is_active } : p));
      toast.error(parseSupabaseError(e.message));
    }
    setToggling(null);
  };

  const deleteProduct = async (prod) => {
    try {
      const imgUrlStr = typeof prod === 'object' ? prod.image_url : null;
      const targetId = typeof prod === 'object' ? prod.id : prod;

      if (imgUrlStr) {
        try {
          const arr = JSON.parse(imgUrlStr);
          if (Array.isArray(arr)) {
            arr.forEach(url => deleteFromR2(url));
          } else {
            deleteFromR2(imgUrlStr);
          }
        } catch(e) {
          deleteFromR2(imgUrlStr);
        }
      }

      await api(`/products?id=eq.${targetId}`, { method: 'DELETE' });
      fetchAll();
    } catch(e) {
      toast.error(parseSupabaseError(e.message));
    }
    setConfirm(null);
  };

  const handleDragEnd = async (result) => {
    const { destination, source } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    let updatedProducts = [...products];

    if (catFilter || search) {
      const sourceProd = filtered[source.index];
      const destProd = filtered[destination.index];

      const realSourceIdx = updatedProducts.findIndex(p => p.id === sourceProd.id);
      const realDestIdx = updatedProducts.findIndex(p => p.id === destProd.id);

      if (realSourceIdx !== -1 && realDestIdx !== -1) {
        const [moved] = updatedProducts.splice(realSourceIdx, 1);
        updatedProducts.splice(realDestIdx, 0, moved);
      }
    } else {
      const [moved] = updatedProducts.splice(source.index, 1);
      updatedProducts.splice(destination.index, 0, moved);
    }

    const changedProducts = [];
    const resequencedProducts = updatedProducts.map((p, idx) => {
      const newCode = String(idx + 1);
      if (p.product_code !== newCode) {
        changedProducts.push({ id: p.id, product_code: newCode });
        return { ...p, product_code: newCode };
      }
      return p;
    });

    // 2. Set UI state immediately — item stays at dropped location with zero flicker
    setProducts(resequencedProducts);

    // 3. Persist to API in background quietly. On success, DO NOT touch products state!
    if (changedProducts.length > 0) {
      try {
        await Promise.all(
          changedProducts.map(cp =>
            api(`/products?id=eq.${cp.id}`, {
              method: 'PATCH',
              body: JSON.stringify({ product_code: cp.product_code })
            })
          )
        );
      } catch (err) {
        console.error('Failed to save reordered products:', err);
        toast.error('Failed to save product order');
        fetchAll();
      }
    }
  };

  if (loading && products.length === 0) return <ProductsSkeleton />;

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="adm-page-container">
        {modalProd !== null && <ProductModal product={modalProd||null} categories={categories} onClose={()=>setModalProd(null)} onSaved={()=>{setModalProd(null);fetchAll();}} />}
        {confirm && <ConfirmDialog title="Delete Product?" message={`Permanently delete "${confirm.name}"? This cannot be undone.`} onConfirm={()=>deleteProduct(confirm)} onCancel={()=>setConfirm(null)} />}

        <div className="adm-page-header">
          <div style={{marginBottom:16}}>
            <div className="pg-title">Products</div>
            <div className="pg-sub">{products.length} products in catalog • Drag & drop rows to reorder</div>
          </div>

          <div className="adm-search-bar">
            <div className="adm-search-wrap">
              <Search className="si" />
              <input className="adm-form-input" placeholder="Search by name or order code..." value={search} onChange={e=>setSearch(e.target.value)} />
            </div>
            <div style={{minWidth:220}}>
              <CustomSelect
                value={catFilter}
                options={[
                  { label: 'All Categories', value: '' },
                  ...categories.map(c => ({ label: c, value: c }))
                ]}
                onChange={val => setCatFilter(val)}
                placeholder="All Categories"
              />
            </div>
            <button className="adm-btn adm-btn-primary" onClick={()=>setModalProd(false)}><Plus />Add Product</button>
          </div>

          <div style={{marginBottom:12,fontSize:13,color:'#64748b',display:'flex',alignItems:'center',justify:'space-between'}}>
            <span>Showing {filtered.length} of {products.length} products{catFilter&&<span> in <strong style={{color:'#ff6b35'}}>{catFilter}</strong></span>}</span>
            <span style={{fontSize:12,color:'#94a3b8'}}><GripVertical style={{width:14,height:14,display:'inline',verticalAlign:'middle',marginRight:4}} />Drag grip handle to reorder list</span>
          </div>
        </div>

        {/* ── Desktop table ── */}
        <div className="adm-card adm-scroll-card" style={{display: isMobile ? 'none' : ''}}>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th style={{width:40}}></th><th>#</th><th>Product</th><th>Category</th><th>MRP</th><th>Discount</th><th>Price</th><th>Unit</th><th>Status</th><th style={{textAlign:'right'}}>Actions</th></tr></thead>
              <Droppable droppableId="admin-products-table-droppable">
                {(provided) => (
                  <tbody ref={provided.innerRef} {...provided.droppableProps}>
                    {filtered.length===0 ? (
                      <tr><td colSpan={10}><div className="adm-empty-state"><Package /><p>No products found</p></div></td></tr>
                    ) : filtered.map((p, idx) => (
                      <Draggable key={String(p.id)} draggableId={String(p.id)} index={idx}>
                        {(provided, snapshot) => (
                          <tr
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            style={{
                              ...provided.draggableProps.style,
                              display: snapshot.isDragging ? 'table' : undefined,
                              background: snapshot.isDragging ? '#f0f9ff' : undefined,
                              boxShadow: snapshot.isDragging ? '0 4px 12px rgba(0,0,0,0.1)' : undefined,
                            }}
                          >
                            <td {...provided.dragHandleProps} style={{cursor:'grab',width:36,color:'#94a3b8',textAlign:'center'}}>
                              <GripVertical style={{width:16,height:16}} />
                            </td>
                            <td style={{color:'#94a3b8',fontFamily:'monospace',fontSize:11,fontWeight:600}}>{p.product_code || String(idx+1)}</td>
                            <td>
                              <div style={{display:'flex',alignItems:'center',gap:12}}>
                                {(() => {
                                  let thumb = p.image_url;
                                  if (thumb) {
                                    try {
                                      const arr = JSON.parse(thumb);
                                      if (Array.isArray(arr) && arr.length > 0) thumb = arr[0];
                                    } catch(e) {}
                                  }
                                  return thumb ? <img src={thumb} alt="" className="prod-thumb" onError={e=>{e.target.style.display='none'}} /> : <div className="prod-thumb-ph"><Box style={{width:18,height:18}} /></div>;
                                })()}
                                <div><div className="prod-name">{p.name}</div><div className="prod-code">Code: {p.product_code}</div></div>
                              </div>
                            </td>
                            <td style={{fontSize:12,color:'#94a3b8',maxWidth:180}}>{p.category}</td>
                            <td style={{fontSize:13,color:'#64748b'}}>{p.mrp?`₹${p.mrp}`:'—'}</td>
                            <td style={{fontSize:13,color:'#f59e0b',fontWeight:600}}>
                              {(() => {
                                const m = parseFloat(p.mrp);
                                const pr = parseFloat(p.price);
                                if (!isNaN(m) && !isNaN(pr) && m > 0 && m >= pr) {
                                  return `${Math.round(((m - pr) / m) * 100)}%`;
                                }
                                return p.discount ? `${p.discount}%` : '—';
                              })()}
                            </td>
                            <td style={{fontSize:13,fontWeight:700,color:'#10b981'}}>{p.price?`₹${p.price}`:'—'}</td>
                            <td style={{fontSize:12,color:'#64748b'}}>{p.order_unit || p.quantity || p.unit || '—'}</td>
                            <td>
                              <button
                                className={`adm-toggle-sw ${p.is_active !== false ? 'on' : ''} ${toggling === p.id ? 'toggling' : ''}`}
                                onClick={() => toggleActive(p)}
                                disabled={toggling === p.id}
                                title={p.is_active !== false ? 'Active (Click to deactivate)' : 'Inactive (Click to activate)'}
                              >
                                <span className="adm-toggle-track"><span className="adm-toggle-thumb" /></span>
                                <span className="adm-toggle-lbl">{p.is_active !== false ? 'Active' : 'Inactive'}</span>
                              </button>
                            </td>
                            <td>
                              <div style={{display:'flex',gap:6,justifyContent:'flex-end'}}>
                                <button className="adm-btn adm-btn-secondary adm-btn-icon adm-btn-sm" onClick={()=>setModalProd(p)} title="Edit"><Edit2 style={{width:14,height:14}} /></button>
                                <button className="adm-btn adm-btn-danger adm-btn-icon adm-btn-sm" onClick={()=>setConfirm(p)} title="Delete"><Trash2 style={{width:14,height:14}} /></button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </tbody>
                )}
              </Droppable>
            </table>
          </div>
        </div>

        {/* ── Mobile cards ── */}
        <Droppable droppableId="admin-products-mobile-droppable">
          {(provided) => (
            <div ref={provided.innerRef} {...provided.droppableProps} style={{display: isMobile ? 'flex' : 'none', flexDirection:'column', gap:'10px'}}>
              {filtered.length === 0 ? (
                <div className="adm-empty-state"><Package /><p>No products found</p></div>
              ) : filtered.map((p, idx) => {
                const thumb = (() => {
                  let t = p.image_url;
                  if (t) { try { const arr = JSON.parse(t); if (Array.isArray(arr) && arr.length > 0) t = arr[0]; } catch(e) {} }
                  return t;
                })();
                const disc = (() => {
                  const m = parseFloat(p.mrp), pr = parseFloat(p.price);
                  if (!isNaN(m) && !isNaN(pr) && m > 0 && m >= pr) return `${Math.round(((m - pr) / m) * 100)}%`;
                  return p.discount ? `${p.discount}%` : null;
                })();
                const isActive = p.is_active !== false;
                return (
                  <Draggable key={String(p.id)} draggableId={String(p.id)} index={idx}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        style={{
                          ...provided.draggableProps.style,
                          background: snapshot.isDragging ? '#f0f9ff' : '#fff',
                          borderRadius:'14px',
                          border:'1px solid #e8edf2',
                          boxShadow: snapshot.isDragging ? '0 6px 16px rgba(0,0,0,0.15)' : '0 2px 8px rgba(0,0,0,0.06)',
                          overflow:'hidden'
                        }}
                      >
                        {/* Drag Handle Row */}
                        <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', background:'#f8fafc', padding:'6px 12px', borderBottom:'1px solid #f1f5f9'}}>
                          <div {...provided.dragHandleProps} style={{cursor:'grab', display:'flex', alignItems:'center', gap:'6px', color:'#64748b', fontSize:'0.75rem', fontWeight:600}}>
                            <GripVertical style={{width:16, height:16}} /> Drag to reorder
                          </div>
                          <div style={{fontSize:'0.72rem', color:'#94a3b8', fontFamily:'monospace', fontWeight:700}}>
                            #{p.product_code}
                          </div>
                        </div>
                        {/* Top row */}
                        <div style={{display:'flex', gap:'12px', padding:'12px 12px 10px'}}>
                          {/* Image */}
                          <div style={{width:'58px', height:'58px', borderRadius:'10px', background:'#f8fafc', border:'1px solid #e2e8f0', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden'}}>
                            {thumb
                              ? <img src={thumb} alt="" style={{width:'100%', height:'100%', objectFit:'cover'}} onError={e=>{e.target.style.display='none'}} />
                              : <Box style={{width:22, height:22, color:'#94a3b8'}} />
                            }
                          </div>
                          {/* Info */}
                          <div style={{flex:1, minWidth:0}}>
                            <div style={{fontSize:'0.88rem', fontWeight:700, color:'#0f172a', lineHeight:1.3, marginBottom:'2px'}}>{p.name}</div>
                            <div style={{fontSize:'0.7rem', color:'#94a3b8', fontFamily:'monospace', marginBottom:'4px'}}>Code: {p.product_code}</div>
                            <span style={{fontSize:'0.68rem', fontWeight:700, color:'#6366f1', background:'#eef2ff', borderRadius:'6px', padding:'1px 7px'}}>{p.category}</span>
                          </div>
                          {/* Status toggle */}
                          <button
                            className={`adm-toggle-sw ${isActive ? 'on' : ''} ${toggling === p.id ? 'toggling' : ''}`}
                            onClick={() => toggleActive(p)}
                            disabled={toggling === p.id}
                            style={{alignSelf:'flex-start', flexShrink:0}}
                          >
                            <span className="adm-toggle-track"><span className="adm-toggle-thumb" /></span>
                          </button>
                        </div>
                        {/* Price row */}
                        <div style={{display:'flex', alignItems:'center', gap:'8px', padding:'8px 12px', background:'#fafbfc', borderTop:'1px solid #f1f5f9', borderBottom:'1px solid #f1f5f9'}}>
                          <div style={{flex:1}}>
                            <div style={{fontSize:'0.68rem', color:'#94a3b8', fontWeight:600, marginBottom:'1px'}}>MRP</div>
                            <div style={{fontSize:'0.82rem', color:'#64748b', textDecoration:'line-through'}}>{p.mrp ? `₹${p.mrp}` : '—'}</div>
                          </div>
                          {disc && (
                            <div style={{flex:1}}>
                              <div style={{fontSize:'0.68rem', color:'#94a3b8', fontWeight:600, marginBottom:'1px'}}>DISCOUNT</div>
                              <div style={{fontSize:'0.82rem', color:'#f59e0b', fontWeight:700}}>{disc}</div>
                            </div>
                          )}
                          <div style={{flex:1}}>
                            <div style={{fontSize:'0.68rem', color:'#94a3b8', fontWeight:600, marginBottom:'1px'}}>PRICE</div>
                            <div style={{fontSize:'0.95rem', color:'#10b981', fontWeight:800}}>{p.price ? `₹${p.price}` : '—'}</div>
                          </div>
                          <div style={{flex:1}}>
                            <div style={{fontSize:'0.68rem', color:'#94a3b8', fontWeight:600, marginBottom:'1px'}}>UNIT</div>
                            <div style={{fontSize:'0.78rem', color:'#64748b'}}>{p.order_unit || p.quantity || p.unit || '—'}</div>
                          </div>
                        </div>
                        {/* Actions row */}
                        <div style={{display:'flex', alignItems:'center', justifyContent:'flex-end', gap:'8px', padding:'8px 12px'}}>
                          <button className="adm-btn adm-btn-secondary adm-btn-sm" onClick={()=>setModalProd(p)} style={{display:'flex', alignItems:'center', gap:'5px'}}>
                            <Edit2 style={{width:13,height:13}} /> Edit
                          </button>
                          <button className="adm-btn adm-btn-danger adm-btn-sm" onClick={()=>setConfirm(p)} style={{display:'flex', alignItems:'center', gap:'5px'}}>
                            <Trash2 style={{width:13,height:13}} /> Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </Draggable>
                );
              })}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </div>
    </DragDropContext>
  );
}



/* ══════════════════════════════════════════════════
   PROMO IMAGES  →  /admin/promo
══════════════════════════════════════════════════ */
export function AdminPromoImages() {
  const [images, setImages]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const fetchImages = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api('/promo_images?order=sort_order.asc,created_at.asc');
      setImages(data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchImages(); }, [fetchImages]);

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    setUploading(true);
    try {
      const { uploadToR2 } = await import('../lib/r2.js');
      for (const file of files) {
        const url = await uploadToR2(file);
        const maxOrder = images.reduce((m, img) => Math.max(m, img.sort_order || 0), 0);
        await api('/promo_images', {
          method: 'POST',
          body: JSON.stringify({ image_url: url, sort_order: maxOrder + 1 }),
        });
      }
      toast.success(`${files.length} image${files.length > 1 ? 's' : ''} uploaded!`);
      fetchImages();
    } catch (err) {
      toast.error('Upload failed: ' + (err.message || 'Unknown error'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (img) => {
    if (!confirm('Delete this promo image?')) return;
    try {
      const { deleteFromR2 } = await import('../lib/r2.js');
      await deleteFromR2(img.image_url);
      await api(`/promo_images?id=eq.${img.id}`, { method: 'DELETE' });
      setImages(prev => prev.filter(x => x.id !== img.id));
      toast.success('Deleted!');
    } catch (err) {
      toast.error('Delete failed: ' + (err.message || 'Unknown error'));
    }
  };

  const moveOrder = async (img, dir) => {
    const idx = images.findIndex(x => x.id === img.id);
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= images.length) return;
    const swap = images[swapIdx];
    await Promise.all([
      api(`/promo_images?id=eq.${img.id}`,  { method: 'PATCH', body: JSON.stringify({ sort_order: swap.sort_order }) }),
      api(`/promo_images?id=eq.${swap.id}`, { method: 'PATCH', body: JSON.stringify({ sort_order: img.sort_order }) }),
    ]);
    fetchImages();
  };

  if (loading) return (
    <div className="adm-page-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}>
      <RefreshCw size={28} className="spinning" color="#ff6b35" />
    </div>
  );

  return (
    <div className="adm-page-container">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
        <div>
          <h1 className="adm-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Layers color="#ff6b35" /> Promo Images</h1>
          <p className="adm-sub">Images shown below the hero banner on the homepage</p>
        </div>
        <label style={{ cursor: uploading ? 'not-allowed' : 'pointer' }}>
          <input type="file" accept="image/*" multiple onChange={handleUpload} style={{ display: 'none' }} disabled={uploading} />
          <span className="adm-btn adm-btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6, pointerEvents: uploading ? 'none' : 'auto', opacity: uploading ? 0.7 : 1 }}>
            {uploading ? <RefreshCw size={15} className="spinning" /> : <Upload size={15} />}
            {uploading ? 'Uploading…' : 'Upload Images'}
          </span>
        </label>
      </div>

      {images.length === 0 ? (
        <div className="adm-card" style={{ textAlign: 'center', padding: '60px 20px', color: '#94a3b8' }}>
          <Image size={48} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
          <p>No promo images yet. Upload some to show below the hero banner.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {images.map((img, idx) => (
            <div key={img.id} className="adm-card" style={{ padding: 0, overflow: 'hidden' }}>
              <img
                src={img.image_url}
                alt={`Promo ${idx + 1}`}
                style={{ width: '100%', display: 'block' }}
              />
              <div style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Image {idx + 1}</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="adm-btn adm-btn-sm adm-btn-secondary" onClick={() => moveOrder(img, -1)} disabled={idx === 0} title="Move left">‹</button>
                  <button className="adm-btn adm-btn-sm adm-btn-secondary" onClick={() => moveOrder(img, 1)} disabled={idx === images.length - 1} title="Move right">›</button>
                  <button className="adm-btn adm-btn-sm" style={{ background: '#fee2e2', color: '#dc2626', border: 'none' }} onClick={() => handleDelete(img)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════
   IMPORTANT MESSAGE (MARQUEE ANNOUNCEMENT)
══════════════════════════════════════════════════ */
export function AdminAnnouncement() {
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const fetchFromDB = useCallback(async () => {
    try {
      const s = await fetchSiteSettings();
      if (s.announcement) setMessage(s.announcement);
    } catch(e) {}
  }, []);

  useEffect(() => {
    fetchFromDB();
  }, [fetchFromDB]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    try {
      const existing = await api(`/products?category=eq.${encodeURIComponent(SETTINGS_KEY)}`);
      if (existing && existing.length > 0) {
        const current = (() => { try { return JSON.parse(existing[0].description || '{}'); } catch { return {}; } })();
        await api(`/products?id=eq.${existing[0].id}`, {
          method: 'PATCH',
          body: JSON.stringify({ description: JSON.stringify({ ...current, announcement: message }), is_active: true }),
        });
      }
      window.dispatchEvent(new CustomEvent('marquee_updated', { detail: message }));
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err) {
      console.error('Failed to save announcement:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setMessage('');
    try {
      const existing = await api(`/products?category=eq.${encodeURIComponent(SETTINGS_KEY)}`);
      if (existing && existing.length > 0) {
        const current = (() => { try { return JSON.parse(existing[0].description || '{}'); } catch { return {}; } })();
        await api(`/products?id=eq.${existing[0].id}`, {
          method: 'PATCH',
          body: JSON.stringify({ description: JSON.stringify({ ...current, announcement: '' }), is_active: true }),
        });
      }
      window.dispatchEvent(new CustomEvent('marquee_updated', { detail: '' }));
    } catch(e) {}
  };

  return (
    <div className="adm-page-container">
      <div className="adm-page-header">
        <div>
          <h1 className="adm-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Megaphone color="#ff6b35" /> Important Message (Marquee Banner)
          </h1>
          <p className="adm-sub">Manage and update the scrolling notification message displayed at the top of all website pages.</p>
        </div>
      </div>

      {success && (
        <div className="adm-card p-3 mb-4" style={{ backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }}>
          <div className="d-flex align-items-center text-success font-weight-bold" style={{ gap: '8px', color: '#166534' }}>
            <CheckCircle size={20} />
            <span>Important Message updated and published to live website marquee successfully!</span>
          </div>
        </div>
      )}

      {/* Live Marquee Preview */}
      <div className="adm-card mb-4">
        <div className="adm-card-hdr">
          <div>
            <h3 className="adm-card-title d-flex align-items-center" style={{ gap: '8px' }}>
              <Bell size={18} color="#ff6b35" /> Live Marquee Banner Preview
            </h3>
            <p className="adm-card-sub">This is how your message appears to users scrolling the website:</p>
          </div>
        </div>
        <div className="adm-card-body" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="py-2 px-2" style={{ backgroundColor: '#0a539f', color: '#ffffff', overflow: 'hidden', whiteSpace: 'nowrap' }}>
            <marquee behavior="scroll" direction="left" scrollamount="6" style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff', display: 'block' }}>
              {message || 'No announcement message set...'}
            </marquee>
          </div>
        </div>
      </div>

      {/* Announcement Edit Form */}
      <div className="adm-card">
        <div className="adm-card-hdr">
          <div>
            <h3 className="adm-card-title">Edit Announcement Message</h3>
            <p className="adm-card-sub">Type your custom notification. Emojis, phone numbers, and formatting are fully supported.</p>
          </div>
        </div>
        <div className="adm-card-body">
          <form onSubmit={handleSave}>
            <div className="adm-form-group">
              <label className="adm-form-lbl">Important Message Text</label>
              <textarea
                className="adm-form-input"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your important announcement message here..."
                style={{ padding: '12px', fontSize: '0.95rem', lineHeight: '1.6', borderRadius: '10px' }}
                required
              />
              <div className="d-flex justify-content-between text-muted small mt-1" style={{ fontSize: '0.85rem' }}>
                <span>Characters: {message.length}</span>
                <span>Words: {message.trim() ? message.trim().split(/\s+/).length : 0}</span>
              </div>
            </div>

            <div className="d-flex align-items-center justify-content-between pt-3 border-top" style={{ gap: '12px' }}>
              <button
                type="button"
                onClick={handleReset}
                className="adm-btn adm-btn-secondary"
              >
                Reset to Default
              </button>

              <button
                type="submit"
                className="adm-btn adm-btn-primary"
                disabled={saving}
                style={{ backgroundColor: '#ff6b35', borderColor: '#ff6b35' }}
              >
                <Save size={16} className="mr-1" />
                {saving ? 'Saving & Publishing...' : 'Save & Publish Message'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   HERO BANNERS MANAGEMENT
══════════════════════════════════════════════════ */
export function AdminHeroBanners() {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [imageUrl, setImageUrl] = useState('');

  const fetchBanners = useCallback(async () => {
    setLoading(true);
    try {
      let res;
      try {
        res = await api('/hero_banners?order=sort_order.asc,created_at.asc');
      } catch (err) {
        res = await api('/products?category=eq.__HERO_BANNER__&order=created_at.asc');
      }
      setBanners(res || []);
    } catch (e) {
      console.error('Failed to fetch hero banners:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const [isDragging, setIsDragging] = useState(false);
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  const uploadBannerFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadToR2(file);
      setImageUrl(url);
    } catch (err) {
      alert('Upload failed: ' + (err.message || 'Could not upload image'));
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) uploadBannerFile(file);
  };

  const openAddModal = () => {
    setEditingBanner(null);
    setImageUrl('');
    setShowModal(true);
  };

  const openEditModal = (banner) => {
    setEditingBanner(banner);
    setImageUrl(banner.image_url || '');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingBanner(null);
    setImageUrl('');
  };

  const handleSaveBanner = async (e) => {
    e.preventDefault();
    if (!imageUrl.trim()) return;
    setSaving(true);

    try {
      if (editingBanner) {
        // Delete old image from R2 if it changed
        if (editingBanner.image_url && editingBanner.image_url !== imageUrl.trim()) {
          deleteFromR2(editingBanner.image_url);
        }
        try {
          await api(`/hero_banners?id=eq.${editingBanner.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ image_url: imageUrl.trim(), title: 'Hero Banner', target_url: '/products' })
          });
        } catch (err) {
          await api(`/products?id=eq.${editingBanner.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ name: 'Hero Banner', image_url: imageUrl.trim(), description: '/products' })
          });
        }
      } else {
        try {
          await api('/hero_banners', {
            method: 'POST',
            body: JSON.stringify({ image_url: imageUrl.trim(), title: 'Hero Banner', target_url: '/products' })
          });
        } catch (err) {
          await api('/products', {
            method: 'POST',
            body: JSON.stringify({
              name: 'Hero Banner',
              category: '__HERO_BANNER__',
              image_url: imageUrl.trim(),
              description: '/products',
              price: 0,
              stock: 0,
              is_active: true
            })
          });
        }
      }

      closeModal();
      await fetchBanners();
    } catch (err) {
      console.error('Failed to save banner:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBanner = async (banner) => {
    if (!window.confirm('Are you sure you want to delete this hero banner image?')) return;

    try {
      if (banner.image_url) {
        deleteFromR2(banner.image_url);
      }
      try {
        await api(`/hero_banners?id=eq.${banner.id}`, { method: 'DELETE' });
      } catch (err) {
        await api(`/products?id=eq.${banner.id}`, { method: 'DELETE' });
      }
      await fetchBanners();
    } catch (err) {
      console.error('Failed to delete banner:', err);
    }
  };

  const dragIndexRef = useRef(null);

  const handleDragStart = (index) => {
    dragIndexRef.current = index;
    setDragIndex(index);
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    const from = dragIndexRef.current;
    if (from === null || from === index) return;
    // Live reorder as you drag over
    const newBanners = [...banners];
    const [moved] = newBanners.splice(from, 1);
    newBanners.splice(index, 0, moved);
    dragIndexRef.current = index;
    setDragIndex(index);
    setDragOverIndex(index);
    setBanners(newBanners);
  };

  const handleDrop = async () => {
    setDragIndex(null);
    setDragOverIndex(null);
    dragIndexRef.current = null;
    try {
      await Promise.all(banners.map((b, i) =>
        api(`/hero_banners?id=eq.${b.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ sort_order: i })
        })
      ));
    } catch (err) {
      console.error('Failed to reorder:', err);
      await fetchBanners();
    }
  };

  return (
    <div className="adm-page-container">
      <div className="adm-page-header d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 mb-4" style={{ gap: '16px', marginBottom: '32px' }}>
        <div>
          <h1 className="adm-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Image color="#ff6b35" /> Hero Banner Images
          </h1>
          <p className="adm-sub" style={{ marginBottom: '12px' }}>Upload carousel images to display on the home page hero slider.</p>
        </div>

        <button
          onClick={openAddModal}
          className="adm-btn adm-btn-primary"
          style={{ backgroundColor: '#ff6b35', borderColor: '#ff6b35', padding: '10px 20px', borderRadius: '10px' }}
        >
          <Plus size={18} className="mr-1" /> Add New Hero Banner
        </button>
      </div>

      {/* Hero Banner Images Grid */}
      <div className="adm-card">
        <div className="adm-card-hdr d-flex align-items-center justify-content-between">
          <h3 className="adm-card-title">Active Carousel Images ({banners.length})</h3>
        </div>
        <div className="adm-card-body">
          {loading ? (
            <div className="text-center py-5 text-muted">Loading banner images...</div>
          ) : banners.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 20px', textAlign: 'center' }}>
              <Image size={52} color="#cbd5e1" style={{ marginBottom: 14 }} />
              <h4 className="adm-card-title mt-2">No Dynamic Banners Uploaded</h4>
              <p className="text-muted small mb-4">Click <strong>Add New Hero Banner</strong> to upload carousel images for your home page!</p>
              <button
                onClick={openAddModal}
                className="adm-btn adm-btn-primary"
                style={{ backgroundColor: '#ff6b35', borderColor: '#ff6b35' }}
              >
                <Upload size={16} className="mr-1" /> Upload First Banner
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {banners.map((banner, index) => (
                <div
                  key={banner.id}
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={() => handleDrop()}
                  onDragEnd={() => { setDragIndex(null); setDragOverIndex(null); }}
                  style={{
                    borderRadius: 14, overflow: 'hidden',
                    border: dragOverIndex === index ? '2px dashed #ff6b35' : '1px solid #e2e8f0',
                    background: dragOverIndex === index ? '#fff5ee' : '#fff',
                    boxShadow: dragIndex === index ? '0 8px 24px rgba(0,0,0,0.15)' : '0 1px 6px rgba(0,0,0,0.06)',
                    opacity: dragIndex === index ? 0.5 : 1,
                    cursor: 'grab',
                    transition: 'border 0.15s, background 0.15s',
                  }}
                >
                  {/* Drag handle hint */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px 4px', background: '#f8fafc', borderBottom: '1px solid #f1f5f9' }}>
                    <span style={{ color: '#94a3b8', fontSize: 18, letterSpacing: 2 }}>⠿</span>
                    <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Drag to reorder</span>
                  </div>
                  {/* Image */}
                  <div style={{ position: 'relative', width: '100%', background: '#f1f5f9' }}>
                    <img
                      src={banner.image_url}
                      alt={`Hero Banner ${index + 1}`}
                      style={{ width: '100%', display: 'block', maxHeight: 260, objectFit: 'contain', background: '#f8fafc' }}
                    />
                    <span style={{
                      position: 'absolute', top: 10, left: 10,
                      background: 'rgba(0,0,0,0.6)', color: '#fff',
                      fontSize: '0.78rem', fontWeight: 700,
                      borderRadius: 6, padding: '4px 10px',
                    }}>
                      Slide #{index + 1}
                    </span>
                  </div>
                  {/* Footer row */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: '1px solid #f1f5f9' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>Banner #{index + 1}</span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => openEditModal(banner)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#f1f5f9', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: 8, padding: '6px 14px', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}
                      >
                        <Edit2 size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBanner(banner)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#fef2f2', color: '#dc2626', border: '1px solid #fca5a5', borderRadius: 8, padding: '6px 14px', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Image Upload Modal Popup */}
      {showModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div
            className="adm-card shadow-lg"
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '560px',
              borderRadius: '20px',
              overflow: 'hidden',
              backgroundColor: '#ffffff',
              border: 'none'
            }}
          >
            {/* Close X Button at Top Right End */}
            <button
              type="button"
              onClick={closeModal}
              style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                backgroundColor: '#f1f5f9',
                border: 'none',
                borderRadius: '50%',
                width: '36px',
                height: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#64748b',
                cursor: 'pointer',
                zIndex: 10
              }}
              title="Close Modal"
            >
              <X size={20} />
            </button>

            <div style={{ padding: '24px 24px 20px 24px', borderBottom: '1px solid #f1f5f9' }}>
              <h3 className="mb-0 d-flex align-items-center" style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b', gap: 10 }}>
                <Upload size={22} color="#ff6b35" />
                {editingBanner ? 'Edit Hero Banner Image' : 'Upload New Hero Banner Image'}
              </h3>
            </div>

            <div style={{ padding: '20px 24px 24px' }}>
              <form onSubmit={handleSaveBanner}>
                {/* Drag and Drop File Upload Area */}
                <div className="mb-4">
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.85rem', color: '#334155', marginBottom: 8 }}>
                    {imageUrl ? 'Uploaded Banner Image Preview:' : 'Select Image File'}
                  </label>
                  <label
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: imageUrl ? '16px' : '35px 20px',
                      border: isDragging ? '2.5px dashed #ff6b35' : (imageUrl ? '2px solid #22c55e' : '2px dashed #cbd5e1'),
                      borderRadius: '16px',
                      backgroundColor: isDragging ? '#fff5ee' : (imageUrl ? '#f0fdf4' : '#f8fafc'),
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      textAlign: 'center',
                      position: 'relative',
                      minHeight: '180px'
                    }}
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) uploadBannerFile(file);
                    }}
                  >
                    {uploading ? (
                      <div className="py-4 text-center">
                        <RefreshCw size={36} color="#ff6b35" className="spinning mb-2 mx-auto d-block" />
                        <span className="font-weight-bold text-dark d-block">Uploading image to server...</span>
                      </div>
                    ) : imageUrl ? (
                      <div className="w-100 text-center py-2">
                        <img
                          src={imageUrl}
                          alt="Banner Preview"
                          style={{ maxHeight: '190px', maxWidth: '100%', objectFit: 'contain', borderRadius: '10px' }}
                        />
                        <div className="mt-3 d-flex align-items-center justify-content-center">
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              backgroundColor: '#ffffff',
                              color: '#ff6b35',
                              border: '1.5px solid #ff6b35',
                              padding: '8px 18px',
                              borderRadius: '10px',
                              fontWeight: 700,
                              fontSize: '0.9rem',
                              cursor: 'pointer',
                              boxShadow: '0 2px 5px rgba(255, 107, 53, 0.15)'
                            }}
                          >
                            <Upload size={16} color="#ff6b35" />
                            {editingBanner ? 'Change Banner Image' : 'Change Image'}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <Upload size={36} color="#ff6b35" className="mb-2" />
                        <span className="font-weight-bold text-dark mb-1" style={{ fontSize: '1rem' }}>
                          Click to Choose Banner Image
                        </span>
                        <span className="text-muted small">PNG, JPG, WEBP formats supported</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      style={{ display: 'none' }}
                      disabled={uploading}
                    />
                  </label>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 12, paddingTop: 16, borderTop: '1px solid #f1f5f9' }}>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="adm-btn adm-btn-secondary"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="adm-btn adm-btn-primary px-4"
                    disabled={saving || uploading || !imageUrl}
                    style={{
                      backgroundColor: imageUrl ? '#22c55e' : '#ff6b35',
                      borderColor: imageUrl ? '#22c55e' : '#ff6b35',
                      fontWeight: 700,
                      padding: '10px 24px'
                    }}
                  >
                    <Save size={16} className="mr-1" />
                    {saving ? 'Publishing Banner...' : editingBanner ? 'Update Banner Image' : 'Save & Publish Banner'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════
   SETTINGS  →  /admin/settings
══════════════════════════════════════════════════ */
const SETTINGS_KEY = '__SITE_SETTINGS__';

export async function fetchSiteSettings() {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/products?category=eq.${encodeURIComponent(SETTINGS_KEY)}&limit=1`,
      { headers }
    );
    if (!res.ok) return {};
    const data = await res.json();
    if (data && data.length > 0) {
      try { return JSON.parse(data[0].description || '{}'); } catch { return {}; }
    }
  } catch { }
  return {};
}

export function AdminSettings() {
  const [minTN,    setMinTN]    = useState('');
  const [minOther, setMinOther] = useState('');
  const [labelTN,    setLabelTN]    = useState('Tamil Nadu');
  const [labelOther, setLabelOther] = useState('Other State');
  const [announcement, setAnnouncement] = useState('');
  const [pricelistUrlState, setPricelistUrlState] = useState('');
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [loading,  setLoading]  = useState(true);
  const [success,  setSuccess]  = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const s = await fetchSiteSettings();
      setMinTN   (s.min_order_tn    != null ? String(s.min_order_tn)    : '');
      setMinOther(s.min_order_other != null ? String(s.min_order_other) : '');
      setLabelTN   (s.state_label_tn    || 'Tamil Nadu');
      setLabelOther(s.state_label_other || 'Other State');
      setAnnouncement(s.announcement ?? '');
      setPricelistUrlState(s.pricelist_url || '');
      setLoading(false);
    })();
  }, []);

  const handlePdfUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      toast.error('Please select a valid PDF file.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast.error('File too large. Max 20MB allowed.');
      return;
    }
    setUploadingPdf(true);
    try {
      const fileName = `pricelist.pdf`;
      const uploadRes = await fetch(
        `${SUPABASE_URL}/storage/v1/object/pricelists/${fileName}`,
        {
          method: 'POST',
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            'Content-Type': 'application/pdf',
            'x-upsert': 'true',
          },
          body: file,
        }
      );
      if (!uploadRes.ok) {
        const err = await uploadRes.text();
        throw new Error(err);
      }
      const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/pricelists/${fileName}`;
      setPricelistUrlState(publicUrl);

      // Auto-save URL to DB immediately
      const existing = await api(`/products?category=eq.${encodeURIComponent(SETTINGS_KEY)}`);
      if (existing && existing.length > 0) {
        const current = (() => { try { return JSON.parse(existing[0].description || '{}'); } catch { return {}; } })();
        await api(`/products?id=eq.${existing[0].id}`, {
          method: 'PATCH',
          body: JSON.stringify({ description: JSON.stringify({ ...current, pricelist_url: publicUrl }), is_active: true }),
        });
      }
      toast.success('PDF uploaded and saved!');
    } catch (err) {
      toast.error('Upload failed: ' + err.message);
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    const settingsObj = {
      min_order_tn:    parseFloat(minTN)    || 0,
      min_order_other: parseFloat(minOther) || 0,
      state_label_tn:    labelTN.trim()    || 'Tamil Nadu',
      state_label_other: labelOther.trim() || 'Other State',
      announcement:    announcement.trim(),
      pricelist_url:   pricelistUrlState || '',
    };
    const settingsJson = JSON.stringify(settingsObj);
    try { localStorage.setItem('sriveerafireworks_site_settings', settingsJson); } catch {}
    window.dispatchEvent(new CustomEvent('site_settings_updated', { detail: settingsObj }));
    try {
      const existing = await api(`/products?category=eq.${encodeURIComponent(SETTINGS_KEY)}`);
      if (existing && existing.length > 0) {
        await api(`/products?id=eq.${existing[0].id}`, {
          method: 'PATCH',
          body: JSON.stringify({ description: settingsJson, is_active: true }),
        });
      } else {
        await api('/products', {
          method: 'POST',
          body: JSON.stringify({ name: 'Site Settings', category: SETTINGS_KEY, description: settingsJson, price: 0, stock: 0, is_active: true }),
        });
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err) { console.error('Failed to save settings:', err); }
    setSaving(false);
  };

  return (
    <div className="adm-page-container">
      <div className="adm-page-header">
        <div>
          <h1 className="adm-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Settings color="#ff6b35" /> Store Settings
          </h1>
          <p className="adm-sub">Set minimum order amounts per region. Customers below the limit cannot place an enquiry.</p>
        </div>
      </div>

      {success && (
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '12px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8, color: '#166534', fontWeight: 700 }}>
          <CheckCircle size={18} /> Settings saved and published successfully!
        </div>
      )}

      <div className="adm-card">
        <div className="adm-card-hdr">
          <div>
            <div className="adm-card-title">Minimum Order Amount</div>
            <div className="adm-card-sub">Set different minimums for Tamil Nadu customers and customers from other states.</div>
          </div>
        </div>
        <div className="adm-card-body">
          {loading ? (
            <div style={{ display: 'flex', gap: 16 }}>
              <div className="adm-skeleton" style={{ flex: 1, height: 80, borderRadius: 10 }} />
              <div className="adm-skeleton" style={{ flex: 1, height: 80, borderRadius: 10 }} />
            </div>
          ) : (
            <form onSubmit={handleSave}>
              <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 20 }}>
                {/* Tamil Nadu */}
                <div style={{ flex: '1 1 260px', background: '#fff7ed', border: '1.5px solid #fed7aa', borderRadius: 12, padding: '18px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <span style={{ fontSize: 22 }}>🏛️</span>
                    <div>
                      <div style={{ fontWeight: 700, color: '#92400e', fontSize: 14 }}>State 1 (Local)</div>
                      <div style={{ fontSize: 11, color: '#b45309' }}>Label shown on cart toggle</div>
                    </div>
                  </div>
                  <input
                    className="adm-form-input"
                    type="text"
                    placeholder="e.g. Tamil Nadu"
                    value={labelTN}
                    onChange={e => setLabelTN(e.target.value)}
                    style={{ background: '#fff', border: '1.5px solid #fcd34d', marginBottom: 10 }}
                  />
                  <div className="adm-inp-wrap">
                    <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontWeight: 800, color: '#ff6b35', fontSize: 16, pointerEvents: 'none', zIndex: 5 }}>₹</span>
                    <input
                      className="adm-form-input"
                      type="number"
                      min="0"
                      step="1"
                      placeholder="e.g. 1000"
                      value={minTN}
                      onChange={e => setMinTN(e.target.value)}
                      style={{ background: '#fff', border: '1.5px solid #fcd34d' }}
                    />
                  </div>
                  <div style={{ marginTop: 7, fontSize: 12, color: minTN && parseFloat(minTN) > 0 ? '#92400e' : '#b45309', fontWeight: 500 }}>
                    {minTN && parseFloat(minTN) > 0
                      ? `Customers must order at least ₹${parseFloat(minTN).toLocaleString('en-IN')}`
                      : 'Set to 0 or leave blank — no minimum'}
                  </div>
                </div>

                {/* Other States */}
                <div style={{ flex: '1 1 260px', background: '#eff6ff', border: '1.5px solid #bfdbfe', borderRadius: 12, padding: '18px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <span style={{ fontSize: 22 }}>🇮🇳</span>
                    <div>
                      <div style={{ fontWeight: 700, color: '#1e3a8a', fontSize: 14 }}>State 2 (Other)</div>
                      <div style={{ fontSize: 11, color: '#3b82f6' }}>Label shown on cart toggle</div>
                    </div>
                  </div>
                  <input
                    className="adm-form-input"
                    type="text"
                    placeholder="e.g. Other State"
                    value={labelOther}
                    onChange={e => setLabelOther(e.target.value)}
                    style={{ background: '#fff', border: '1.5px solid #93c5fd', marginBottom: 10 }}
                  />
                  <div className="adm-inp-wrap">
                    <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontWeight: 800, color: '#3b82f6', fontSize: 16, pointerEvents: 'none', zIndex: 5 }}>₹</span>
                    <input
                      className="adm-form-input"
                      type="number"
                      min="0"
                      step="1"
                      placeholder="e.g. 2500"
                      value={minOther}
                      onChange={e => setMinOther(e.target.value)}
                      style={{ background: '#fff', border: '1.5px solid #93c5fd' }}
                    />
                  </div>
                  <div style={{ marginTop: 7, fontSize: 12, color: minOther && parseFloat(minOther) > 0 ? '#1e3a8a' : '#3b82f6', fontWeight: 500 }}>
                    {minOther && parseFloat(minOther) > 0
                      ? `Customers must order at least ₹${parseFloat(minOther).toLocaleString('en-IN')}`
                      : 'Set to 0 or leave blank — no minimum'}
                  </div>
                </div>
              </div>

              {/* Price List PDF Upload */}
              <div style={{ marginBottom: 24, borderTop: '1px solid #e2e8f0', paddingTop: 24 }}>
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15, marginBottom: 4 }}>Price List PDF Document</div>
                <div style={{ fontSize: 12, color: '#64748b', marginBottom: 14 }}>Upload a PDF price list sheet. This file will be downloaded by customers when they click "Download Pricelist" on the website.</div>
                
                <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: '280px' }}>
                    <div className="adm-inp-wrap" style={{ position: 'relative' }}>
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={handlePdfUpload}
                        style={{ display: 'none' }}
                        id="pricelist-pdf-upload"
                      />
                      <label
                        htmlFor="pricelist-pdf-upload"
                        className="adm-btn"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          cursor: 'pointer',
                          backgroundColor: uploadingPdf ? '#f1f5f9' : '#fff',
                          border: '1.5px dashed #ff6b35',
                          color: '#ff6b35',
                          padding: '12px 20px',
                          borderRadius: 10,
                          fontWeight: 700
                        }}
                      >
                        <Upload size={16} />
                        {uploadingPdf ? 'Uploading PDF...' : 'Choose PDF Price List'}
                      </label>
                    </div>
                  </div>

                  {pricelistUrlState && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', padding: '10px 16px', borderRadius: 10, border: '1px solid #e2e8f0' }}>
                      <span style={{ fontSize: 13, color: '#0f172a', fontWeight: 600 }}>📄 pricelist.pdf</span>
                      <a
                        href={pricelistUrlState}
                        download="pricelist.pdf"
                        className="adm-btn adm-btn-secondary"
                        style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: 600 }}
                      >
                        Download PDF
                      </a>
                      <button
                        type="button"
                        className="adm-btn"
                        onClick={() => setPricelistUrlState('')}
                        style={{
                          backgroundColor: '#fef2f2',
                          borderColor: '#fca5a5',
                          color: '#dc2626',
                          padding: '6px 8px',
                          fontSize: '0.8rem'
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="adm-btn adm-btn-primary"
                disabled={saving}
                style={{ backgroundColor: '#ff6b35', borderColor: '#ff6b35', minWidth: 140 }}
              >
                <Save size={15} /> {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Default export kept for backward compat ───────── */
export default AdminLayout;


/* ══════════════════════════════════════════════════
   ORDERS / ENQUIRIES  →  /admin/orders
══════════════════════════════════════════════════ */
// downloadOrderPDF is now handled by downloadAdminOrderPDF from utils/generateOrderPDF

export function AdminOrders() {
  const [orders, setOrders]           = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterYear, setFilterYear]   = useState(new Date().getFullYear());
  const [filterMonth, setFilterMonth] = useState('all');
  const [deleteModal, setDeleteModal] = useState(null); // order object to delete
  const [deleting, setDeleting]       = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api('/orders?order=created_at.desc');
      setOrders(res || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
    // Load redemptions separately — failure here won't block orders
    try {
      const reds = await api('/scheme_redemptions?select=order_reference,redemption_amount,status,coupon_id,customer_id');
      // Also fetch coupon codes and customer info separately
      const couponIds = [...new Set((reds || []).map(r => r.coupon_id).filter(Boolean))];
      const customerIds = [...new Set((reds || []).map(r => r.customer_id).filter(Boolean))];
      const [coupons, customers] = await Promise.all([
        couponIds.length ? api(`/scheme_coupons?id=in.(${couponIds.join(',')})&select=id,coupon_code`) : Promise.resolve([]),
        customerIds.length ? api(`/scheme_customers?id=in.(${customerIds.join(',')})&select=id,name,customer_id`) : Promise.resolve([]),
      ]);
      const couponMap   = Object.fromEntries((coupons   || []).map(c => [c.id, c]));
      const customerMap = Object.fromEntries((customers || []).map(c => [c.id, c]));
      setRedemptions((reds || []).map(r => ({
        ...r,
        coupon_code:   couponMap[r.coupon_id]?.coupon_code,
        customer_name: customerMap[r.customer_id]?.name,
        customer_svf:  customerMap[r.customer_id]?.customer_id,
      })));
    } catch (e) { console.error('redemptions fetch failed', e); }
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      await api(`/orders?id=eq.${orderId}`, { method: 'PATCH', body: JSON.stringify({ status: newStatus }) });
      setOrders(orders.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
    } catch (err) { console.error(err); }
  };

  const handleDeleteOrder = async () => {
    if (!deleteModal) return;
    setDeleting(true);
    try {
      await api(`/scheme_redemptions?order_reference=eq.${deleteModal.id}`, { method: 'DELETE' }).catch(() => {});
      await api(`/orders?id=eq.${deleteModal.id}`, { method: 'DELETE' });
      setOrders(orders.filter(o => o.id !== deleteModal.id));
      setDeleteModal(null);
      toast.success('Order deleted');
    } catch (err) { console.error(err); toast.error('Failed to delete order'); }
    finally { setDeleting(false); }
  };

  const getStatusColorStyle = (status) => {
    const cfg = STATUS_CONFIG[status] || { color: '#64748b', bg: 'rgba(100,116,139,0.1)' };
    return { color: cfg.color, backgroundColor: cfg.bg, padding: '4px 10px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 700, display: 'inline-block' };
  };

  const getOrderTotal = (order) => {
    try {
      const items = typeof order.items === 'string' ? JSON.parse(order.items) : (order.items || []);
      return items.reduce((s, i) => s + parseFloat(i.price || 0) * parseInt(i.quantity || 0), 0);
    } catch { return 0; }
  };

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const years  = [...new Set([new Date().getFullYear(), ...orders.map(o => new Date(o.created_at).getFullYear())])].sort((a,b) => b-a);

  const filteredOrders = orders.filter(o => {
    const q = searchQuery.toLowerCase().trim();
    const dt = new Date(o.created_at);
    if (filterYear  !== 'all' && dt.getFullYear() !== parseInt(filterYear))  return false;
    if (filterMonth !== 'all' && dt.getMonth()    !== parseInt(filterMonth)) return false;
    if (!q) return true;
    return (o.customer_name || '').toLowerCase().includes(q) || (o.phone || '').toLowerCase().includes(q);
  });
  const filteredRevenue = filteredOrders.reduce((s, o) => s + getOrderTotal(o), 0);

  return (
    <div className="adm-page-container">
      <div className="adm-page-header d-flex align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="adm-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShoppingCart color="#ff6b35" /> Order Enquiries
          </h1>
          <p className="adm-sub">Manage enquiries, update statuses, and download PDF sheets.</p>
        </div>
      </div>

      {/* ── Filters + Search ──────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16, alignItems: 'center' }}>
        <div className="adm-search-wrap" style={{ flex: 1, minWidth: 200, maxWidth: 340 }}>
          <Search className="si" />
          <input type="text" className="adm-form-input" placeholder="Search name or phone…" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        </div>
        <CustomSelect
          value={filterYear}
          onChange={val => { setFilterYear(val); setFilterMonth('all'); }}
          options={[{ value: 'all', label: 'All Years' }, ...years.map(y => ({ value: y, label: String(y) }))]}
          minWidth={130}
        />
        <CustomSelect
          value={filterMonth}
          onChange={val => setFilterMonth(val)}
          options={[{ value: 'all', label: 'All Months' }, ...MONTHS.map((m, i) => ({ value: i, label: m }))]}
          minWidth={140}
        />
        {(filterYear !== 'all' || filterMonth !== 'all' || searchQuery) && (
          <div style={{ fontSize: '0.82rem', color: '#64748b', background: '#f1f5f9', borderRadius: 8, padding: '8px 12px', fontWeight: 600 }}>
            {filteredOrders.length} orders · ₹{filteredRevenue.toLocaleString('en-IN')}
          </div>
        )}
      </div>

      {/* ── Orders List ───────────────────────────────────────────────────────── */}
      <div className="adm-card adm-scroll-card">
        <div className="adm-scroll-list" style={{ padding: '12px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>
              <RefreshCw size={24} className="spinning" style={{ display: 'block', margin: '0 auto 8px' }} />
              Loading enquiries...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>
              {searchQuery || filterYear !== 'all' || filterMonth !== 'all' ? 'No matching enquiries found.' : 'No order enquiries found.'}
            </div>
          ) : (
            filteredOrders.map((order, idx) => {
              let items = [];
              try { items = typeof order.items === 'string' ? JSON.parse(order.items) : (order.items || []); } catch {}
              const totalVal  = items.reduce((acc, i) => acc + (parseFloat(i.price || 0) * (i.quantity || 0)), 0);
              const itemCount = items.reduce((acc, i) => acc + (i.quantity || 0), 0);
              let region = 'Tamil Nadu';
              let cleanAddress = order.address || '';
              if (cleanAddress.startsWith('[Other State]')) { region = 'Other State'; cleanAddress = cleanAddress.replace('[Other State]', '').trim(); }
              else if (cleanAddress.startsWith('[Tamil Nadu]')) { cleanAddress = cleanAddress.replace('[Tamil Nadu]', '').trim(); }
              const regionStyle = {
                backgroundColor: region === 'Tamil Nadu' ? '#fff7ed' : '#eff6ff',
                color: region === 'Tamil Nadu' ? '#c2410c' : '#1d4ed8',
                border: `1px solid ${region === 'Tamil Nadu' ? '#fed7aa' : '#bfdbfe'}`,
                padding: '2px 8px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700, display: 'inline-block',
              };

              const schemeRed = redemptions.find(r => r.order_reference === String(order.id));

              return (
                <div key={order.id} className="order-card">
                  {/* Top row: serial + date + status */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#ff6b35', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', fontWeight: 900, flexShrink: 0 }}>
                        {filteredOrders.length - idx}
                      </div>
                      <div>
                        <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontFamily: 'monospace', marginBottom: 1 }}>#{String(order.id).substring(0, 8)}</div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>{fmtDate(order.created_at)}</div>
                      </div>
                    </div>
                    <span style={getStatusColorStyle(order.status || 'Payment Pending')}>{order.status || 'Payment Pending'}</span>
                  </div>

                  {/* Customer + region */}
                  <div style={{ display: 'flex', gap: 12, marginBottom: 10, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 140 }}>
                      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.95rem', marginBottom: 2 }}>{order.customer_name || '—'}</div>
                      <div style={{ fontSize: '0.82rem', color: '#475569' }}>📞 {order.phone || '—'}</div>
                    </div>
                    <div style={{ flex: 1, minWidth: 140 }}>
                      <span style={regionStyle}>{region === 'Tamil Nadu' ? '🏛️ TN' : '🇮🇳 Other States'}</span>
                      <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 4, lineHeight: 1.4, wordBreak: 'break-word' }}>
                        {cleanAddress || <span style={{ fontStyle: 'italic', color: '#94a3b8' }}>No address</span>}
                      </div>
                    </div>
                  </div>

                  {/* Scheme Redemption Tag */}
                  {schemeRed && (() => {
                    const credit = parseFloat(schemeRed.redemption_amount || 0);
                    const toPay  = Math.max(0, totalVal - credit);
                    const isConfirmed = schemeRed.status === 'confirmed';
                    return (
                      <div style={{ marginBottom: 12, borderRadius: 10, overflow: 'hidden', border: `1.5px solid ${isConfirmed ? '#86efac' : '#fcd34d'}` }}>
                        {/* Header row */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: isConfirmed ? '#16a34a' : '#d97706', padding: '5px 12px' }}>
                          <Gift size={13} color="#fff" />
                          <span style={{ fontWeight: 800, fontSize: '0.75rem', color: '#fff', letterSpacing: 0.3 }}>சீட்டு திட்டம் — Savings Scheme</span>
                          <span style={{ marginLeft: 'auto', fontSize: '0.68rem', fontWeight: 700, background: 'rgba(255,255,255,0.25)', color: '#fff', padding: '1px 8px', borderRadius: 20, textTransform: 'uppercase' }}>
                            {schemeRed.status}
                          </span>
                        </div>
                        {/* Detail row */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 0, background: isConfirmed ? '#f0fdf4' : '#fefce8', flexWrap: 'wrap' }}>
                          <div style={{ padding: '7px 12px', flex: 1, minWidth: 160 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.78rem', color: '#0f172a' }}>{schemeRed.customer_name}</div>
                            <div style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#64748b', letterSpacing: 1 }}>{schemeRed.coupon_code} · {schemeRed.customer_svf}</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 0, borderLeft: `1px solid ${isConfirmed ? '#bbf7d0' : '#fde68a'}` }}>
                            <div style={{ padding: '7px 12px', textAlign: 'center', borderRight: `1px solid ${isConfirmed ? '#bbf7d0' : '#fde68a'}` }}>
                              <div style={{ fontSize: '0.68rem', color: '#94a3b8', fontWeight: 600, marginBottom: 1 }}>ORDER</div>
                              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#94a3b8', textDecoration: 'line-through' }}>₹{totalVal.toLocaleString('en-IN')}</div>
                            </div>
                            <div style={{ padding: '7px 12px', textAlign: 'center', borderRight: `1px solid ${isConfirmed ? '#bbf7d0' : '#fde68a'}` }}>
                              <div style={{ fontSize: '0.68rem', color: '#94a3b8', fontWeight: 600, marginBottom: 1 }}>CREDIT</div>
                              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#dc2626' }}>−₹{credit.toLocaleString('en-IN')}</div>
                            </div>
                            <div style={{ padding: '7px 14px', textAlign: 'center', background: isConfirmed ? '#16a34a' : '#d97706' }}>
                              <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.8)', fontWeight: 600, marginBottom: 1 }}>TO PAY</div>
                              <div style={{ fontSize: '0.92rem', fontWeight: 900, color: '#fff' }}>₹{toPay.toLocaleString('en-IN')}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Total + actions */}
                  <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      {schemeRed
                        ? <>
                            <div style={{ fontWeight: 900, color: '#15803d', fontSize: '1rem' }}>₹{Math.max(0, totalVal - parseFloat(schemeRed.redemption_amount || 0)).toLocaleString('en-IN')} <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#94a3b8' }}>to pay</span></div>
                            <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{itemCount} item{itemCount !== 1 ? 's' : ''}</div>
                          </>
                        : <>
                            <div style={{ fontWeight: 800, color: '#ff6b35', fontSize: '1rem' }}>₹{totalVal.toLocaleString('en-IN')}</div>
                            <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{itemCount} item{itemCount !== 1 ? 's' : ''}</div>
                          </>
                      }
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                      {order.phone && (
                        <a
                          href={`https://wa.me/91${order.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${order.customer_name || ''},\n\nThank you for your order with Sri Veera Fireworks!\n\nYour order total: ₹${totalVal.toLocaleString('en-IN')}\n\nPlease let us know if you have any questions.`)}`}
                          target="_blank" rel="noreferrer"
                          className="adm-btn adm-btn-sm"
                          style={{ padding: '6px 12px', fontSize: '0.78rem', fontWeight: 600, background: '#25d366', color: '#fff', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}
                          title="Reply on WhatsApp"
                        >
                          💬 Reply
                        </a>
                      )}
                      <button onClick={() => downloadAdminOrderPDF(order, filteredOrders.length - idx)} className="adm-btn adm-btn-sm adm-btn-secondary" style={{ padding: '6px 12px', fontSize: '0.78rem', fontWeight: 600 }} title="Download PDF">
                        <Download size={12} style={{ marginRight: 4 }} /> PDF
                      </button>
                      <CustomSelect
                        value={order.status || 'Payment Pending'}
                        options={[
                          { label: 'Payment Pending',   value: 'Payment Pending' },
                          { label: 'Payment Confirmed', value: 'Payment Confirmed' },
                          { label: 'Shipped',           value: 'Shipped' },
                          { label: 'Delivered',         value: 'Delivered' },
                        ]}
                        onChange={val => handleUpdateStatus(order.id, val)}
                        style={{ width: '160px' }}
                      />
                      <button onClick={() => setDeleteModal(order)} className="adm-btn adm-btn-sm" style={{ backgroundColor: '#fef2f2', borderColor: '#fca5a5', color: '#dc2626', padding: '6px 8px' }} title="Delete">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModal && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:9999, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }} onClick={() => !deleting && setDeleteModal(null)}>
          <div style={{ background:'#fff', borderRadius:16, maxWidth:420, width:'100%', boxShadow:'0 20px 60px rgba(0,0,0,0.25)', overflow:'hidden' }} onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div style={{ background:'linear-gradient(135deg,#fef2f2,#fee2e2)', padding:'20px 24px 16px', borderBottom:'1px solid #fecaca' }}>
              <div style={{ width:48, height:48, borderRadius:'50%', background:'#fca5a5', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:12 }}>
                <Trash2 size={22} color="#dc2626" />
              </div>
              <div style={{ fontWeight:900, fontSize:'1.05rem', color:'#0f172a' }}>Delete Order?</div>
              <div style={{ fontSize:'0.8rem', color:'#64748b', marginTop:4 }}>This action cannot be undone.</div>
            </div>
            {/* Order summary */}
            <div style={{ padding:'16px 24px', borderBottom:'1px solid #f1f5f9' }}>
              <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.82rem' }}>
                  <span style={{ color:'#64748b' }}>Order ID</span>
                  <span style={{ fontWeight:700, fontFamily:'monospace', color:'#0f172a' }}>#{deleteModal.id?.slice(0,8)}</span>
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.82rem' }}>
                  <span style={{ color:'#64748b' }}>Customer</span>
                  <span style={{ fontWeight:700, color:'#0f172a' }}>{deleteModal.customer_name}</span>
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.82rem' }}>
                  <span style={{ color:'#64748b' }}>Total</span>
                  <span style={{ fontWeight:800, color:'#ff6b35' }}>₹{parseFloat(deleteModal.total || 0).toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.82rem' }}>
                  <span style={{ color:'#64748b' }}>Date</span>
                  <span style={{ color:'#64748b' }}>{new Date(deleteModal.created_at).toLocaleDateString('en-IN')}</span>
                </div>
              </div>
              {redemptions.find(r => r.order_reference === String(deleteModal.id)) && (
                <div style={{ marginTop:10, background:'#fefce8', border:'1px solid #fde68a', borderRadius:8, padding:'8px 12px', fontSize:'0.75rem', color:'#92400e', fontWeight:600 }}>
                  ⚠️ This order has a Savings Scheme redemption linked. It will also be deleted.
                </div>
              )}
            </div>
            {/* Actions */}
            <div style={{ padding:'16px 24px', display:'flex', gap:10, justifyContent:'flex-end' }}>
              <button
                onClick={() => setDeleteModal(null)}
                disabled={deleting}
                style={{ background:'#f8fafc', border:'1px solid #e2e8f0', color:'#64748b', borderRadius:8, padding:'9px 20px', fontWeight:700, fontSize:'0.85rem', cursor:'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteOrder}
                disabled={deleting}
                style={{ background:'#dc2626', border:'none', color:'#fff', borderRadius:8, padding:'9px 20px', fontWeight:700, fontSize:'0.85rem', cursor:deleting?'not-allowed':'pointer', display:'flex', alignItems:'center', gap:6, opacity:deleting?0.7:1 }}
              >
                {deleting ? <RefreshCw size={14} className="spinning" /> : <Trash2 size={14} />}
                {deleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════
   DASHBOARD  →  /admin/dashboard
══════════════════════════════════════════════════ */
export function AdminDashboard() {
  const [orders, setOrders]   = useState([]);
  const [loading, setLoading] = useState(true);
  const curYear = new Date().getFullYear();
  const [filterYear, setFilterYear] = useState(curYear);

  useEffect(() => {
    api('/orders?order=created_at.desc')
      .then(res => setOrders(res || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const getOrderTotal = (order) => {
    try {
      const items = typeof order.items === 'string' ? JSON.parse(order.items) : (order.items || []);
      return items.reduce((s, i) => s + parseFloat(i.price || 0) * parseInt(i.quantity || 0), 0);
    } catch { return 0; }
  };

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const years  = [...new Set([curYear, ...orders.map(o => new Date(o.created_at).getFullYear())])].sort((a,b) => b-a);
  const thisMonth = new Date().getMonth();

  const totalRevenue     = orders.reduce((s, o) => s + getOrderTotal(o), 0);
  const thisYearOrders   = orders.filter(o => new Date(o.created_at).getFullYear() === curYear);
  const thisYearRevenue  = thisYearOrders.reduce((s, o) => s + getOrderTotal(o), 0);
  const thisMonthOrders  = thisYearOrders.filter(o => new Date(o.created_at).getMonth() === thisMonth);
  const thisMonthRevenue = thisMonthOrders.reduce((s, o) => s + getOrderTotal(o), 0);

  const yearStats = years.map(yr => {
    const yo = orders.filter(o => new Date(o.created_at).getFullYear() === yr);
    return { year: yr, count: yo.length, revenue: yo.reduce((s, o) => s + getOrderTotal(o), 0) };
  });

  const baseForMonth = orders.filter(o => new Date(o.created_at).getFullYear() === filterYear);
  const monthStats = MONTHS.map((m, idx) => {
    const mo = baseForMonth.filter(o => new Date(o.created_at).getMonth() === idx);
    return { month: m, idx, count: mo.length, revenue: mo.reduce((s, o) => s + getOrderTotal(o), 0) };
  });
  const maxMonthRev = Math.max(...monthStats.map(m => m.revenue), 1);
  const selectedYearStat = yearStats.find(y => y.year === filterYear) || { count: 0, revenue: 0 };

  if (loading) return (
    <div className="adm-page-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}>
      <RefreshCw size={28} className="spinning" color="#ff6b35" />
    </div>
  );

  return (
    <div className="adm-page-container">

      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
          <TrendingUp size={22} color="#ff6b35" /> Dashboard
        </h1>
        <p style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: 4, margin: 0 }}>Sri Veera Fireworks · Order overview</p>
      </div>

      {/* ── Top KPI cards ────────────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'All-time Orders',   value: orders.length,                                  icon: <ShoppingCart size={18}/>, accent: '#ff6b35', bg: '#fff5ef', border: '#fed7aa' },
          { label: 'All-time Revenue',  value: `₹${totalRevenue.toLocaleString('en-IN')}`,     icon: <TrendingUp   size={18}/>, accent: '#16a34a', bg: '#f0fdf4', border: '#86efac' },
          { label: `${curYear} Orders`, value: thisYearOrders.length,                          icon: <Star         size={18}/>, accent: '#7c3aed', bg: '#faf5ff', border: '#c4b5fd' },
          { label: `${curYear} Revenue`,value: `₹${thisYearRevenue.toLocaleString('en-IN')}`,  icon: <ArrowUpRight size={18}/>, accent: '#0284c7', bg: '#f0f9ff', border: '#7dd3fc' },
          { label: 'This Month Orders', value: thisMonthOrders.length,                         icon: <Clock        size={18}/>, accent: '#d97706', bg: '#fffbeb', border: '#fde68a' },
          { label: 'This Month Rev.',   value: `₹${thisMonthRevenue.toLocaleString('en-IN')}`, icon: <CheckCircle  size={18}/>, accent: '#059669', bg: '#ecfdf5', border: '#6ee7b7' },
        ].map(c => (
          <div key={c.label} style={{ background: c.bg, border: `1.5px solid ${c.border}`, borderRadius: 12, padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10, color: c.accent }}>
              {c.icon}
              <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', letterSpacing: '0.3px' }}>{c.label}</span>
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: c.accent, lineHeight: 1 }}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* ── Year tabs ────────────────────────────────────────────────────────── */}
      <div className="adm-card" style={{ padding: '18px 20px', marginBottom: 16 }}>
        <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>
          Year-wise Breakdown
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {yearStats.map(y => {
            const active = y.year === filterYear;
            return (
              <button
                key={y.year}
                onClick={() => setFilterYear(y.year)}
                style={{
                  background: active ? '#ff6b35' : '#f8fafc',
                  border: `1.5px solid ${active ? '#ff6b35' : '#e2e8f0'}`,
                  borderRadius: 10, padding: '10px 18px', cursor: 'pointer',
                  textAlign: 'left', transition: 'all 0.15s', minWidth: 130,
                }}
              >
                <div style={{ fontWeight: 900, fontSize: '1rem', color: active ? '#fff' : '#ff6b35' }}>{y.year}</div>
                <div style={{ fontSize: '0.75rem', color: active ? 'rgba(255,255,255,0.8)' : '#64748b', marginTop: 3 }}>{y.count} orders</div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: active ? '#fff' : '#0f172a', marginTop: 1 }}>₹{y.revenue.toLocaleString('en-IN')}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Monthly chart for selected year ──────────────────────────────────── */}
      <div className="adm-card" style={{ padding: '18px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
              Monthly Breakdown · {filterYear}
            </div>
            <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: 4 }}>
              <strong style={{ color: '#0f172a' }}>{selectedYearStat.count}</strong> orders &nbsp;·&nbsp;
              <strong style={{ color: '#ff6b35' }}>₹{selectedYearStat.revenue.toLocaleString('en-IN')}</strong>
            </div>
          </div>
        </div>

        {/* Bar chart */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 150, paddingBottom: 4 }}>
          {monthStats.map(m => {
            const pct = maxMonthRev > 0 ? (m.revenue / maxMonthRev) * 100 : 0;
            const isNow = m.idx === thisMonth && filterYear === curYear;
            const hasData = m.count > 0;
            return (
              <div key={m.month} title={hasData ? `${m.month}: ${m.count} orders · ₹${m.revenue.toLocaleString('en-IN')}` : m.month}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, flex: '1 0 0', minWidth: 0 }}>
                {hasData && (
                  <span style={{ fontSize: '0.6rem', fontWeight: 800, color: isNow ? '#ff6b35' : '#64748b' }}>{m.count}</span>
                )}
                <div style={{
                  width: '100%', borderRadius: '4px 4px 0 0',
                  background: !hasData ? '#f1f5f9' : isNow ? '#ff6b35' : '#fb923c',
                  height: `${Math.max(pct, hasData ? 8 : 2)}%`,
                  minHeight: hasData ? 8 : 2,
                  transition: 'height 0.3s ease',
                  boxShadow: isNow ? '0 2px 8px rgba(255,107,53,0.4)' : 'none',
                }} />
                <span style={{ fontSize: '0.62rem', fontWeight: 600, color: isNow ? '#ff6b35' : '#94a3b8', whiteSpace: 'nowrap' }}>{m.month}</span>
              </div>
            );
          })}
        </div>

        {/* Month detail chips */}
        {monthStats.some(m => m.count > 0) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 20, paddingTop: 16, borderTop: '1px solid #f1f5f9' }}>
            {monthStats.filter(m => m.count > 0).map(m => {
              const isNow = m.idx === thisMonth && filterYear === curYear;
              return (
                <div key={m.month} style={{
                  background: isNow ? '#fff5ef' : '#f8fafc',
                  border: `1px solid ${isNow ? '#fed7aa' : '#e2e8f0'}`,
                  borderRadius: 8, padding: '7px 13px',
                }}>
                  <div style={{ fontWeight: 800, color: isNow ? '#ff6b35' : '#0ea5e9', fontSize: '0.8rem' }}>{m.month}</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: 2 }}>{m.count} orders</div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>₹{m.revenue.toLocaleString('en-IN')}</div>
                </div>
              );
            })}
          </div>
        )}

        {selectedYearStat.count === 0 && (
          <div style={{ textAlign: 'center', padding: '32px 0', color: '#94a3b8', fontSize: '0.85rem' }}>
            No orders in {filterYear}
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   SAVINGS SCHEME — DASHBOARD  →  /admin/savings/dashboard
══════════════════════════════════════════════════════ */
export function AdminSavingsDashboard() {
  const [stats, setStats] = useState({ customers: 0, activeSchemes: 0, totalCollected: 0, pendingRedemptions: 0 });
  const [recentPayments, setRecentPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api('/scheme_customers?select=id&is_active=eq.true'),
      api('/savings_schemes?select=id&status=eq.active'),
      api('/scheme_payments?select=amount&status=eq.confirmed'),
      api('/scheme_redemptions?select=id&status=eq.pending'),
      api('/scheme_payments?select=amount,payment_month,payment_year,payment_method,created_at,scheme_customers(name,customer_id)&order=created_at.desc&limit=10'),
    ]).then(([cust, schemes, payments, pending, recent]) => {
      setStats({
        customers:          (cust || []).length,
        activeSchemes:      (schemes || []).length,
        totalCollected:     (payments || []).reduce((s, p) => s + parseFloat(p.amount || 0), 0),
        pendingRedemptions: (pending || []).length,
      });
      setRecentPayments(recent || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="adm-page-container" style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:300 }}>
      <RefreshCw size={28} className="spinning" color="#ff6b35" />
    </div>
  );

  const kpis = [
    { label: 'Active Customers',      value: stats.customers,          icon: <Users size={20}/>,        accent:'#7c3aed', bg:'#faf5ff', border:'#c4b5fd' },
    { label: 'Active Schemes',        value: stats.activeSchemes,      icon: <Star size={20}/>,         accent:'#ff6b35', bg:'#fff5ef', border:'#fed7aa' },
    { label: 'Total Collected',       value: `₹${stats.totalCollected.toLocaleString('en-IN')}`, icon: <TrendingUp size={20}/>, accent:'#16a34a', bg:'#f0fdf4', border:'#86efac' },
    { label: 'Pending Redemptions',   value: stats.pendingRedemptions, icon: <Clock size={20}/>,        accent:'#d97706', bg:'#fffbeb', border:'#fde68a' },
  ];

  return (
    <div className="adm-page-container">
      <div style={{ marginBottom:24 }}>
        <h1 style={{ fontSize:'1.4rem', fontWeight:900, color:'#0f172a', display:'flex', alignItems:'center', gap:8, margin:0 }}>
          <Star size={22} color="#ff6b35" /> Savings Scheme Dashboard
        </h1>
        <p style={{ fontSize:'0.82rem', color:'#94a3b8', marginTop:4, margin:0 }}>சீட்டு திட்டம் — Monthly savings overview</p>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))', gap:12, marginBottom:20 }}>
        {kpis.map(c => (
          <div key={c.label} style={{ background:c.bg, border:`1.5px solid ${c.border}`, borderRadius:12, padding:'14px 16px' }}>
            <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:10, color:c.accent }}>{c.icon}
              <span style={{ fontSize:'0.7rem', fontWeight:700, color:'#64748b', letterSpacing:'0.3px' }}>{c.label}</span>
            </div>
            <div style={{ fontSize:'1.25rem', fontWeight:900, color:c.accent, lineHeight:1 }}>{c.value}</div>
          </div>
        ))}
      </div>

      <div className="adm-card" style={{ padding:'18px 20px' }}>
        <div style={{ fontSize:'0.72rem', fontWeight:800, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'0.8px', marginBottom:14 }}>
          Recent Payments
        </div>
        {recentPayments.length === 0 ? (
          <div style={{ textAlign:'center', padding:'24px 0', color:'#94a3b8', fontSize:'0.85rem' }}>No payments recorded yet</div>
        ) : (
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'0.82rem' }}>
            <thead>
              <tr style={{ borderBottom:'2px solid #f1f5f9' }}>
                {['Customer','Month','Amount','Method','Date'].map(h => (
                  <th key={h} style={{ textAlign:'left', padding:'6px 10px', fontWeight:700, color:'#64748b', fontSize:'0.72rem', textTransform:'uppercase' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recentPayments.map((p, i) => (
                <tr key={i} style={{ borderBottom:'1px solid #f8fafc' }}>
                  <td style={{ padding:'8px 10px', fontWeight:600, color:'#0f172a' }}>{p.scheme_customers?.name || '—'}</td>
                  <td style={{ padding:'8px 10px', color:'#475569' }}>{SCHEME_MONTHS[p.payment_month-1]} {p.payment_year}</td>
                  <td style={{ padding:'8px 10px', fontWeight:700, color:'#ff6b35' }}>₹{parseFloat(p.amount).toLocaleString('en-IN')}</td>
                  <td style={{ padding:'8px 10px' }}><span className={`scheme-badge-active`} style={{ padding:'2px 8px', borderRadius:6, fontSize:'0.7rem', fontWeight:700 }}>{p.payment_method}</span></td>
                  <td style={{ padding:'8px 10px', color:'#94a3b8', fontSize:'0.75rem' }}>{new Date(p.created_at).toLocaleDateString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   SAVINGS SCHEME — ALL CUSTOMERS  →  /admin/savings/customers
══════════════════════════════════════════════════════ */
export function AdminSchemeCustomers() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [schemes, setSchemes]         = useState([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null); // { id, name, customer_id }
  const [deleting, setDeleting]       = useState(false);

  const loadAll = () => Promise.all([
    api('/scheme_customers?order=created_at.desc'),
    api('/savings_schemes?select=id,customer_id,scheme_year,monthly_amount,bonus_amount,duration_months,status'),
  ]).then(([c, s]) => {
    setCustomers(c || []);
    setSchemes(s || []);
  }).catch(console.error).finally(() => setLoading(false));

  useEffect(() => { loadAll(); }, []);

  const toggleActive = async (c) => {
    await api(`/scheme_customers?id=eq.${c.id}`, { method:'PATCH', body: JSON.stringify({ is_active: !c.is_active }) });
    setCustomers(prev => prev.map(x => x.id === c.id ? { ...x, is_active: !x.is_active } : x));
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const custSchemes = schemes.filter(s => s.customer_id === deleteTarget.id);
      const allCoupons  = await api(`/scheme_coupons?customer_id=eq.${deleteTarget.id}`);
      for (const sch of custSchemes) {
        const coup = (allCoupons || []).find(c => c.scheme_id === sch.id);
        if (coup) await api(`/scheme_redemptions?coupon_id=eq.${coup.id}`, { method: 'DELETE' });
        await api(`/scheme_payments?scheme_id=eq.${sch.id}`, { method: 'DELETE' });
      }
      await api(`/scheme_coupons?customer_id=eq.${deleteTarget.id}`, { method: 'DELETE' });
      await api(`/savings_schemes?customer_id=eq.${deleteTarget.id}`, { method: 'DELETE' });
      await api(`/scheme_customers?id=eq.${deleteTarget.id}`, { method: 'DELETE' });
      toast.success(`${deleteTarget.name} deleted.`);
      setDeleteTarget(null);
      loadAll();
    } catch (e) {
      toast.error(e.message || 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = customers.filter(c => {
    const q = search.toLowerCase();
    return !q || c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.customer_id.toLowerCase().includes(q);
  });

  if (loading) return (
    <div className="adm-page-container" style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:300 }}>
      <RefreshCw size={28} className="spinning" color="#ff6b35" />
    </div>
  );

  return (
    <div className="adm-page-container">
      <div className="adm-page-header" style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:12, marginBottom:20 }}>
        <div>
          <h1 className="adm-title" style={{ display:'flex', alignItems:'center', gap:8 }}><Users color="#ff6b35" /> Scheme Customers</h1>
          <p className="adm-sub">{customers.length} enrolled customers</p>
        </div>
        <button className="adm-btn adm-btn-primary" onClick={() => navigate('/admin/savings/customers/new')}>
          <Plus size={16} /> Create Customer
        </button>
      </div>

      <div style={{ marginBottom:16 }}>
        <input className="adm-form-input" placeholder="Search by name, phone, ID…" value={search} onChange={e => setSearch(e.target.value)} style={{ maxWidth:360 }} />
      </div>

      <div className="adm-card" style={{ overflowX:'auto' }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign:'center', padding:'40px 0', color:'#94a3b8' }}>No customers found</div>
        ) : (
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'0.83rem' }}>
            <thead>
              <tr style={{ borderBottom:'2px solid #f1f5f9' }}>
                {['ID','Name','Phone','Email','Schemes','Status','Actions'].map(h => (
                  <th key={h} style={{ textAlign:'left', padding:'8px 12px', fontWeight:700, color:'#64748b', fontSize:'0.72rem', textTransform:'uppercase', whiteSpace:'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => {
                const mySchemes = schemes.filter(s => s.customer_id === c.id);
                const activeScheme = mySchemes.find(s => s.status === 'active');
                return (
                  <tr key={c.id} style={{ borderBottom:'1px solid #f8fafc' }}>
                    <td style={{ padding:'10px 12px' }}><span className="scheme-coupon-code" style={{ fontSize:'11px' }}>{c.customer_id}</span></td>
                    <td style={{ padding:'10px 12px', fontWeight:700, color:'#0f172a' }}>{c.name}</td>
                    <td style={{ padding:'10px 12px', color:'#475569' }}>{c.phone}</td>
                    <td style={{ padding:'10px 12px', color:'#94a3b8', fontSize:'0.78rem' }}>{c.email || '—'}</td>
                    <td style={{ padding:'10px 12px' }}>
                      {mySchemes.length > 0 ? (
                        <span style={{ fontSize:'0.75rem', color:'#ff6b35', fontWeight:700 }}>
                          {mySchemes.length} scheme{mySchemes.length > 1 ? 's' : ''}
                          {activeScheme && <span style={{ color:'#16a34a', marginLeft:4 }}>({activeScheme.scheme_year} active)</span>}
                        </span>
                      ) : <span style={{ color:'#94a3b8', fontSize:'0.75rem' }}>None</span>}
                    </td>
                    <td style={{ padding:'10px 12px' }}>
                      <span className={c.is_active ? 'scheme-badge-active' : 'scheme-badge-cancelled'} style={{ padding:'3px 10px', borderRadius:20, fontSize:'0.72rem', fontWeight:700 }}>
                        {c.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ padding:'10px 12px' }}>
                      <div style={{ display:'flex', gap:6 }}>
                        <button className="adm-btn adm-btn-sm adm-btn-primary" onClick={() => navigate(`/admin/savings/customers/${c.id}`)}>
                          <Eye size={12} /> View
                        </button>
                        <button className="adm-btn adm-btn-sm adm-btn-secondary" onClick={() => navigate(`/admin/savings/customers/new?edit=${c.id}`)}>
                          <Edit2 size={12} />
                        </button>
                        <button className="adm-btn adm-btn-sm adm-btn-secondary" style={{ color: c.is_active ? '#dc2626' : '#16a34a' }} onClick={() => toggleActive(c)}>
                          {c.is_active ? <ToggleRight size={14}/> : <ToggleLeft size={14}/>}
                        </button>
                        <button className="adm-btn adm-btn-sm adm-btn-secondary" style={{ color: '#dc2626', borderColor: '#fecaca' }} onClick={() => setDeleteTarget({ id: c.id, name: c.name, customer_id: c.customer_id })}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', zIndex:9999, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#fff', borderRadius:16, padding:'28px', width:'100%', maxWidth:400, boxShadow:'0 20px 60px rgba(0,0,0,0.25)' }}>
            <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16 }}>
              <div style={{ width:44, height:44, borderRadius:'50%', background:'#fef2f2', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                <Trash2 size={22} color="#dc2626" />
              </div>
              <div>
                <div style={{ fontWeight:900, fontSize:'1rem', color:'#0f172a' }}>Delete Customer</div>
                <div style={{ fontSize:'0.8rem', color:'#94a3b8', marginTop:2 }}>This action cannot be undone</div>
              </div>
            </div>
            <div style={{ background:'#fef2f2', border:'1px solid #fecaca', borderRadius:10, padding:'12px 16px', marginBottom:20, fontSize:'0.85rem', color:'#7f1d1d', lineHeight:1.6 }}>
              You are about to permanently delete <b>{deleteTarget.name}</b> ({deleteTarget.customer_id}) along with all their schemes, payments, coupons, and redemptions.
            </div>
            <div style={{ display:'flex', gap:10 }}>
              <button
                className="adm-btn"
                disabled={deleting}
                onClick={handleDelete}
                style={{ flex:1, background:'#dc2626', color:'#fff', border:'none', display:'flex', alignItems:'center', justifyContent:'center', gap:6, fontWeight:700 }}
              >
                {deleting ? <RefreshCw size={14} className="spinning"/> : <Trash2 size={14}/>}
                {deleting ? 'Deleting…' : 'Yes, Delete'}
              </button>
              <button className="adm-btn adm-btn-secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   SAVINGS SCHEME — CREATE / EDIT CUSTOMER  →  /admin/savings/customers/new
══════════════════════════════════════════════════════ */
export function AdminCreateCustomer() {
  const navigate = useNavigate();
  const [searchParams] = useState(() => new URLSearchParams(window.location.search));
  const editId = searchParams.get('edit');
  const isEdit = !!editId;

  const [form, setForm]       = useState({ name:'', email:'', phone:'', address:'' });
  const [schemeForm, setSchemeForm] = useState({ scheme_year: new Date().getFullYear() + 1, monthly_amount:'1000', duration_months:'9', bonus_amount:'1000' });
  const [saving, setSaving]   = useState(false);
  const [err, setErr]         = useState('');
  const [loading, setLoading] = useState(isEdit);

  useEffect(() => {
    if (!isEdit) return;
    api(`/scheme_customers?id=eq.${editId}`)
      .then(r => { if (r?.[0]) setForm({ name:r[0].name, email:r[0].email||'', phone:r[0].phone, address:r[0].address||'' }); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [editId, isEdit]);

  const totalValue = parseFloat(schemeForm.monthly_amount||0) * parseInt(schemeForm.duration_months||0) + parseFloat(schemeForm.bonus_amount||0);
  const contribution = parseFloat(schemeForm.monthly_amount||0) * parseInt(schemeForm.duration_months||0);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) { setErr('Name and phone are required.'); return; }
    if (!form.email.trim()) { setErr('Email is required.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { setErr('Enter a valid email address.'); return; }
    if (!/^\d{10}$/.test(form.phone.trim())) { setErr('Enter a valid 10-digit phone number.'); return; }
    setSaving(true); setErr('');

    try {
      if (isEdit) {
        await api(`/scheme_customers?id=eq.${editId}`, { method:'PATCH', body: JSON.stringify({ name:form.name.trim(), email:form.email.trim()||null, phone:form.phone.trim(), address:form.address.trim()||null }) });
        toast.success('Customer updated!');
        navigate('/admin/savings/customers');
        return;
      }

      // Step 1: Create customer (trigger auto-fills customer_id)
      const newCust = await api('/scheme_customers', {
        method: 'POST',
        body: JSON.stringify({ name:form.name.trim(), email:form.email.trim()||null, phone:form.phone.trim(), address:form.address.trim()||null, customer_id:'' }),
      });
      const cust = Array.isArray(newCust) ? newCust[0] : newCust;

      // Step 2: Create savings scheme
      const newScheme = await api('/savings_schemes', {
        method: 'POST',
        body: JSON.stringify({ customer_id:cust.id, scheme_year:parseInt(schemeForm.scheme_year), monthly_amount:parseFloat(schemeForm.monthly_amount), duration_months:parseInt(schemeForm.duration_months), bonus_amount:parseFloat(schemeForm.bonus_amount) }),
      });
      const scheme = Array.isArray(newScheme) ? newScheme[0] : newScheme;

      // Step 3: Generate unique coupon code (retry up to 3x on collision)
      let couponCreated = false;
      for (let attempt = 0; attempt < 3 && !couponCreated; attempt++) {
        const code = generateCouponCode(schemeForm.scheme_year);
        try {
          await api('/scheme_coupons', {
            method: 'POST',
            body: JSON.stringify({ scheme_id:scheme.id, customer_id:cust.id, coupon_code:code }),
          });
          couponCreated = true;
          toast.success(`Customer created! Coupon: ${code}`);
        } catch {}
      }
      if (!couponCreated) throw new Error('Could not generate unique coupon code. Please try again.');
      navigate('/admin/savings/customers');
    } catch (e) {
      setErr(e.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="adm-page-container" style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:300 }}>
      <RefreshCw size={28} className="spinning" color="#ff6b35" />
    </div>
  );

  return (
    <div className="adm-page-container">
      <div style={{ marginBottom:24 }}>
        <h1 className="adm-title" style={{ display:'flex', alignItems:'center', gap:8 }}>
          <Users color="#ff6b35" /> {isEdit ? 'Edit Customer' : 'Create New Customer'}
        </h1>
        <p className="adm-sub">{isEdit ? 'Update customer details' : 'Register a new savings scheme customer'}</p>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(320px,1fr))', gap:20, maxWidth:900 }}>
        {/* Customer details */}
        <div className="adm-card" style={{ padding:'20px 24px' }}>
          <div style={{ fontSize:'0.75rem', fontWeight:800, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'0.8px', marginBottom:16 }}>Customer Details</div>
          <form onSubmit={handleSave} className="flex flex-col gap-3">
            <div>
              <label className="adm-form-label">Full Name *</label>
              <input className="adm-form-input" value={form.name} onChange={e => setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Ravi Kumar" />
            </div>
            <div>
              <label className="adm-form-label">Phone *</label>
              <input className="adm-form-input" value={form.phone} onChange={e => setForm(f=>({...f,phone:e.target.value}))} placeholder="10-digit mobile number" maxLength={10} />
            </div>
            <div>
              <label className="adm-form-label">Email *</label>
              <input className="adm-form-input" value={form.email} onChange={e => setForm(f=>({...f,email:e.target.value}))} placeholder="e.g. customer@gmail.com" />
            </div>
            <div>
              <label className="adm-form-label">Address</label>
              <textarea className="adm-form-input" value={form.address} onChange={e => setForm(f=>({...f,address:e.target.value}))} rows={2} placeholder="optional" />
            </div>
            {err && <div style={{ color:'#dc2626', fontSize:'0.8rem', background:'#fef2f2', border:'1px solid #fecaca', borderRadius:8, padding:'8px 12px' }}>{err}</div>}
            <div style={{ display:'flex', gap:10, marginTop:4 }}>
              <button type="submit" className="adm-btn adm-btn-primary" disabled={saving}>
                {saving ? <RefreshCw size={14} className="spinning"/> : <Save size={14}/>}
                {saving ? 'Saving…' : isEdit ? 'Update Customer' : 'Create & Generate Coupon'}
              </button>
              <button type="button" className="adm-btn adm-btn-secondary" onClick={() => navigate('/admin/savings/customers')}>Cancel</button>
            </div>
          </form>
        </div>

        {/* Scheme setup (only on create) */}
        {!isEdit && (
          <div className="adm-card" style={{ padding:'20px 24px' }}>
            <div style={{ fontSize:'0.75rem', fontWeight:800, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'0.8px', marginBottom:16 }}>Scheme Setup</div>
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              <div>
                <label className="adm-form-label">Scheme Year</label>
                <input type="number" className="adm-form-input" value={schemeForm.scheme_year} onChange={e => setSchemeForm(f=>({...f,scheme_year:e.target.value}))} min={2024} max={2050} />
              </div>
              <div>
                <label className="adm-form-label">Monthly Installment (₹)</label>
                <input type="number" className="adm-form-input" value={schemeForm.monthly_amount} onChange={e => setSchemeForm(f=>({...f,monthly_amount:e.target.value}))} min={100} />
              </div>
              <div>
                <label className="adm-form-label">Payment Duration (months)</label>
                <input type="number" className="adm-form-input" value={schemeForm.duration_months} onChange={e => setSchemeForm(f=>({...f,duration_months:e.target.value}))} min={1} max={12} />
              </div>
              <div>
                <label className="adm-form-label">Bonus Amount (₹)</label>
                <input type="number" className="adm-form-input" value={schemeForm.bonus_amount} onChange={e => setSchemeForm(f=>({...f,bonus_amount:e.target.value}))} min={0} />
              </div>
              {/* Preview card */}
              <div style={{ background:'linear-gradient(135deg,#fff7ed,#fff)', border:'1.5px solid #fed7aa', borderRadius:12, padding:'14px 18px', marginTop:4 }}>
                <div style={{ fontSize:'0.7rem', fontWeight:800, color:'#9a3412', textTransform:'uppercase', letterSpacing:'0.8px', marginBottom:10 }}>Scheme Preview</div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                  {[
                    { label:'Monthly', val:`₹${parseFloat(schemeForm.monthly_amount||0).toLocaleString('en-IN')}` },
                    { label:'Duration', val:`${schemeForm.duration_months} months` },
                    { label:'Contribution', val:`₹${contribution.toLocaleString('en-IN')}` },
                    { label:'Bonus', val:`₹${parseFloat(schemeForm.bonus_amount||0).toLocaleString('en-IN')}` },
                  ].map(r => (
                    <div key={r.label}>
                      <div style={{ fontSize:'0.68rem', color:'#9a3412', fontWeight:600 }}>{r.label}</div>
                      <div style={{ fontSize:'0.9rem', fontWeight:800, color:'#0f172a' }}>{r.val}</div>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop:12, paddingTop:10, borderTop:'1px solid #fed7aa', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <span style={{ fontSize:'0.75rem', fontWeight:700, color:'#9a3412' }}>Total Scheme Value</span>
                  <span style={{ fontSize:'1.3rem', fontWeight:900, color:'#ff6b35' }}>₹{totalValue.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   CUSTOM DATE PICKER  (shared by payment modals)
══════════════════════════════════════════════════════ */
function DatePicker({ value, onChange, label }) {
  // value: 'YYYY-MM-DD' string or ''
  const today = new Date();
  const parsed   = value ? new Date(value + 'T00:00:00') : today;
  const [viewY, setViewY] = useState(parsed.getFullYear());
  const [viewM, setViewM] = useState(parsed.getMonth()); // 0-based
  const [mode,  setMode]  = useState('day'); // 'day' | 'month' | 'year'
  const [open,  setOpen]  = useState(false);
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selectedDate = value ? new Date(value + 'T00:00:00') : null;

  const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
  const firstDay    = (y, m) => new Date(y, m, 1).getDay(); // 0=Sun

  const selectDay = (d) => {
    const mm = String(viewM + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    onChange(`${viewY}-${mm}-${dd}`);
    setOpen(false);
  };

  const prevMonth = () => { if (viewM === 0) { setViewM(11); setViewY(y => y - 1); } else setViewM(m => m - 1); };
  const nextMonth = () => { if (viewM === 11) { setViewM(0);  setViewY(y => y + 1); } else setViewM(m => m + 1); };

  const displayValue = selectedDate
    ? selectedDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : 'Select date';

  const shortMonths = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const days = ['Su','Mo','Tu','We','Th','Fr','Sa'];

  const yearStart = Math.floor(viewY / 12) * 12;

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      {label && <label className="adm-form-label">{label}</label>}
      <button
        type="button"
        onClick={() => { setMode('day'); setOpen(o => !o); }}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '9px 12px', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 10,
          fontSize: '0.85rem', color: selectedDate ? '#0f172a' : '#94a3b8', cursor: 'pointer',
          fontWeight: selectedDate ? 600 : 400,
        }}
      >
        <span>{displayValue}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
      </button>

      {open && (
        <div style={{
          position: 'absolute', zIndex: 10000, top: 'calc(100% + 6px)', left: 0,
          background: '#fff', borderRadius: 14, boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
          border: '1px solid #e2e8f0', padding: 16, minWidth: 280, userSelect: 'none',
        }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            {mode === 'day' && (
              <button type="button" onClick={prevMonth} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: '2px 6px', borderRadius: 6, fontSize: 16 }}>‹</button>
            )}
            {mode === 'year' && (
              <button type="button" onClick={() => setViewY(y => y - 12)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: '2px 6px', borderRadius: 6, fontSize: 16 }}>‹</button>
            )}
            {mode !== 'day' && mode !== 'year' && <span />}

            <div style={{ display: 'flex', gap: 6 }}>
              {mode === 'day' && (
                <>
                  <button type="button" onClick={() => setMode('month')} style={{ background: '#f1f5f9', border: 'none', cursor: 'pointer', borderRadius: 7, padding: '4px 10px', fontWeight: 700, fontSize: '0.82rem', color: '#0f172a' }}>
                    {shortMonths[viewM]}
                  </button>
                  <button type="button" onClick={() => setMode('year')} style={{ background: '#f1f5f9', border: 'none', cursor: 'pointer', borderRadius: 7, padding: '4px 10px', fontWeight: 700, fontSize: '0.82rem', color: '#0f172a' }}>
                    {viewY}
                  </button>
                </>
              )}
              {mode === 'month' && (
                <button type="button" onClick={() => setMode('year')} style={{ background: '#f1f5f9', border: 'none', cursor: 'pointer', borderRadius: 7, padding: '4px 10px', fontWeight: 700, fontSize: '0.82rem', color: '#0f172a' }}>
                  {viewY}
                </button>
              )}
              {mode === 'year' && (
                <span style={{ fontWeight: 700, fontSize: '0.82rem', color: '#0f172a', padding: '4px 10px' }}>{yearStart} – {yearStart + 11}</span>
              )}
            </div>

            {mode === 'day' && (
              <button type="button" onClick={nextMonth} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: '2px 6px', borderRadius: 6, fontSize: 16 }}>›</button>
            )}
            {mode === 'year' && (
              <button type="button" onClick={() => setViewY(y => y + 12)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: '2px 6px', borderRadius: 6, fontSize: 16 }}>›</button>
            )}
            {mode === 'month' && <span />}
          </div>

          {/* Day grid */}
          {mode === 'day' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, marginBottom: 4 }}>
                {days.map(d => (
                  <div key={d} style={{ textAlign: 'center', fontSize: '0.68rem', fontWeight: 700, color: '#94a3b8', padding: '2px 0' }}>{d}</div>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2 }}>
                {Array.from({ length: firstDay(viewY, viewM) }).map((_, i) => <div key={`e${i}`} />)}
                {Array.from({ length: daysInMonth(viewY, viewM) }, (_, i) => i + 1).map(d => {
                  const mm = String(viewM + 1).padStart(2, '0');
                  const dd = String(d).padStart(2, '0');
                  const dateStr = `${viewY}-${mm}-${dd}`;
                  const isSelected = value === dateStr;
                  const isToday = dateStr === today.toISOString().slice(0, 10);
                  return (
                    <button key={d} type="button" onClick={() => selectDay(d)} style={{
                      textAlign: 'center', padding: '5px 2px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: '0.8rem', fontWeight: isSelected ? 800 : 400,
                      background: isSelected ? '#ff6b35' : isToday ? '#fff7ed' : 'transparent',
                      color: isSelected ? '#fff' : isToday ? '#ff6b35' : '#0f172a',
                    }}>{d}</button>
                  );
                })}
              </div>
            </>
          )}

          {/* Month grid */}
          {mode === 'month' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6 }}>
              {shortMonths.map((m, i) => (
                <button key={i} type="button" onClick={() => { setViewM(i); setMode('day'); }} style={{
                  padding: '8px 4px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 700,
                  background: i === viewM ? '#ff6b35' : '#f8fafc',
                  color: i === viewM ? '#fff' : '#0f172a',
                }}>{m}</button>
              ))}
            </div>
          )}

          {/* Year grid */}
          {mode === 'year' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6 }}>
              {Array.from({ length: 12 }, (_, i) => yearStart + i).map(y => (
                <button key={y} type="button" onClick={() => { setViewY(y); setMode('month'); }} style={{
                  padding: '8px 4px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700,
                  background: y === viewY ? '#ff6b35' : '#f8fafc',
                  color: y === viewY ? '#fff' : '#0f172a',
                }}>{y}</button>
              ))}
            </div>
          )}

          {/* Clear */}
          {value && (
            <button type="button" onClick={() => { onChange(''); setOpen(false); }} style={{
              marginTop: 10, width: '100%', background: 'none', border: 'none', cursor: 'pointer',
              fontSize: '0.75rem', color: '#94a3b8', textAlign: 'center', padding: '4px 0',
            }}>Clear date</button>
          )}
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   SAVINGS SCHEME — MONTHLY COLLECTIONS  →  /admin/savings/collections
══════════════════════════════════════════════════════ */
export function AdminMonthlyCollections() {
  const [payments, setPayments]   = useState([]);
  const [customers, setCustomers] = useState([]);
  const [schemes, setSchemes]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving]       = useState(false);
  const [err, setErr]             = useState('');
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());

  const [pForm, setPForm] = useState({
    customer_id:'', scheme_id:'', payment_month: new Date().getMonth()+1,
    payment_year: new Date().getFullYear(), amount:'', payment_method:'Cash', transaction_ref:'',
    payment_date: new Date().toISOString().slice(0,10),
  });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [p, c, s] = await Promise.all([
        api('/scheme_payments?select=*,scheme_customers(name,customer_id)&order=created_at.desc'),
        api('/scheme_customers?is_active=eq.true&order=name.asc'),
        api('/savings_schemes?status=eq.active'),
      ]);
      setPayments(p || []);
      setCustomers(c || []);
      setSchemes(s || []);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const selectedCustomerScheme = schemes.find(s => s.customer_id === pForm.customer_id);

  const openModal = () => {
    setPForm({ customer_id:'', scheme_id:'', payment_month: new Date().getMonth()+1, payment_year: new Date().getFullYear(), amount:'', payment_method:'Cash', transaction_ref:'', payment_date: new Date().toISOString().slice(0,10) });
    setErr('');
    setShowModal(true);
  };

  const handleRecord = async (e) => {
    e.preventDefault();
    if (!pForm.customer_id || !pForm.amount) { setErr('Select a customer and enter amount.'); return; }
    const scheme = schemes.find(s => s.customer_id === pForm.customer_id);
    if (!scheme) { setErr('No active scheme found for this customer.'); return; }
    const cust = customers.find(c => c.id === pForm.customer_id);
    setSaving(true); setErr('');
    try {
      await api('/scheme_payments', {
        method:'POST',
        body: JSON.stringify({
          scheme_id: scheme.id, customer_id: pForm.customer_id,
          payment_month: parseInt(pForm.payment_month), payment_year: parseInt(pForm.payment_year),
          amount: parseFloat(pForm.amount), payment_method: pForm.payment_method,
          transaction_ref: pForm.transaction_ref || null, status:'confirmed',
          payment_date: pForm.payment_date || new Date().toISOString().slice(0,10),
        }),
      });
      // Check if scheme is now complete
      const paid = await api(`/scheme_payments?scheme_id=eq.${scheme.id}&status=eq.confirmed`);
      const isComplete = (paid||[]).length >= scheme.duration_months;
      if (isComplete) {
        await api(`/savings_schemes?id=eq.${scheme.id}`, { method:'PATCH', body: JSON.stringify({ status:'completed' }) });
        toast.success('🎉 Scheme completed! All payments received.');
      } else {
        toast.success('Payment recorded!');
      }
      // Send invoice email (fire & forget)
      if (cust?.email) {
        const totalPaid  = (paid||[]).reduce((s, p) => s + parseFloat(p.amount||0), 0);
        const paidCount  = (paid||[]).length;
        const receiptNo  = `${pForm.payment_year}${String(paidCount).padStart(4, '0')}`;
        fetch('https://zjjlqewqzhnyfhjqsbwu.supabase.co/functions/v1/send-payment-invoice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerEmail:  cust.email,
            customerName:   cust.name,
            customerId:     cust.customer_id,
            phone:          cust.phone || '',
            city:           cust.address || '',
            paymentMonth:   parseInt(pForm.payment_month),
            paymentYear:    parseInt(pForm.payment_year),
            amount:         parseFloat(pForm.amount),
            paymentMethod:  pForm.payment_method,
            transactionRef: pForm.transaction_ref || null,
            paymentDate:    pForm.payment_date || new Date().toISOString().slice(0,10),
            totalPaid,
            paidMonths:     paidCount,
            totalMonths:    scheme.duration_months,
            monthlyAmount:  scheme.monthly_amount,
            bonusAmount:    scheme.bonus_amount || 0,
            schemeYear:     scheme.scheme_year,
            receiptNo,
          }),
        }).catch(() => {});
      }
      setShowModal(false);
      fetchAll();
    } catch(e) {
      setErr(e.message?.includes('unique') ? 'Payment for this month already recorded.' : (e.message || 'Failed to save.'));
    } finally { setSaving(false); }
  };

  const filteredPayments = payments.filter(p => p.payment_year === filterYear);
  const years = [...new Set([new Date().getFullYear(), ...payments.map(p => p.payment_year)])].sort((a,b) => b-a);

  if (loading) return (
    <div className="adm-page-container" style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:300 }}>
      <RefreshCw size={28} className="spinning" color="#ff6b35" />
    </div>
  );

  const methodColor = { Cash:'#065f46', UPI:'#1e40af', Bank:'#5b21b6' };
  const methodBg    = { Cash:'#ecfdf5', UPI:'#eff6ff', Bank:'#f5f3ff' };

  return (
    <div className="adm-page-container">
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:12, marginBottom:20 }}>
        <div>
          <h1 className="adm-title" style={{ display:'flex', alignItems:'center', gap:8 }}><CheckCircle color="#ff6b35" /> Monthly Collections</h1>
          <p className="adm-sub">{filteredPayments.length} payments in {filterYear}</p>
        </div>
        <button className="adm-btn adm-btn-primary" onClick={openModal}><Plus size={16}/> Record Payment</button>
      </div>

      <div style={{ display:'flex', gap:10, marginBottom:16 }}>
        <CustomSelect value={filterYear} onChange={v => setFilterYear(Number(v))} options={years.map(y => ({ value:y, label:String(y) }))} minWidth={120} />
      </div>

      <div className="adm-card" style={{ overflowX:'auto' }}>
        {filteredPayments.length === 0 ? (
          <div style={{ textAlign:'center', padding:'40px 0', color:'#94a3b8' }}>No payments for {filterYear}</div>
        ) : (
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'0.82rem' }}>
            <thead>
              <tr style={{ borderBottom:'2px solid #f1f5f9' }}>
                {['Customer','Month','Amount','Method','Ref','Status','Date'].map(h => (
                  <th key={h} style={{ textAlign:'left', padding:'8px 12px', fontWeight:700, color:'#64748b', fontSize:'0.72rem', textTransform:'uppercase', whiteSpace:'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map(p => (
                <tr key={p.id} style={{ borderBottom:'1px solid #f8fafc' }}>
                  <td style={{ padding:'9px 12px', fontWeight:700, color:'#0f172a' }}>{p.scheme_customers?.name || '—'}</td>
                  <td style={{ padding:'9px 12px', color:'#475569' }}>{SCHEME_MONTHS[p.payment_month-1]}</td>
                  <td style={{ padding:'9px 12px', fontWeight:800, color:'#ff6b35' }}>₹{parseFloat(p.amount).toLocaleString('en-IN')}</td>
                  <td style={{ padding:'9px 12px' }}>
                    <span style={{ background: methodBg[p.payment_method]||'#f8fafc', color: methodColor[p.payment_method]||'#0f172a', padding:'2px 10px', borderRadius:20, fontSize:'0.72rem', fontWeight:700 }}>
                      {p.payment_method}
                    </span>
                  </td>
                  <td style={{ padding:'9px 12px', color:'#94a3b8', fontSize:'0.75rem' }}>{p.transaction_ref || '—'}</td>
                  <td style={{ padding:'9px 12px' }}>
                    <span className={p.status === 'confirmed' ? 'scheme-badge-active' : 'scheme-badge-pending'} style={{ padding:'2px 10px', borderRadius:20, fontSize:'0.72rem', fontWeight:700 }}>
                      {p.status}
                    </span>
                  </td>
                  <td style={{ padding:'9px 12px', color:'#94a3b8', fontSize:'0.75rem' }}>{new Date(p.created_at).toLocaleDateString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Record Payment Modal */}
      {showModal && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', zIndex:9999, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#fff', borderRadius:16, padding:'28px 28px', width:'100%', maxWidth:460, maxHeight:'90vh', overflowY:'auto', boxShadow:'0 20px 60px rgba(0,0,0,0.25)' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
              <div style={{ fontSize:'1.1rem', fontWeight:900, color:'#0f172a' }}>Record Payment</div>
              <button onClick={() => setShowModal(false)} style={{ background:'none', border:'none', cursor:'pointer', color:'#94a3b8' }}><X size={20}/></button>
            </div>
            <form onSubmit={handleRecord} style={{ display:'flex', flexDirection:'column', gap:14 }}>
              <div>
                <label className="adm-form-label">Customer *</label>
                <select className="adm-form-input" value={pForm.customer_id} onChange={e => {
                  const sc = schemes.find(s => s.customer_id === e.target.value);
                  setPForm(f => ({ ...f, customer_id:e.target.value, amount: sc ? String(sc.monthly_amount) : f.amount }));
                }}>
                  <option value="">— Select customer —</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.customer_id})</option>)}
                </select>
              </div>
              <DatePicker label="Payment Date *" value={pForm.payment_date} onChange={v => {
                const d = v ? new Date(v + 'T00:00:00') : null;
                setPForm(f=>({...f, payment_date:v, payment_month: d ? d.getMonth()+1 : f.payment_month, payment_year: d ? d.getFullYear() : f.payment_year }));
              }} />
              {selectedCustomerScheme && (
                <div style={{ background:'#fff7ed', border:'1px solid #fed7aa', borderRadius:8, padding:'10px 14px', fontSize:'0.78rem', color:'#9a3412' }}>
                  Scheme {selectedCustomerScheme.scheme_year} · ₹{selectedCustomerScheme.monthly_amount}/mo · {selectedCustomerScheme.duration_months} months
                </div>
              )}
              <div>
                <label className="adm-form-label">Amount (₹) *</label>
                <input type="number" className="adm-form-input" value={pForm.amount} onChange={e => setPForm(f=>({...f,amount:e.target.value}))} min={1} />
              </div>
              <div>
                <label className="adm-form-label">Payment Method *</label>
                <select className="adm-form-input" value={pForm.payment_method} onChange={e => setPForm(f=>({...f,payment_method:e.target.value}))}>
                  {['Cash','UPI','Bank'].map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="adm-form-label">UPI ID (optional)</label>
                <input className="adm-form-input" value={pForm.transaction_ref} onChange={e => setPForm(f=>({...f,transaction_ref:e.target.value}))} placeholder="e.g. 9876543210@upi" />
              </div>
              {err && <div style={{ color:'#dc2626', fontSize:'0.8rem', background:'#fef2f2', border:'1px solid #fecaca', borderRadius:8, padding:'8px 12px' }}>{err}</div>}
              <div style={{ display:'flex', gap:10 }}>
                <button type="submit" className="adm-btn adm-btn-primary" disabled={saving} style={{ flex:1 }}>
                  {saving ? <RefreshCw size={14} className="spinning"/> : <Save size={14}/>} {saving ? 'Saving…' : 'Record Payment'}
                </button>
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   SAVINGS SCHEME — COUPON MANAGEMENT  →  /admin/savings/coupons
══════════════════════════════════════════════════════ */
export function AdminCouponManagement() {
  const [coupons, setCoupons]           = useState([]);
  const [payments, setPayments]         = useState([]);
  const [redemptions, setRedemptions]   = useState([]);
  const [loading, setLoading]           = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [c, p, r] = await Promise.all([
        api('/scheme_coupons?select=*,scheme_customers(name,customer_id),savings_schemes(scheme_year,monthly_amount,duration_months,bonus_amount,status)&order=created_at.desc'),
        api('/scheme_payments?select=scheme_id,amount&status=eq.confirmed'),
        api('/scheme_redemptions?select=*,scheme_customers(name,customer_id)&order=redeemed_at.desc'),
      ]);
      setCoupons(c || []);
      setPayments(p || []);
      setRedemptions(r || []);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const toggleCoupon = async (c) => {
    await api(`/scheme_coupons?id=eq.${c.id}`, { method:'PATCH', body: JSON.stringify({ is_active: !c.is_active }) });
    setCoupons(prev => prev.map(x => x.id === c.id ? { ...x, is_active: !x.is_active } : x));
    toast.success(c.is_active ? 'Coupon deactivated' : 'Coupon activated');
  };

  const confirmRedemption = async (r) => {
    await api(`/scheme_redemptions?id=eq.${r.id}`, { method:'PATCH', body: JSON.stringify({ status:'confirmed' }) });
    setRedemptions(prev => prev.map(x => x.id === r.id ? { ...x, status:'confirmed' } : x));
    toast.success('Redemption confirmed!');
  };

  const cancelRedemption = async (r) => {
    if (!window.confirm('Cancel this redemption?')) return;
    await api(`/scheme_redemptions?id=eq.${r.id}`, { method:'PATCH', body: JSON.stringify({ status:'cancelled' }) });
    setRedemptions(prev => prev.map(x => x.id === r.id ? { ...x, status:'cancelled' } : x));
    toast.success('Redemption cancelled');
  };

  const getPaidAmount = (schemeId) =>
    payments.filter(p => p.scheme_id === schemeId).reduce((s,p) => s + parseFloat(p.amount||0), 0);

  const getRedeemedAmount = (couponId) =>
    redemptions.filter(r => r.coupon_id === couponId && ['confirmed','pending'].includes(r.status)).reduce((s,r) => s + parseFloat(r.redemption_amount||0), 0);

  const pendingRedemptions = redemptions.filter(r => r.status === 'pending');

  if (loading) return (
    <div className="adm-page-container" style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:300 }}>
      <RefreshCw size={28} className="spinning" color="#ff6b35" />
    </div>
  );

  return (
    <div className="adm-page-container">
      <div style={{ marginBottom:20 }}>
        <h1 className="adm-title" style={{ display:'flex', alignItems:'center', gap:8 }}><Gift color="#ff6b35" /> Coupon Management</h1>
        <p className="adm-sub">{coupons.length} coupons issued · {pendingRedemptions.length} pending confirmations</p>
      </div>

      {/* Pending redemptions alert */}
      {pendingRedemptions.length > 0 && (
        <div style={{ background:'#fffbeb', border:'1.5px solid #fde68a', borderRadius:12, padding:'14px 18px', marginBottom:20 }}>
          <div style={{ fontWeight:800, color:'#92400e', fontSize:'0.85rem', marginBottom:12 }}>
            ⚠️ {pendingRedemptions.length} Redemption{pendingRedemptions.length>1?'s':''} pending
          </div>
          {pendingRedemptions.map(r => (
            <div key={r.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:8, padding:'8px 0', borderTop:'1px solid #fef3c7' }}>
              <div>
                <div style={{ fontWeight:700, color:'#0f172a', fontSize:'0.82rem' }}>{r.scheme_customers?.name}</div>
                <div style={{ fontSize:'0.75rem', color:'#78716c' }}>Order: #{(r.order_reference || '—').slice(0,8)} · ₹{parseFloat(r.redemption_amount).toLocaleString('en-IN')}</div>
              </div>
              <div style={{ display:'flex', gap:8 }}>
                <button className="adm-btn adm-btn-sm adm-btn-secondary" style={{ color:'#dc2626' }} onClick={() => cancelRedemption(r)}>
                  <X size={12}/> Cancel
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Coupons table */}
      <div className="adm-card" style={{ overflowX:'auto' }}>
        {coupons.length === 0 ? (
          <div style={{ textAlign:'center', padding:'40px 0', color:'#94a3b8' }}>No coupons issued yet</div>
        ) : (
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'0.82rem' }}>
            <thead>
              <tr style={{ borderBottom:'2px solid #f1f5f9' }}>
                {['Coupon Code','Customer','Year','Paid','Redeemed','Available','Scheme','Active'].map(h => (
                  <th key={h} style={{ textAlign:'left', padding:'8px 12px', fontWeight:700, color:'#64748b', fontSize:'0.72rem', textTransform:'uppercase', whiteSpace:'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {coupons.map(c => {
                const paid      = getPaidAmount(c.scheme_id);
                const redeemed  = getRedeemedAmount(c.id);
                const available = paid - redeemed;
                const scheme    = c.savings_schemes;
                return (
                  <tr key={c.id} style={{ borderBottom:'1px solid #f8fafc' }}>
                    <td style={{ padding:'10px 12px' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                        <span className="scheme-coupon-code">{c.coupon_code}</span>
                        <button
                          title="Copy coupon code"
                          onClick={() => { navigator.clipboard.writeText(c.coupon_code); toast.success('Copied!'); }}
                          style={{ background:'none', border:'none', cursor:'pointer', color:'#94a3b8', padding:'2px 4px', borderRadius:4, display:'flex', alignItems:'center' }}
                        ><Copy size={13}/></button>
                      </div>
                    </td>
                    <td style={{ padding:'10px 12px', fontWeight:700, color:'#0f172a' }}>{c.scheme_customers?.name}<div style={{ fontSize:'0.7rem', color:'#94a3b8' }}>{c.scheme_customers?.customer_id}</div></td>
                    <td style={{ padding:'10px 12px', fontWeight:700, color:'#ff6b35' }}>{scheme?.scheme_year}</td>
                    <td style={{ padding:'10px 12px', color:'#16a34a', fontWeight:700 }}>₹{paid.toLocaleString('en-IN')}</td>
                    <td style={{ padding:'10px 12px', color:'#dc2626', fontWeight:600 }}>₹{redeemed.toLocaleString('en-IN')}</td>
                    <td style={{ padding:'10px 12px' }}>
                      <span style={{ fontWeight:900, color: available > 0 ? '#ff6b35' : '#94a3b8' }}>₹{available.toLocaleString('en-IN')}</span>
                    </td>
                    <td style={{ padding:'10px 12px', fontSize:'0.75rem', color:'#475569' }}>
                      ₹{scheme?.monthly_amount}/mo × {scheme?.duration_months}m + ₹{scheme?.bonus_amount} bonus
                    </td>
                    <td style={{ padding:'10px 12px' }}>
                      <button
                        onClick={() => toggleCoupon(c)}
                        title={c.is_active ? 'Click to deactivate' : 'Click to activate'}
                        style={{
                          position: 'relative', display: 'inline-flex', alignItems: 'center',
                          width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer',
                          background: c.is_active ? '#16a34a' : '#cbd5e1',
                          transition: 'background 0.25s',
                          flexShrink: 0,
                        }}
                      >
                        <span style={{
                          position: 'absolute', left: c.is_active ? 22 : 2,
                          width: 20, height: 20, borderRadius: '50%', background: '#fff',
                          boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                          transition: 'left 0.25s',
                        }} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   SAVINGS SCHEME — REDEMPTION HISTORY  →  /admin/savings/redemptions
══════════════════════════════════════════════════════ */
export function AdminRedemptionHistory() {
  const [redemptions, setRedemptions] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [orderModal, setOrderModal]   = useState(null); // { order, items, credit, couponCode, customerName }
  const [orderLoading, setOrderLoading] = useState(false);

  useEffect(() => {
    api('/scheme_redemptions?select=*,scheme_customers(name,customer_id),scheme_coupons(coupon_code)&order=redeemed_at.desc')
      .then(r => setRedemptions(r || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const viewOrder = async (orderRef, redemption) => {
    if (!orderRef) return;
    setOrderLoading(true);
    try {
      const rows = await api(`/orders?id=eq.${orderRef}&select=*`);
      const order = rows?.[0];
      if (!order) { toast.error('Order not found'); setOrderLoading(false); return; }
      let items = [];
      try { items = typeof order.items === 'string' ? JSON.parse(order.items) : (order.items || []); } catch {}
      setOrderModal({
        order, items,
        credit:       parseFloat(redemption?.redemption_amount || 0),
        couponCode:   redemption?.scheme_coupons?.coupon_code || '',
        customerName: redemption?.scheme_customers?.name || '',
      });
    } catch { toast.error('Could not load order'); }
    finally { setOrderLoading(false); }
  };

  const updateStatus = async (id, status) => {
    await api(`/scheme_redemptions?id=eq.${id}`, { method:'PATCH', body: JSON.stringify({ status }) });
    setRedemptions(prev => prev.map(r => r.id === id ? { ...r, status } : r));
    toast.success(`Redemption ${status}`);
  };

  const filtered = filterStatus === 'all' ? redemptions : redemptions.filter(r => r.status === filterStatus);

  const statusBadge = (s) => {
    const map = { pending:'scheme-badge-pending', confirmed:'scheme-badge-active', cancelled:'scheme-badge-cancelled' };
    return <span className={map[s] || ''} style={{ padding:'3px 10px', borderRadius:20, fontSize:'0.72rem', fontWeight:700 }}>{s}</span>;
  };

  if (loading) return (
    <div className="adm-page-container" style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:300 }}>
      <RefreshCw size={28} className="spinning" color="#ff6b35" />
    </div>
  );

  return (
    <div className="adm-page-container">
      <div style={{ marginBottom:20 }}>
        <h1 className="adm-title" style={{ display:'flex', alignItems:'center', gap:8 }}><ArrowUpRight color="#ff6b35" /> Redemption History</h1>
        <p className="adm-sub">{redemptions.length} total redemptions</p>
      </div>

      <div style={{ marginBottom:14 }}>
        <CustomSelect
          value={filterStatus}
          onChange={v => setFilterStatus(v)}
          options={[
            { value:'all', label:'All Status' },
            { value:'confirmed', label:'Confirmed' },
            { value:'cancelled', label:'Cancelled' },
          ]}
          minWidth={150}
        />
      </div>

      <div className="adm-card" style={{ overflowX:'auto' }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign:'center', padding:'40px 0', color:'#94a3b8' }}>No redemptions found</div>
        ) : (
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'0.82rem' }}>
            <thead>
              <tr style={{ borderBottom:'2px solid #f1f5f9' }}>
                {['Date','Customer','Coupon','Credit Amount','Order','Status'].map(h => (
                  <th key={h} style={{ textAlign:'left', padding:'8px 12px', fontWeight:700, color:'#64748b', fontSize:'0.72rem', textTransform:'uppercase', whiteSpace:'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.id} style={{ borderBottom:'1px solid #f8fafc' }}>
                  <td style={{ padding:'9px 12px', color:'#94a3b8', fontSize:'0.75rem', whiteSpace:'nowrap' }}>{new Date(r.redeemed_at).toLocaleDateString('en-IN')}</td>
                  <td style={{ padding:'9px 12px', fontWeight:700, color:'#0f172a' }}>{r.scheme_customers?.name}<div style={{ fontSize:'0.7rem', color:'#94a3b8' }}>{r.scheme_customers?.customer_id}</div></td>
                  <td style={{ padding:'9px 12px' }}><span className="scheme-coupon-code">{r.scheme_coupons?.coupon_code || '—'}</span></td>
                  <td style={{ padding:'9px 12px', fontWeight:800, color:'#ff6b35' }}>₹{parseFloat(r.redemption_amount).toLocaleString('en-IN')}</td>
                  <td style={{ padding:'9px 12px' }}>
                    {r.order_reference ? (
                      <button
                        onClick={() => viewOrder(r.order_reference, r)}
                        style={{ background:'#fff7ed', border:'1px solid #fed7aa', color:'#c2410c', borderRadius:6, padding:'3px 10px', fontSize:'0.72rem', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:4 }}
                      >
                        <Eye size={11} /> View Order
                      </button>
                    ) : <span style={{ color:'#94a3b8', fontSize:'0.75rem' }}>—</span>}
                  </td>
                  <td style={{ padding:'9px 12px' }}>{statusBadge(r.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Order Detail Modal */}
      {orderModal && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', zIndex:9999, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }} onClick={() => setOrderModal(null)}>
          <div style={{ background:'#fff', borderRadius:16, maxWidth:580, width:'100%', maxHeight:'85vh', overflow:'auto', boxShadow:'0 20px 60px rgba(0,0,0,0.25)' }} onClick={e => e.stopPropagation()}>
            {/* Modal Header */}
            <div style={{ background:'linear-gradient(135deg,#ff6b35,#e87316)', borderRadius:'16px 16px 0 0', padding:'16px 20px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <div>
                <div style={{ fontWeight:900, fontSize:'1rem', color:'#fff' }}>Order Details</div>
                <div style={{ fontSize:'0.75rem', color:'rgba(255,255,255,0.8)', marginTop:2 }}>#{orderModal.order.id?.slice(0,8)}</div>
              </div>
              <button onClick={() => setOrderModal(null)} style={{ background:'rgba(255,255,255,0.2)', border:'none', borderRadius:'50%', width:32, height:32, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'#fff' }}>
                <X size={16} />
              </button>
            </div>
            {/* Customer Info */}
            <div style={{ padding:'16px 20px', borderBottom:'1px solid #f1f5f9' }}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                <div>
                  <div style={{ fontSize:'0.68rem', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', marginBottom:2 }}>Customer</div>
                  <div style={{ fontWeight:800, color:'#0f172a' }}>{orderModal.order.customer_name}</div>
                </div>
                <div>
                  <div style={{ fontSize:'0.68rem', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', marginBottom:2 }}>Phone</div>
                  <div style={{ fontWeight:700, color:'#0f172a' }}>{orderModal.order.phone}</div>
                </div>
                <div style={{ gridColumn:'1/-1' }}>
                  <div style={{ fontSize:'0.68rem', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', marginBottom:2 }}>Address</div>
                  <div style={{ fontWeight:600, color:'#475569', fontSize:'0.85rem' }}>{orderModal.order.address}</div>
                </div>
                <div>
                  <div style={{ fontSize:'0.68rem', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', marginBottom:2 }}>Date</div>
                  <div style={{ fontSize:'0.82rem', color:'#64748b' }}>{new Date(orderModal.order.created_at).toLocaleString('en-IN')}</div>
                </div>
                <div>
                  <div style={{ fontSize:'0.68rem', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', marginBottom:2 }}>Status</div>
                  <div style={{ fontSize:'0.82rem', fontWeight:700, color: orderModal.order.status === 'Payment Confirmed' ? '#16a34a' : '#d97706' }}>{orderModal.order.status}</div>
                </div>
              </div>
            </div>
            {/* Items */}
            <div style={{ padding:'12px 20px' }}>
              <div style={{ fontSize:'0.72rem', color:'#94a3b8', fontWeight:700, textTransform:'uppercase', marginBottom:8 }}>Items ({orderModal.items.length})</div>
              <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
                {orderModal.items.map((item, i) => (
                  <div key={i} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'6px 10px', background:'#f8fafc', borderRadius:7 }}>
                    <div>
                      <div style={{ fontWeight:700, fontSize:'0.82rem', color:'#0f172a' }}>{item.name}</div>
                      {item.unit && <div style={{ fontSize:'0.68rem', color:'#94a3b8' }}>{item.unit}</div>}
                    </div>
                    <div style={{ textAlign:'right', flexShrink:0 }}>
                      <div style={{ fontSize:'0.75rem', color:'#64748b' }}>×{item.quantity} @ ₹{parseFloat(item.price).toLocaleString('en-IN')}</div>
                      <div style={{ fontWeight:800, fontSize:'0.82rem', color:'#ff6b35' }}>₹{(item.quantity * parseFloat(item.price)).toLocaleString('en-IN')}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* Total + Scheme Credit */}
            <div style={{ padding:'12px 20px 20px', borderTop:'1px solid #f1f5f9' }}>
              {orderModal.credit > 0 && (
                <div style={{ background:'linear-gradient(135deg,#f0fdf4,#dcfce7)', border:'1.5px solid #86efac', borderRadius:10, padding:'10px 14px', marginBottom:12 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:6 }}>
                    <Gift size={14} color="#16a34a" />
                    <span style={{ fontWeight:800, fontSize:'0.8rem', color:'#15803d' }}>🎟 Savings Scheme Credit Applied</span>
                    <span style={{ fontFamily:'monospace', fontWeight:800, fontSize:'0.72rem', background:'#bbf7d0', color:'#166534', padding:'1px 7px', borderRadius:5, letterSpacing:1 }}>{orderModal.couponCode}</span>
                  </div>
                  <div style={{ fontSize:'0.75rem', color:'#166534', marginBottom:8 }}>{orderModal.customerName}</div>
                  <div style={{ display:'flex', gap:0, borderRadius:8, overflow:'hidden', border:'1px solid #86efac' }}>
                    <div style={{ flex:1, padding:'6px 12px', background:'#fff', textAlign:'center' }}>
                      <div style={{ fontSize:'0.65rem', color:'#94a3b8', fontWeight:600, textTransform:'uppercase' }}>Order Total</div>
                      <div style={{ fontWeight:800, fontSize:'0.88rem', color:'#94a3b8', textDecoration:'line-through' }}>₹{parseFloat(orderModal.order.total || 0).toLocaleString('en-IN')}</div>
                    </div>
                    <div style={{ flex:1, padding:'6px 12px', background:'#fff', textAlign:'center', borderLeft:'1px solid #86efac' }}>
                      <div style={{ fontSize:'0.65rem', color:'#94a3b8', fontWeight:600, textTransform:'uppercase' }}>Credit</div>
                      <div style={{ fontWeight:800, fontSize:'0.88rem', color:'#dc2626' }}>−₹{orderModal.credit.toLocaleString('en-IN')}</div>
                    </div>
                    <div style={{ flex:1, padding:'6px 12px', background:'#16a34a', textAlign:'center' }}>
                      <div style={{ fontSize:'0.65rem', color:'rgba(255,255,255,0.8)', fontWeight:600, textTransform:'uppercase' }}>To Pay</div>
                      <div style={{ fontWeight:900, fontSize:'0.95rem', color:'#fff' }}>₹{Math.max(0, parseFloat(orderModal.order.total || 0) - orderModal.credit).toLocaleString('en-IN')}</div>
                    </div>
                  </div>
                </div>
              )}
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <span style={{ fontWeight:700, color:'#64748b' }}>Order Total</span>
                <span style={{ fontWeight:900, fontSize:'1.1rem', color:'#ff6b35' }}>₹{parseFloat(orderModal.order.total || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {orderLoading && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.3)', zIndex:10000, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <RefreshCw size={32} className="spinning" color="#fff" />
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   SAVINGS SCHEME — CUSTOMER DETAIL  →  /admin/savings/customers/:id
══════════════════════════════════════════════════════ */
export function AdminCustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [customer, setCustomer]         = useState(null);
  const [schemes, setSchemes]           = useState([]);
  const [coupons, setCoupons]           = useState([]);
  const [selectedSchemeId, setSelectedSchemeId] = useState(null);
  const [payments, setPayments]         = useState([]);
  const [redemptions, setRedemptions]   = useState([]);
  const [loading, setLoading]           = useState(true);

  // Delete modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting]               = useState(false);

  // Record Payment modal
  const [showModal, setShowModal]       = useState(false);
  const [saving, setSaving]             = useState(false);
  const [err, setErr]                   = useState('');
  const [pForm, setPForm]               = useState({
    payment_month: new Date().getMonth() + 1,
    payment_year:  new Date().getFullYear(),
    amount: '',
    payment_method: 'Cash',
    transaction_ref: '',
    payment_date: new Date().toISOString().slice(0, 10),
  });

  // Add New Scheme modal
  const [showAddScheme, setShowAddScheme] = useState(false);
  const [addingScheme, setAddingScheme]   = useState(false);
  const [addErr, setAddErr]               = useState('');
  const [schemeForm, setSchemeForm]       = useState({
    scheme_year: new Date().getFullYear() + 1,
    monthly_amount: '',
    duration_months: '9',
    bonus_amount: '',
  });

  // Derived: currently selected scheme and its coupon
  const scheme = schemes.find(s => s.id === selectedSchemeId) || null;
  const coupon = coupons.find(c => c.scheme_id === selectedSchemeId) || null;

  // Load payments + redemptions for a given scheme.
  // Always pass allCoupons explicitly — no state dependency to avoid re-render loops.
  const loadSchemeData = useCallback(async (schemeId, allCoupons) => {
    if (!schemeId) return;
    const matchCoupon = (allCoupons || []).find(c => c.scheme_id === schemeId);
    const [pmts, reds] = await Promise.all([
      api(`/scheme_payments?scheme_id=eq.${schemeId}&order=payment_year.asc,payment_month.asc`),
      matchCoupon
        ? api(`/scheme_redemptions?coupon_id=eq.${matchCoupon.id}&status=in.(pending,confirmed)`)
        : Promise.resolve([]),
    ]);
    setPayments(pmts || []);
    setRedemptions(reds || []);
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [c, s, coup] = await Promise.all([
        api(`/scheme_customers?id=eq.${id}`),
        api(`/savings_schemes?customer_id=eq.${id}&order=scheme_year.desc`),
        api(`/scheme_coupons?customer_id=eq.${id}&order=created_at.desc`),
      ]);
      setCustomer(c?.[0] || null);
      const allSchemes = s || [];
      const allCoupons = coup || [];
      setSchemes(allSchemes);
      setCoupons(allCoupons);

      // Default: pick the active scheme, else latest
      const defaultScheme = allSchemes.find(x => x.status === 'active') || allSchemes[0] || null;
      const defaultId = defaultScheme?.id || null;
      setSelectedSchemeId(defaultId);
      if (defaultId) await loadSchemeData(defaultId, allCoupons);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [id, loadSchemeData]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Switch scheme tab — reload payments + redemptions for the chosen scheme
  const handleSelectScheme = async (schemeId) => {
    setSelectedSchemeId(schemeId);
    setPayments([]);
    setRedemptions([]);
    await loadSchemeData(schemeId, coupons);
  };

  // Add a brand-new scheme to this existing customer
  const handleAddScheme = async (e) => {
    e.preventDefault();
    if (!schemeForm.monthly_amount || !schemeForm.bonus_amount) { setAddErr('All fields are required.'); return; }
    setAddingScheme(true); setAddErr('');
    try {
      const newScheme = await api('/savings_schemes', {
        method: 'POST',
        body: JSON.stringify({
          customer_id:     id,
          scheme_year:     parseInt(schemeForm.scheme_year),
          monthly_amount:  parseFloat(schemeForm.monthly_amount),
          duration_months: parseInt(schemeForm.duration_months),
          bonus_amount:    parseFloat(schemeForm.bonus_amount),
        }),
      });
      const sch = Array.isArray(newScheme) ? newScheme[0] : newScheme;

      // Generate unique coupon for this scheme
      let couponCreated = false;
      for (let attempt = 0; attempt < 3 && !couponCreated; attempt++) {
        const code = generateCouponCode(schemeForm.scheme_year);
        try {
          await api('/scheme_coupons', {
            method: 'POST',
            body: JSON.stringify({ scheme_id: sch.id, customer_id: id, coupon_code: code }),
          });
          couponCreated = true;
          toast.success(`Scheme ${schemeForm.scheme_year} added! Coupon: ${code}`);
        } catch {}
      }
      if (!couponCreated) throw new Error('Could not generate unique coupon. Try again.');

      setShowAddScheme(false);
      await fetchAll();
      // Switch to the new scheme tab
      setSelectedSchemeId(sch.id);
    } catch (e) {
      setAddErr(e.message || 'Failed to add scheme.');
    } finally {
      setAddingScheme(false);
    }
  };

  const openModal = () => {
    if (!scheme) return;
    setPForm({
      payment_month: new Date().getMonth() + 1,
      payment_year:  new Date().getFullYear(),
      amount: String(scheme.monthly_amount),
      payment_method: 'Cash',
      transaction_ref: '',
      payment_date: new Date().toISOString().slice(0, 10),
    });
    setErr('');
    setShowModal(true);
  };

  const handleRecord = async (e) => {
    e.preventDefault();
    if (!pForm.amount) { setErr('Enter amount.'); return; }
    setSaving(true); setErr('');
    try {
      await api('/scheme_payments', {
        method: 'POST',
        body: JSON.stringify({
          scheme_id: scheme.id,
          customer_id: id,
          payment_month: parseInt(pForm.payment_month),
          payment_year:  parseInt(pForm.payment_year),
          amount:        parseFloat(pForm.amount),
          payment_method: pForm.payment_method,
          transaction_ref: pForm.transaction_ref || null,
          status: 'confirmed',
          payment_date: pForm.payment_date || new Date().toISOString().slice(0, 10),
        }),
      });
      const paid = await api(`/scheme_payments?scheme_id=eq.${scheme.id}&status=eq.confirmed`);
      const isComplete = (paid || []).length >= scheme.duration_months;
      if (isComplete) {
        await api(`/savings_schemes?id=eq.${scheme.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'completed' }) });
        toast.success('🎉 Scheme completed! All payments received.');
      } else {
        toast.success('Payment recorded!');
      }
      // Send invoice email (fire & forget)
      if (customer?.email) {
        const totalPaid  = (paid||[]).reduce((s, p) => s + parseFloat(p.amount||0), 0);
        const paidCount  = (paid||[]).length;
        const receiptNo  = `${pForm.payment_year}${String(paidCount).padStart(4, '0')}`;
        fetch('https://zjjlqewqzhnyfhjqsbwu.supabase.co/functions/v1/send-payment-invoice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerEmail:  customer.email,
            customerName:   customer.name,
            customerId:     customer.customer_id,
            phone:          customer.phone || '',
            city:           customer.address || '',
            paymentMonth:   parseInt(pForm.payment_month),
            paymentYear:    parseInt(pForm.payment_year),
            amount:         parseFloat(pForm.amount),
            paymentMethod:  pForm.payment_method,
            transactionRef: pForm.transaction_ref || null,
            paymentDate:    pForm.payment_date || new Date().toISOString().slice(0,10),
            totalPaid,
            paidMonths:     paidCount,
            totalMonths:    scheme.duration_months,
            monthlyAmount:  scheme.monthly_amount,
            bonusAmount:    scheme.bonus_amount || 0,
            schemeYear:     scheme.scheme_year,
            receiptNo,
          }),
        }).catch(() => {});
      }
      setShowModal(false);
      await loadSchemeData(scheme.id, coupons);
    } catch (e) {
      setErr(e.message?.includes('unique') ? 'Payment for this month already recorded.' : (e.message || 'Failed to save.'));
    } finally { setSaving(false); }
  };

  if (loading) return (
    <div className="adm-page-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}>
      <RefreshCw size={28} className="spinning" color="#ff6b35" />
    </div>
  );

  if (!customer) return (
    <div className="adm-page-container">
      <div style={{ textAlign: 'center', padding: '60px 0', color: '#94a3b8' }}>Customer not found.</div>
    </div>
  );

  const confirmedPayments = payments.filter(p => p.status === 'confirmed');
  const paidMonths        = confirmedPayments.length;
  const totalMonths       = scheme?.duration_months || 0;
  const remainingMonths   = Math.max(0, totalMonths - paidMonths);
  const totalPaid         = confirmedPayments.reduce((s, p) => s + parseFloat(p.amount || 0), 0);
  const totalRedeemed     = redemptions.reduce((s, r) => s + parseFloat(r.redemption_amount || 0), 0);
  const bonusEligible     = paidMonths >= totalMonths && totalMonths > 0;
  const bonusAmount       = bonusEligible ? parseFloat(scheme?.bonus_amount || 0) : 0;
  const availableCredit   = Math.max(0, totalPaid + bonusAmount - totalRedeemed);
  const progressPct       = totalMonths > 0 ? Math.min(100, Math.round((paidMonths / totalMonths) * 100)) : 0;

  const paidSet = new Set(payments.filter(p => p.status === 'confirmed').map(p => `${p.payment_year}-${p.payment_month}`));

  const methodColor = { Cash: '#065f46', UPI: '#1e40af', Bank: '#5b21b6' };
  const methodBg    = { Cash: '#ecfdf5', UPI: '#eff6ff', Bank: '#f5f3ff' };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      for (const sch of schemes) {
        const coup = coupons.find(c => c.scheme_id === sch.id);
        if (coup) await api(`/scheme_redemptions?coupon_id=eq.${coup.id}`, { method: 'DELETE' });
        await api(`/scheme_payments?scheme_id=eq.${sch.id}`, { method: 'DELETE' });
      }
      await api(`/scheme_coupons?customer_id=eq.${id}`, { method: 'DELETE' });
      await api(`/savings_schemes?customer_id=eq.${id}`, { method: 'DELETE' });
      await api(`/scheme_customers?id=eq.${id}`, { method: 'DELETE' });
      toast.success('Customer deleted.');
      navigate('/admin/savings/customers');
    } catch (e) {
      toast.error(e.message || 'Delete failed.');
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  return (
    <div className="adm-page-container">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <button className="adm-btn adm-btn-secondary" style={{ padding: '6px 12px' }} onClick={() => navigate('/admin/savings/customers')}>
          ← Back
        </button>
        <div>
          <h1 className="adm-title" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
            <Users color="#ff6b35" size={22} /> {customer.name}
          </h1>
          <span className="scheme-coupon-code" style={{ fontSize: 12, marginTop: 2, display: 'inline-block' }}>{customer.customer_id}</span>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="adm-btn adm-btn-secondary" onClick={() => navigate(`/admin/savings/customers/new?edit=${id}`)}>
            <Edit2 size={14} /> Edit
          </button>
          <button className="adm-btn adm-btn-secondary" style={{ color: '#dc2626', borderColor: '#fecaca' }} onClick={() => setShowDeleteModal(true)}>
            <Trash2 size={14} /> Delete
          </button>
          <button className="adm-btn adm-btn-secondary" onClick={() => { setSchemeForm({ scheme_year: new Date().getFullYear() + 1, monthly_amount: '', duration_months: '9', bonus_amount: '' }); setAddErr(''); setShowAddScheme(true); }}>
            <Plus size={14} /> Add Scheme
          </button>
          {scheme && scheme.status !== 'completed' && (
            <button className="adm-btn adm-btn-primary" onClick={openModal}>
              <Plus size={14} /> Record Payment
            </button>
          )}
        </div>
      </div>

      {/* Scheme Tabs */}
      {schemes.length > 1 && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 20, flexWrap: 'wrap' }}>
          {schemes.map(s => (
            <button
              key={s.id}
              onClick={() => handleSelectScheme(s.id)}
              style={{
                padding: '6px 16px', borderRadius: 20, border: '1.5px solid',
                borderColor: s.id === selectedSchemeId ? '#ff6b35' : '#e5e7eb',
                background: s.id === selectedSchemeId ? '#fff7ed' : '#fff',
                color: s.id === selectedSchemeId ? '#ff6b35' : '#64748b',
                fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer',
              }}
            >
              {s.scheme_year} Scheme
              <span style={{ marginLeft: 6, fontSize: '0.68rem', padding: '1px 6px', borderRadius: 10, background: s.status === 'active' ? '#dcfce7' : '#f1f5f9', color: s.status === 'active' ? '#16a34a' : '#94a3b8' }}>
                {s.status}
              </span>
            </button>
          ))}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 20 }}>

        {/* Customer Info */}
        <div className="adm-card" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>Customer Info</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: '0.82rem', color: '#475569' }}><b>Phone:</b> {customer.phone}</div>
            {customer.email && <div style={{ fontSize: '0.82rem', color: '#475569' }}><b>Email:</b> {customer.email}</div>}
            {customer.address && <div style={{ fontSize: '0.82rem', color: '#475569' }}><b>Address:</b> {customer.address}</div>}
            <div style={{ fontSize: '0.82rem', color: '#475569' }}><b>Joined:</b> {new Date(customer.created_at).toLocaleDateString('en-IN')}</div>
          </div>
        </div>

        {/* Scheme Info */}
        {scheme && (
          <div className="adm-card" style={{ padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1 }}>Scheme {scheme.scheme_year}</div>
              <span className={`scheme-badge-${scheme.status}`}>{scheme.status}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ fontSize: '0.82rem', color: '#475569' }}><b>Monthly:</b> ₹{parseFloat(scheme.monthly_amount).toLocaleString('en-IN')}</div>
              <div style={{ fontSize: '0.82rem', color: '#475569' }}><b>Duration:</b> {totalMonths} months</div>
              <div style={{ fontSize: '0.82rem', color: '#475569' }}><b>Bonus:</b> ₹{parseFloat(scheme.bonus_amount || 0).toLocaleString('en-IN')} {bonusEligible ? '✓ Eligible' : ''}</div>
            </div>
            {/* Progress */}
            <div style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748b', marginBottom: 4 }}>
                <span>{paidMonths}/{totalMonths} months paid</span>
                <span style={{ color: remainingMonths > 0 ? '#f97316' : '#16a34a', fontWeight: 700 }}>
                  {remainingMonths > 0 ? `${remainingMonths} remaining` : 'Complete!'}
                </span>
              </div>
              <div className="scheme-progress-bar">
                <div className="scheme-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          </div>
        )}

        {/* Credit Box */}
        {coupon && (
          <div className="adm-card" style={{ padding: '18px 20px' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>Savings Coupon</div>
            <div className="scheme-coupon-code" style={{ fontSize: 16, marginBottom: 10 }}>{coupon.coupon_code}</div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600 }}>Coupon Value</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#ff6b35' }}>₹{(totalPaid + bonusAmount).toLocaleString('en-IN')}</div>
                {bonusEligible && <div style={{ fontSize: '0.68rem', color: '#16a34a' }}>incl. ₹{bonusAmount.toLocaleString('en-IN')} bonus</div>}
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600 }}>Redeemed</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#dc2626' }}>₹{totalRedeemed.toLocaleString('en-IN')}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600 }}>Available</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#16a34a' }}>₹{availableCredit.toLocaleString('en-IN')}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Month Grid */}
      {scheme && (() => {
        // Derive start from earliest confirmed payment; fall back to Jan of scheme_year
        const sorted = [...confirmedPayments].sort((a, b) =>
          a.payment_year !== b.payment_year ? a.payment_year - b.payment_year : a.payment_month - b.payment_month
        );
        const startYear  = sorted[0]?.payment_year  || scheme.scheme_year;
        const startMonth = sorted[0]?.payment_month || 1; // 1-based
        const slots = Array.from({ length: totalMonths }, (_, i) => {
          const idx0 = (startMonth - 1) + i;
          return { year: startYear + Math.floor(idx0 / 12), month: (idx0 % 12) + 1 };
        });
        return (
          <div className="adm-card" style={{ padding: '18px 20px', marginBottom: 20 }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 14 }}>
              Month-by-Month ({totalMonths} months)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))', gap: 8 }}>
              {slots.map(({ year, month }, idx) => {
                const key = `${year}-${month}`;
                const paid = paidSet.has(key);
                return (
                  <div key={idx} style={{
                    borderRadius: 10, padding: '10px 6px', textAlign: 'center',
                    background: paid ? '#dcfce7' : '#f8fafc',
                    border: paid ? '1.5px solid #bbf7d0' : '1.5px solid #e5e7eb',
                  }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: paid ? '#16a34a' : '#94a3b8' }}>{SCHEME_MONTHS[month - 1].slice(0, 3)}</div>
                    <div style={{ fontSize: '0.65rem', color: '#94a3b8', marginTop: 1 }}>{year}</div>
                    <div style={{ fontSize: '0.78rem', color: paid ? '#15803d' : '#cbd5e1', fontWeight: 700, marginTop: 2 }}>
                      {paid ? '✓' : '—'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Payment History Table */}
      <div className="adm-card" style={{ overflowX: 'auto' }}>
        <div style={{ padding: '16px 20px 12px', fontSize: '0.9rem', fontWeight: 800, color: '#0f172a' }}>Payment History</div>
        {payments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0', color: '#94a3b8' }}>No payments recorded yet.</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #f1f5f9' }}>
                {['Month', 'Year', 'Amount', 'Method', 'Ref', 'Status', 'Date'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '8px 16px', fontWeight: 700, color: '#64748b', fontSize: '0.72rem', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {payments.map(p => (
                <tr key={p.id} style={{ borderBottom: '1px solid #f8fafc' }}>
                  <td style={{ padding: '10px 16px', fontWeight: 700, color: '#0f172a' }}>{SCHEME_MONTHS[p.payment_month - 1]}</td>
                  <td style={{ padding: '10px 16px', color: '#475569' }}>{p.payment_year}</td>
                  <td style={{ padding: '10px 16px', fontWeight: 800, color: '#ff6b35' }}>₹{parseFloat(p.amount).toLocaleString('en-IN')}</td>
                  <td style={{ padding: '10px 16px' }}>
                    <span style={{ background: methodBg[p.payment_method] || '#f8fafc', color: methodColor[p.payment_method] || '#0f172a', padding: '2px 10px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700 }}>
                      {p.payment_method}
                    </span>
                  </td>
                  <td style={{ padding: '10px 16px', color: '#94a3b8', fontSize: '0.75rem' }}>{p.transaction_ref || '—'}</td>
                  <td style={{ padding: '10px 16px' }}>
                    <span className={p.status === 'confirmed' ? 'scheme-badge-active' : 'scheme-badge-pending'} style={{ padding: '2px 10px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700 }}>
                      {p.status}
                    </span>
                  </td>
                  <td style={{ padding: '10px 16px', color: '#94a3b8', fontSize: '0.75rem' }}>{new Date(p.created_at).toLocaleDateString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Record Payment Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: '28px', width: '100%', maxWidth: 440, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#0f172a' }}>Record Payment — {customer.name}</div>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}><X size={20} /></button>
            </div>
            <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 8, padding: '8px 14px', fontSize: '0.78rem', color: '#9a3412', marginBottom: 16 }}>
              Scheme {scheme.scheme_year} · ₹{scheme.monthly_amount}/month · {paidMonths}/{totalMonths} paid
            </div>
            <form onSubmit={handleRecord} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <DatePicker label="Payment Date *" value={pForm.payment_date} onChange={v => {
                const d = v ? new Date(v + 'T00:00:00') : null;
                setPForm(f => ({ ...f, payment_date: v, payment_month: d ? d.getMonth() + 1 : f.payment_month, payment_year: d ? d.getFullYear() : f.payment_year }));
              }} />
              <div>
                <label className="adm-form-label">Amount (₹)</label>
                <input type="number" className="adm-form-input" value={pForm.amount} readOnly
                  style={{ background: '#f8fafc', color: '#64748b', cursor: 'not-allowed' }} />
              </div>
              <div>
                <label className="adm-form-label">Payment Method</label>
                <select className="adm-form-input" value={pForm.payment_method} onChange={e => setPForm(f => ({ ...f, payment_method: e.target.value }))}>
                  {['Cash', 'UPI', 'Bank'].map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="adm-form-label">UPI ID (optional)</label>
                <input className="adm-form-input" value={pForm.transaction_ref} onChange={e => setPForm(f => ({ ...f, transaction_ref: e.target.value }))} placeholder="e.g. 9876543210@upi" />
              </div>
              {err && <div style={{ color: '#dc2626', fontSize: '0.8rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 12px' }}>{err}</div>}
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="adm-btn adm-btn-primary" disabled={saving} style={{ flex: 1 }}>
                  {saving ? <RefreshCw size={14} className="spinning" /> : <Save size={14} />} {saving ? 'Saving…' : 'Record Payment'}
                </button>
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: '28px', width: '100%', maxWidth: 400, boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Trash2 size={22} color="#dc2626" />
              </div>
              <div>
                <div style={{ fontWeight: 900, fontSize: '1rem', color: '#0f172a' }}>Delete Customer</div>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: 2 }}>This action cannot be undone</div>
              </div>
            </div>
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', marginBottom: 20, fontSize: '0.85rem', color: '#7f1d1d', lineHeight: 1.6 }}>
              You are about to permanently delete <b>{customer.name}</b> ({customer.customer_id}) along with all their schemes, payments, coupons, and redemptions.
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                className="adm-btn"
                disabled={deleting}
                onClick={handleDelete}
                style={{ flex: 1, background: '#dc2626', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontWeight: 700 }}
              >
                {deleting ? <RefreshCw size={14} className="spinning" /> : <Trash2 size={14} />}
                {deleting ? 'Deleting…' : 'Yes, Delete'}
              </button>
              <button className="adm-btn adm-btn-secondary" onClick={() => setShowDeleteModal(false)} disabled={deleting}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Scheme Modal */}
      {showAddScheme && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: '28px', width: '100%', maxWidth: 420, boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#0f172a' }}>Add New Scheme — {customer.name}</div>
              <button onClick={() => setShowAddScheme(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleAddScheme} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="adm-form-label">Scheme Year *</label>
                <input type="number" className="adm-form-input" value={schemeForm.scheme_year} onChange={e => setSchemeForm(f => ({ ...f, scheme_year: e.target.value }))} placeholder="e.g. 2028" />
              </div>
              <div>
                <label className="adm-form-label">Monthly Amount (₹) *</label>
                <input type="number" className="adm-form-input" value={schemeForm.monthly_amount} onChange={e => setSchemeForm(f => ({ ...f, monthly_amount: e.target.value }))} placeholder="e.g. 500" />
              </div>
              <div>
                <label className="adm-form-label">Duration (months) *</label>
                <input type="number" className="adm-form-input" value={schemeForm.duration_months} onChange={e => setSchemeForm(f => ({ ...f, duration_months: e.target.value }))} placeholder="e.g. 9" />
              </div>
              <div>
                <label className="adm-form-label">Bonus Amount (₹) *</label>
                <input type="number" className="adm-form-input" value={schemeForm.bonus_amount} onChange={e => setSchemeForm(f => ({ ...f, bonus_amount: e.target.value }))} placeholder="e.g. 500" />
              </div>
              {addErr && <div style={{ color: '#dc2626', fontSize: '0.8rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 12px' }}>{addErr}</div>}
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="adm-btn adm-btn-primary" disabled={addingScheme} style={{ flex: 1 }}>
                  {addingScheme ? <RefreshCw size={14} className="spinning" /> : <Plus size={14} />} {addingScheme ? 'Adding…' : 'Add Scheme & Generate Coupon'}
                </button>
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setShowAddScheme(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
