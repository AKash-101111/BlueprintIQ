import React, { useState, useEffect } from 'react';
import { 
  Upload, FileText, BarChart3, Settings, User, Bell, Clock, 
  FileSpreadsheet, Scale, Leaf, Calendar, ChevronRight, LogOut, 
  Check, ArrowRight, CreditCard, Sparkles, Plus, Eye, 
  Download, Info, RefreshCw, Home
} from 'lucide-react';
import { FloatingAssistant } from './components/FloatingAssistant';
import { 
  MOCK_PROJECTS, MOCK_MATERIALS, MOCK_COST_CATEGORIES, 
  MOCK_TIMELINE, MOCK_SUSTAINABILITY, MOCK_ROOMS, 
  MOCK_NOTIFICATIONS, MOCK_HISTORY
} from './mockData';
import type { Project, MaterialItem } from './mockData';
import { analyzeBlueprintWithGemini } from './services/geminiService';

// Default blueprint image fallback (premium blueprint mock vector)
const FALLBACK_BLUEPRINT = "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1200&q=80";

function App() {
  // Navigation & Screen States
  const [activeScreen, setActiveScreen] = useState<'splash' | 'onboarding' | 'auth' | 'dashboard'>('splash');
  const [activeTab, setActiveTab] = useState<string>('home');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [userRole, setUserRole] = useState<string>('Architect');
  
  // App Settings & Keys
  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem('gemini_api_key') || '');
  const [isApiKeySet, setIsApiKeySet] = useState<boolean>(!!localStorage.getItem('gemini_api_key'));
  
  // Session / User States
  const [userEmail, setUserEmail] = useState<string>('sarah.architect@google.com');
  const [userName, setUserName] = useState<string>('Sarah Jenkins');
  const [selectedPlan, setSelectedPlan] = useState<string>('Pro Builder');
  
  // Project Database States
  const [projects, setProjects] = useState<Project[]>(MOCK_PROJECTS);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('proj-1');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisProgress, setAnalysisProgress] = useState<number>(0);
  
  // Live File Upload states
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  
  // Editable Material quantities database (by project ID)
  const [materialsDb, setMaterialsDb] = useState<Record<string, MaterialItem[]>>(MOCK_MATERIALS);
  
  // Splash Screen progress timer
  const [splashProgress, setSplashProgress] = useState(0);

  // Comparison Engine States
  const [compareId1, setCompareId1] = useState<string>('proj-1');
  const [compareId2, setCompareId2] = useState<string>('proj-2');
  const [isComparing, setIsComparing] = useState<boolean>(false);

  // Notifications State
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS);

  useEffect(() => {
    if (activeScreen === 'splash') {
      const interval = setInterval(() => {
        setSplashProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            setTimeout(() => {
              setActiveScreen('onboarding');
            }, 300);
            return 100;
          }
          return prev + 5;
        });
      }, 50);
      return () => clearInterval(interval);
    }
  }, [activeScreen]);

  const currentProject = projects.find(p => p.id === selectedProjectId) || projects[0];

  // Save API Key
  const handleSaveApiKey = (key: string) => {
    localStorage.setItem('gemini_api_key', key);
    setApiKey(key);
    setIsApiKeySet(!!key);
  };

  // Delete API Key
  const handleDeleteApiKey = () => {
    localStorage.removeItem('gemini_api_key');
    setApiKey('');
    setIsApiKeySet(false);
  };

  // Mock Onboarding completion
  const handleOnboardingNext = (selectedRole: string) => {
    setUserRole(selectedRole);
    if (selectedRole === 'Home Owner') {
      setUserName('David Miller');
      setUserEmail('david.miller@homeowner.com');
      setSelectedPlan('Free Trial');
    } else {
      setUserName('Sarah Jenkins');
      setUserEmail('sarah.architect@google.com');
      setSelectedPlan('Pro Builder');
    }
    setActiveScreen('auth');
  };

  // Mock login bypass for demo
  const handleDemoLogin = () => {
    setActiveScreen('dashboard');
  };

  // File Upload & Gemini Trigger
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      setUploadedImage(base64);
      
      // Start AI skeleton loader phase
      setIsAnalyzing(true);
      setAnalysisProgress(10);
      
      const progressInterval = setInterval(() => {
        setAnalysisProgress(p => p < 90 ? p + 15 : p);
      }, 300);

      try {
        const result = await analyzeBlueprintWithGemini(base64, file.name, userRole, apiKey);
        
        clearInterval(progressInterval);
        setAnalysisProgress(100);
        
        // Add new project to the list
        const newProjId = `proj-${Date.now()}`;
        const newProj: Project = {
          id: newProjId,
          name: result.projectName,
          type: `${result.floors}-Story Blueprint`,
          date: new Date().toISOString().split('T')[0],
          status: 'Completed',
          areaSqFt: result.builtUpArea,
          builtUpSqFt: result.builtUpArea,
          floors: result.floors,
          confidenceScore: result.confidenceScore,
          estimatedCost: result.materials.reduce((sum, item) => sum + item.cost, 0),
          durationMonths: result.timeline.length ? Math.round(result.timeline.reduce((max, t) => Math.max(max, t.startMonth + t.duration), 0)) : 10,
          image: base64,
          role: userRole
        };

        // Update databases
        setProjects(prev => [newProj, ...prev]);
        setMaterialsDb(prev => ({ ...prev, [newProjId]: result.materials }));
        
        // Add notification
        setNotifications(prev => [
          {
            id: `n-${Date.now()}`,
            title: 'AI Synthesis Successful',
            message: `Generated BOQ cost estimates for "${result.projectName}"`,
            time: 'Just now',
            type: 'success'
          },
          ...prev
        ]);

        setSelectedProjectId(newProjId);
        setActiveTab('viewer');
      } catch (err) {
        console.error(err);
      } finally {
        setIsAnalyzing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Update rates/quantities in BOQ table
  const handleMaterialChange = (index: number, field: 'quantity' | 'rate', value: number) => {
    if (!selectedProjectId) return;
    
    setMaterialsDb(prev => {
      const currentList = [...(prev[selectedProjectId] || [])];
      if (!currentList[index]) return prev;
      
      const item = { ...currentList[index] };
      item[field] = value;
      item.cost = Math.round(item.quantity * item.rate);
      currentList[index] = item;
      
      return { ...prev, [selectedProjectId]: currentList };
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', width: '100%' }}>
      {/* 1. SPLASH SCREEN */}
      {activeScreen === 'splash' && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: '#05070B',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          color: 'white',
          padding: 20
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{
              width: 48,
              height: 48,
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #1E90FF, #FF6B35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: 24,
              boxShadow: 'var(--shadow-glow)'
            }}>B</div>
            <div style={{ fontSize: 32, fontWeight: 800, letterSpacing: -1 }}>Blueprint<span style={{ color: '#FF6B35' }}>IQ</span></div>
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 40, letterSpacing: 0.5 }}>
            From Blueprint to Build Intelligence.
          </div>
          
          <div style={{ width: 240, height: 4, background: '#111827', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{
              width: `${splashProgress}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #1E90FF, #FF6B35)',
              transition: 'width 0.1s ease'
            }} />
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 12 }}>
            Initializing construction brain... {splashProgress}%
          </div>
        </div>
      )}

      {/* 2. ONBOARDING SCREEN */}
      {activeScreen === 'onboarding' && (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          backgroundColor: '#05070B'
        }}>
          <div className="card" style={{ maxWidth: 800, width: '100%', border: '1px solid var(--border-color)', background: 'var(--bg-card)' }}>
            <div style={{ textAlign: 'center', marginBottom: 32 }}>
              <span className="badge badge-orange" style={{ marginBottom: 12 }}>Platform Onboarding</span>
              <h2 className="heading-xl">Welcome to BlueprintIQ</h2>
              <p style={{ color: 'var(--text-secondary)', marginTop: 8, fontSize: 15 }}>
                Select your industry profile to calibrate our AI construction models.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 32 }}>
              {[
                { role: 'Architect', desc: 'Space utilization, solar ratings, design optimization.' },
                { role: 'Civil Engineer', desc: 'BOQ calculations, concrete rates, materials ratios.' },
                { role: 'Builder', desc: 'Labor schedules, subcontractor cost, timelines.' },
                { role: 'Contractor', desc: 'Equipment logistics, materials counts, markups.' },
                { role: 'Home Owner', desc: 'Total cost compare, best layout recommendation.' }
              ].map((item) => (
                <div 
                  key={item.role} 
                  className={`wizard-card ${userRole === item.role ? 'active' : ''}`}
                  onClick={() => setUserRole(item.role)}
                  style={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: 16 }}>{item.role}</span>
                    {userRole === item.role && <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: 'var(--accent-blue)' }} />}
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6 }}>{item.desc}</p>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <div style={{ width: 16, height: 4, borderRadius: 2, background: 'var(--accent-blue)' }} />
                <div style={{ width: 8, height: 4, borderRadius: 2, background: 'var(--border-color)' }} />
                <div style={{ width: 8, height: 4, borderRadius: 2, background: 'var(--border-color)' }} />
              </div>
              <button 
                className="btn btn-primary"
                onClick={() => handleOnboardingNext(userRole)}
              >
                Continue <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. AUTH SCREEN (LOGIN & SIGNUP) */}
      {activeScreen === 'auth' && (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          backgroundColor: '#05070B',
          backgroundImage: 'radial-gradient(circle at top right, rgba(30, 144, 255, 0.08), transparent)'
        }}>
          <div className="card glass" style={{ maxWidth: 440, width: '100%', padding: 32 }}>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: '8px', background: 'linear-gradient(135deg, #1E90FF, #FF6B35)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 800, fontSize: 18 }}>B</div>
                <div style={{ fontSize: 22, fontWeight: 800 }}>Blueprint<span style={{ color: '#FF6B35' }}>IQ</span></div>
              </div>
              <h3 className="heading-md" style={{ color: 'var(--text-primary)' }}>
                {authMode === 'login' ? 'Access Enterprise Portal' : 'Create Startup Account'}
              </h3>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                Profile Configured: <span style={{ color: 'var(--accent-blue)', fontWeight: 600 }}>{userRole}</span>
              </p>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); setActiveScreen('dashboard'); }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {authMode === 'signup' && (
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input type="text" className="form-input" placeholder="Sarah Jenkins" defaultValue={userName} onChange={(e) => setUserName(e.target.value)} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Email address</label>
                <input type="email" className="form-input" placeholder="sarah.architect@google.com" defaultValue={userEmail} onChange={(e) => setUserEmail(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input type="password" className="form-input" placeholder="••••••••" defaultValue="demopassword" />
              </div>

              <button type="submit" className="btn btn-primary" style={{ marginTop: 8 }}>
                {authMode === 'login' ? 'Sign In' : 'Register Plan'}
              </button>
            </form>

            <div style={{ height: 1, backgroundColor: 'var(--border-color)', margin: '20px 0' }} />

            <button 
              className="btn btn-orange" 
              onClick={handleDemoLogin}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}
            >
              <Sparkles size={16} /> Billion-Dollar Demo Access
            </button>

            <div style={{ textAlign: 'center', marginTop: 18, fontSize: 12, color: 'var(--text-secondary)' }}>
              {authMode === 'login' ? (
                <span>New to BlueprintIQ? <a href="#" style={{ color: 'var(--accent-blue)', textDecoration: 'none' }} onClick={() => setAuthMode('signup')}>Create account</a></span>
              ) : (
                <span>Have an account? <a href="#" style={{ color: 'var(--accent-blue)', textDecoration: 'none' }} onClick={() => setAuthMode('login')}>Sign in</a></span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. DASHBOARD SHELL & 16 CORE SUBVIEWS */}
      {activeScreen === 'dashboard' && (
        <div className="app-container">
          
          {/* SIDEBAR NAVIGATION */}
          <aside className="glass" style={{
            position: 'fixed',
            top: 0,
            left: 0,
            bottom: 0,
            width: 260,
            borderRight: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 100,
            padding: '24px 16px',
            background: 'rgba(11, 14, 23, 0.95)'
          }}>
            {/* Logo */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28, padding: '0 8px' }}>
              <div style={{
                width: 32,
                height: 32,
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #1E90FF, #FF6B35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                color: 'white',
                fontSize: 16
              }}>B</div>
              <div>
                <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: -0.5 }}>Blueprint<span style={{ color: '#FF6B35' }}>IQ</span></span>
                <div style={{ fontSize: 8, color: 'var(--text-muted)', letterSpacing: 0.3, textTransform: 'uppercase' }}>Build Intelligence</div>
              </div>
            </div>

            {/* Navigation links */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 24, overflowY: 'auto' }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', paddingLeft: 8, marginBottom: 8, letterSpacing: 0.5 }}>Overview</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <button onClick={() => setActiveTab('home')} className={`btn ${activeTab === 'home' ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start', padding: '8px 12px' }}>
                    <Home size={16} /> Dashboard
                  </button>
                  <button onClick={() => setActiveTab('upload')} className={`btn ${activeTab === 'upload' ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start', padding: '8px 12px' }}>
                    <Upload size={16} /> Upload Blueprint
                  </button>
                </div>
              </div>

              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', paddingLeft: 8, marginBottom: 8, letterSpacing: 0.5 }}>Analysis Suite</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <button onClick={() => setActiveTab('viewer')} className={`btn ${activeTab === 'viewer' ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start', padding: '8px 12px' }}>
                    <Eye size={16} /> Blueprint Viewer
                  </button>
                  <button onClick={() => setActiveTab('materials')} className={`btn ${activeTab === 'materials' ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start', padding: '8px 12px' }}>
                    <FileSpreadsheet size={16} /> Material Estimation
                  </button>
                  <button onClick={() => setActiveTab('cost')} className={`btn ${activeTab === 'cost' ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start', padding: '8px 12px' }}>
                    <BarChart3 size={16} /> Construction Cost
                  </button>
                  <button onClick={() => setActiveTab('timeline')} className={`btn ${activeTab === 'timeline' ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start', padding: '8px 12px' }}>
                    <Calendar size={16} /> Gantt Schedule
                  </button>
                  <button onClick={() => setActiveTab('sustainability')} className={`btn ${activeTab === 'sustainability' ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start', padding: '8px 12px' }}>
                    <Leaf size={16} /> Sustainability
                  </button>
                </div>
              </div>

              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', paddingLeft: 8, marginBottom: 8, letterSpacing: 0.5 }}>Advanced</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <button onClick={() => setActiveTab('comparison')} className={`btn ${activeTab === 'comparison' ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start', padding: '8px 12px' }}>
                    <Scale size={16} /> Comparison Engine
                  </button>
                  <button onClick={() => setActiveTab('reports')} className={`btn ${activeTab === 'reports' ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start', padding: '8px 12px' }}>
                    <FileText size={16} /> Reports Hub
                  </button>
                  <button onClick={() => setActiveTab('history')} className={`btn ${activeTab === 'history' ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start', padding: '8px 12px' }}>
                    <Clock size={16} /> Project History
                  </button>
                </div>
              </div>

              <div>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', paddingLeft: 8, marginBottom: 8, letterSpacing: 0.5 }}>System & Settings</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <button onClick={() => setActiveTab('notifications')} className={`btn ${activeTab === 'notifications' ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start', padding: '8px 12px', width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Bell size={16} /> Notifications</span>
                      <span className="badge badge-orange" style={{ fontSize: 9 }}>{notifications.length}</span>
                    </div>
                  </button>
                  <button onClick={() => setActiveTab('subscription')} className={`btn ${activeTab === 'subscription' ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start', padding: '8px 12px' }}>
                    <CreditCard size={16} /> Subscription
                  </button>
                  <button onClick={() => setActiveTab('settings')} className={`btn ${activeTab === 'settings' ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start', padding: '8px 12px' }}>
                    <Settings size={16} /> API Settings
                  </button>
                  <button onClick={() => setActiveTab('profile')} className={`btn ${activeTab === 'profile' ? 'btn-primary' : 'btn-secondary'}`} style={{ justifyContent: 'flex-start', padding: '8px 12px' }}>
                    <User size={16} /> User Profile
                  </button>
                </div>
              </div>
            </div>

            {/* Logout footer */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 16, marginTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  fontSize: 12
                }}>{userName.split(' ').map(n=>n[0]).join('')}</div>
                <div style={{ maxWidth: 120 }}>
                  <div style={{ fontWeight: 600, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{userName}</div>
                  <div style={{ fontSize: 9, color: 'var(--text-secondary)' }}>{userRole}</div>
                </div>
              </div>
              <button 
                onClick={() => setActiveScreen('auth')}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            </div>
          </aside>

          {/* MAIN PAGE AREA */}
          <main className="main-content">
            
            {/* TOP BAR / HEADER */}
            <header style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px solid var(--border-color)',
              paddingBottom: 16,
              marginBottom: 24,
              flexWrap: 'wrap',
              gap: 12
            }}>
              <div>
                <h1 className="heading-lg" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {activeTab === 'home' && "Platform Dashboard"}
                  {activeTab === 'upload' && "AI Blueprint Upload"}
                  {activeTab === 'viewer' && "Interactive Blueprint Studio"}
                  {activeTab === 'materials' && "Materials Estimation & BOQ"}
                  {activeTab === 'cost' && "Project Cost Breakdowns"}
                  {activeTab === 'timeline' && "Construction Schedule Gantt"}
                  {activeTab === 'sustainability' && "Sustainability & Green Building Score"}
                  {activeTab === 'comparison' && "AI Layout Design Comparison"}
                  {activeTab === 'reports' && "BOQ & Cost Reports Hub"}
                  {activeTab === 'history' && "Project History Logs"}
                  {activeTab === 'notifications' && "System Alerts & Notifications"}
                  {activeTab === 'settings' && "Gemini Integration Configuration"}
                  {activeTab === 'profile' && "Profile Settings"}
                  {activeTab === 'subscription' && "BlueprintIQ Licenses"}
                </h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                  Selected Project: <strong style={{ color: 'var(--text-primary)' }}>{currentProject?.name}</strong> ({currentProject?.type})
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {/* Project Selector dropdown */}
                <select 
                  className="form-input" 
                  style={{ width: 'auto', background: 'var(--bg-card)', minWidth: 200 }}
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>

                {/* Gemini connection badge */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: isApiKeySet ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 107, 53, 0.1)',
                  border: `1px solid ${isApiKeySet ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 107, 53, 0.2)'}`
                }}>
                  <div style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    backgroundColor: isApiKeySet ? 'var(--accent-green)' : 'var(--accent-orange)'
                  }} />
                  <span style={{ fontSize: 11, fontWeight: 600, color: isApiKeySet ? 'var(--accent-green)' : 'var(--accent-orange)' }}>
                    {isApiKeySet ? 'Gemini 2.0 Live' : 'Simulator'}
                  </span>
                </div>
              </div>
            </header>

            {/* TAB SCREENS ROUTING */}
            <div style={{ animation: 'scaleUp 0.3s cubic-bezier(0.4, 0, 0.2, 1)', flex: 1, display: 'flex', flexDirection: 'column' }}>
              
              {/* SUBVIEW 1: HOME DASHBOARD */}
              {activeTab === 'home' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                  
                  {/* METRIC CARD ROW */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
                    <div className="card glow-blue">
                      <div style={{ color: 'var(--text-secondary)', fontSize: 12, fontWeight: 600, textTransform: 'uppercase' }}>Estimated Budget</div>
                      <div className="heading-xl" style={{ margin: '8px 0', color: 'white' }}>
                        ${currentProject ? currentProject.estimatedCost.toLocaleString() : '145,000'}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--accent-green)' }}>
                        <span style={{ fontWeight: 700 }}>+4.2%</span> adjustments this week
                      </div>
                    </div>

                    <div className="card">
                      <div style={{ color: 'var(--text-secondary)', fontSize: 12, fontWeight: 600, textTransform: 'uppercase' }}>AI Confidence Score</div>
                      <div className="heading-xl" style={{ margin: '8px 0', color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        {currentProject ? currentProject.confidenceScore : '98'}%
                        <Sparkles size={20} style={{ color: 'var(--accent-orange)' }} />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-secondary)' }}>
                        Based on {currentProject?.type} vector layout
                      </div>
                    </div>

                    <div className="card glow-orange">
                      <div style={{ color: 'var(--text-secondary)', fontSize: 12, fontWeight: 600, textTransform: 'uppercase' }}>Project Duration</div>
                      <div className="heading-xl" style={{ margin: '8px 0', color: 'var(--accent-orange)' }}>
                        {currentProject ? currentProject.durationMonths : '10'} Months
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-secondary)' }}>
                        Gantt scheduling optimized
                      </div>
                    </div>

                    <div className="card">
                      <div style={{ color: 'var(--text-secondary)', fontSize: 12, fontWeight: 600, textTransform: 'uppercase' }}>Sustainability Score</div>
                      <div className="heading-xl" style={{ margin: '8px 0', color: 'var(--accent-green)' }}>
                        {currentProject ? (MOCK_SUSTAINABILITY[currentProject.id]?.greenScore || 80) : 80}/100
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--accent-green)' }}>
                        Eco rating: {currentProject ? (MOCK_SUSTAINABILITY[currentProject.id]?.energyRating || 'A+') : 'A+'}
                      </div>
                    </div>
                  </div>

                  {/* DOUBLE COLUMN LAYOUT */}
                  <div className="grid-cols-12">
                    {/* LEFT COLUMN */}
                    <div className="col-span-8" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                      
                      {/* Active Project Overview */}
                      <div className="card">
                        <h3 className="heading-md" style={{ marginBottom: 16 }}>Project Health & Overview</h3>
                        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
                          <div style={{
                            width: 140,
                            height: 140,
                            borderRadius: '12px',
                            background: `url(${currentProject?.image || FALLBACK_BLUEPRINT}) no-repeat center`,
                            backgroundSize: 'cover',
                            border: '1px solid var(--border-color)'
                          }} />
                          <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                            <div>
                              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Built-Up Area</div>
                              <div style={{ fontWeight: 700, fontSize: 16 }}>{currentProject?.builtUpSqFt} Sq.Ft</div>
                            </div>
                            <div>
                              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Floors Count</div>
                              <div style={{ fontWeight: 700, fontSize: 16 }}>{currentProject?.floors} Level(s)</div>
                            </div>
                            <div>
                              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Status</div>
                              <div style={{ marginTop: 4 }}>
                                <span className={`badge ${currentProject?.status === 'Completed' ? 'badge-green' : 'badge-orange'}`}>
                                  {currentProject?.status}
                                </span>
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Calibrated User Role</div>
                              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--accent-blue)' }}>{userRole}</div>
                            </div>
                          </div>
                        </div>

                        {/* Quick Actions */}
                        <div style={{ borderTop: '1px solid var(--border-color)', marginTop: 20, paddingTop: 16 }}>
                          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12 }}>Quick Project Shortcuts:</div>
                          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                            <button onClick={() => setActiveTab('viewer')} className="btn btn-outline" style={{ padding: '8px 12px', fontSize: 12 }}>
                              <Eye size={14} /> View Layout Studio
                            </button>
                            <button onClick={() => setActiveTab('materials')} className="btn btn-outline" style={{ padding: '8px 12px', fontSize: 12 }}>
                              <FileSpreadsheet size={14} /> Check BOQ Materials
                            </button>
                            <button onClick={() => setActiveTab('cost')} className="btn btn-outline" style={{ padding: '8px 12px', fontSize: 12 }}>
                              <BarChart3 size={14} /> Cost Breakdown
                            </button>
                            <button onClick={() => setActiveTab('comparison')} className="btn btn-primary" style={{ padding: '8px 12px', fontSize: 12 }}>
                              <Scale size={14} /> Compare Layouts
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Today's Projects List */}
                      <div className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                          <h3 className="heading-md">Current Projects Workspace</h3>
                          <button onClick={() => setActiveTab('upload')} className="btn btn-primary" style={{ padding: '6px 12px', fontSize: 11 }}>
                            <Plus size={14} /> New Upload
                          </button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                          {projects.map((proj) => (
                            <div 
                              key={proj.id} 
                              onClick={() => setSelectedProjectId(proj.id)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: 12,
                                borderRadius: 'var(--radius-md)',
                                border: '1px solid var(--border-color)',
                                background: selectedProjectId === proj.id ? 'var(--bg-card-active)' : 'var(--bg-primary)',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <div style={{
                                  width: 40,
                                  height: 40,
                                  borderRadius: 'var(--radius-sm)',
                                  background: `url(${proj.image}) no-repeat center`,
                                  backgroundSize: 'cover',
                                  border: '1px solid var(--border-color)'
                                }} />
                                <div>
                                  <div style={{ fontWeight: 600, fontSize: 13 }}>{proj.name}</div>
                                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{proj.type} • {proj.date}</div>
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <div style={{ textAlign: 'right' }}>
                                  <div style={{ fontWeight: 700, fontSize: 13 }}>${proj.estimatedCost.toLocaleString()}</div>
                                  <span className={`badge ${proj.status === 'Completed' ? 'badge-green' : 'badge-orange'}`} style={{ fontSize: 9 }}>
                                    {proj.status}
                                  </span>
                                </div>
                                <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* RIGHT COLUMN */}
                    <div className="col-span-4" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                      
                      {/* AI Recommendations Insight Card */}
                      <div className="card" style={{ background: 'linear-gradient(135deg, #131823, #090C12)', border: '1px solid rgba(255,107,53,0.15)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                          <Sparkles style={{ color: 'var(--accent-orange)' }} size={20} />
                          <h4 className="heading-sm">AI Recommendation</h4>
                        </div>
                        <p style={{ fontSize: 12.5, color: 'var(--text-primary)', lineHeight: 1.5, marginBottom: 16 }}>
                          "Based on the analysis of <strong>{currentProject?.name}</strong>, we found that optimizing the wall layout can reduce bricks count by <strong>8%</strong>. Additionally, substituting standard Portland Cement with PPC will decrease your foundation footprint by <strong>4.2 tons</strong> of CO2."
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: 6 }}>
                            <span style={{ color: 'var(--text-secondary)' }}>Structure Rating</span>
                            <span style={{ color: 'var(--accent-green)', fontWeight: 700 }}>Excellent (A+)</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: 6 }}>
                            <span style={{ color: 'var(--text-secondary)' }}>Space Efficiency</span>
                            <span style={{ color: 'var(--accent-blue)', fontWeight: 700 }}>92% Optimized</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                            <span style={{ color: 'var(--text-secondary)' }}>Solar Potential</span>
                            <span style={{ color: 'var(--accent-orange)', fontWeight: 700 }}>Rooftop Active</span>
                          </div>
                        </div>
                      </div>

                      {/* Notifications / Alerts list */}
                      <div className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                          <h3 className="heading-sm">System Alerts</h3>
                          <span className="badge badge-blue">{notifications.length} New</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                          {notifications.slice(0, 3).map(n => (
                            <div key={n.id} style={{ display: 'flex', gap: 10, borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: 10 }}>
                              <div style={{
                                color: n.type === 'success' ? 'var(--accent-green)' : n.type === 'warning' ? 'var(--accent-orange)' : 'var(--accent-blue)',
                                marginTop: 2
                              }}>
                                <Info size={14} />
                              </div>
                              <div>
                                <div style={{ fontSize: 12, fontWeight: 600 }}>{n.title}</div>
                                <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{n.message}</p>
                                <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>{n.time}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              )}

              {/* SUBVIEW 2: UPLOAD BLUEPRINT */}
              {activeTab === 'upload' && (
                <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
                  <h3 className="heading-lg" style={{ marginBottom: 8 }}>Upload Architectural Blueprint</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: 32, maxWidth: 500, margin: '0 auto 32px' }}>
                    Drag & Drop your plans to analyze. Supported file formats: PDF, PNG, JPG, CAD Export, or Hand Sketches.
                  </p>

                  <div style={{ maxWidth: 560, margin: '0 auto' }}>
                    {isAnalyzing ? (
                      <div style={{ padding: 48, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
                        <RefreshCw size={48} className="skeleton" style={{ color: 'var(--accent-blue)', borderRadius: '50%', padding: 12 }} />
                        <h4 className="heading-sm">Gemini AI Estimating Materials...</h4>
                        <div style={{ width: '100%', height: 6, background: '#131823', borderRadius: 3, overflow: 'hidden', marginTop: 12 }}>
                          <div style={{ width: `${analysisProgress}%`, height: '100%', background: 'linear-gradient(90deg, #1E90FF, #FF6B35)', transition: 'width 0.3s ease' }} />
                        </div>
                        <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Analyzing rooms, doors, walls, and structural columns ({analysisProgress}%)</span>
                      </div>
                    ) : (
                      <label className="dropzone">
                        <input type="file" accept="image/*,application/pdf" style={{ display: 'none' }} onChange={handleFileUpload} />
                        {uploadedImage ? (
                          <div style={{ width: '100%' }}>
                            <img src={uploadedImage} alt="Uploaded Preview" style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 'var(--radius-md)', marginBottom: 12, objectFit: 'contain' }} />
                            <div style={{ fontSize: 13, color: 'var(--accent-blue)', fontWeight: 600 }}>{uploadedFileName} ready for analysis</div>
                          </div>
                        ) : (
                          <>
                            <div className="dropzone-icon">
                              <Upload size={32} />
                            </div>
                            <div>
                              <span style={{ fontWeight: 600, fontSize: 15, display: 'block', marginBottom: 4 }}>Click to upload file</span>
                              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>or drag and drop here</span>
                            </div>
                            <div style={{ display: 'flex', gap: 16, marginTop: 16 }}>
                              <span className="badge badge-gray">PDF</span>
                              <span className="badge badge-gray">CAD (DXF)</span>
                              <span className="badge badge-gray">PNG / JPG</span>
                            </div>
                          </>
                        )}
                      </label>
                    )}

                    <div style={{ marginTop: 40, textAlign: 'left' }}>
                      <h4 className="heading-sm" style={{ marginBottom: 12 }}>Upload History & Presets</h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {projects.slice(0, 2).map((p) => (
                          <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 'var(--radius-md)', background: '#0B0E17', border: '1px solid var(--border-color)' }}>
                            <span style={{ fontSize: 12, fontWeight: 500 }}>{p.name} ({p.type})</span>
                            <div style={{ display: 'flex', gap: 8 }}>
                              <button onClick={() => { setSelectedProjectId(p.id); setActiveTab('viewer'); }} className="btn btn-outline" style={{ padding: '4px 8px', fontSize: 10 }}>
                                View Analysis
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SUBVIEW 3: BLUEPRINT VIEWER & INTERACTIVE MARKERS */}
              {activeTab === 'viewer' && (
                <div className="grid-cols-12">
                  <div className="col-span-8">
                    <div className="card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                        <h3 className="heading-md">Interactive Floor Plan Overlay</h3>
                        <span className="badge badge-blue">AI Confidence: {currentProject?.confidenceScore}%</span>
                      </div>
                      
                      <div className="viewer-container">
                        <img 
                          className="blueprint-img" 
                          src={currentProject?.image || FALLBACK_BLUEPRINT} 
                          alt="Blueprint Design" 
                        />
                        {/* Interactive Overlays */}
                        <div className="viewer-overlay">
                          <div className="overlay-marker tooltip-trigger" style={{ top: '22%', left: '15%', width: '120px', height: '90px' }}>
                            Living Room (450 sq ft)
                            <div className="tooltip-box">Confidence 98% • Wall length 42ft</div>
                          </div>
                          <div className="overlay-marker tooltip-trigger" style={{ top: '22%', left: '42%', width: '90px', height: '90px' }}>
                            Kitchen (210 sq ft)
                            <div className="tooltip-box">Confidence 97% • Gas point identified</div>
                          </div>
                          <div className="overlay-marker tooltip-trigger" style={{ top: '55%', left: '15%', width: '100px', height: '110px' }}>
                            Master Bed (320 sq ft)
                            <div className="tooltip-box">Confidence 99% • Standard clearances okay</div>
                          </div>
                          <div className="overlay-marker tooltip-trigger" style={{ top: '55%', left: '45%', width: '80px', height: '80px' }}>
                            Bathroom (90 sq ft)
                            <div className="tooltip-box">Plumbing conduit aligned</div>
                          </div>
                          <div className="overlay-marker tooltip-trigger" style={{ top: '48%', left: '70%', width: '110px', height: '130px' }}>
                            Double Garage
                            <div className="tooltip-box">EV charging conduit found</div>
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 16, marginTop: 12, fontSize: 11, color: 'var(--text-secondary)', justifyContent: 'center' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><div style={{ width: 10, height: 10, background: 'rgba(255, 107, 53, 0.2)', border: '1px solid rgba(255, 107, 53, 0.6)' }} /> Room boundaries</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><div style={{ width: 10, height: 10, background: 'rgba(30, 144, 255, 0.2)', border: '1px solid rgba(30, 144, 255, 0.6)' }} /> Structural columns</span>
                      </div>
                    </div>
                  </div>

                  <div className="col-span-4" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <div className="card">
                      <h3 className="heading-sm" style={{ marginBottom: 16 }}>AI Space & Room Analysis</h3>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {(MOCK_ROOMS[currentProject?.id] || MOCK_ROOMS['proj-1']).map((room, idx) => (
                          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 10, borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 13 }}>{room.name}</div>
                              <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>Count: {room.count}</span>
                            </div>
                            <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--accent-blue)' }}>{room.area}</span>
                          </div>
                        ))}
                      </div>

                      <div style={{ marginTop: 24, borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4 }}>Total Built-up Area</div>
                        <div style={{ fontSize: 20, fontWeight: 800 }}>{currentProject?.builtUpSqFt.toLocaleString()} Sq.Ft</div>
                      </div>
                    </div>

                    <div className="card" style={{ background: 'rgba(30, 144, 255, 0.05)', borderColor: 'rgba(30,144,255,0.15)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <Sparkles size={16} style={{ color: 'var(--accent-blue)' }} />
                        <h4 style={{ fontSize: 13, fontWeight: 700 }}>AI Structural Notes</h4>
                      </div>
                      <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                        Doors and window frames are structured uniformly. Solar alignment analysis shows that roof spans are suitable for solar tile installation.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* SUBVIEW 4: MATERIAL ESTIMATION (BOQ) */}
              {activeTab === 'materials' && (
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <h3 className="heading-md">Materials bill of quantities (BOQ)</h3>
                      <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Edit rates or quantities below to update budget projections instantly.</p>
                    </div>
                    <button 
                      onClick={() => {
                        // Reset defaults
                        setMaterialsDb(MOCK_MATERIALS);
                      }}
                      className="btn btn-outline" 
                      style={{ padding: '6px 12px', fontSize: 11 }}
                    >
                      Reset Defaults
                    </button>
                  </div>

                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Category</th>
                          <th>Material Name</th>
                          <th style={{ textAlign: 'right' }}>Quantity</th>
                          <th>Unit</th>
                          <th style={{ textAlign: 'right' }}>Unit Rate ($)</th>
                          <th style={{ textAlign: 'right' }}>Calculated Cost</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(materialsDb[currentProject?.id] || []).map((m, idx) => (
                          <tr key={idx}>
                            <td>
                              <span className={`badge ${
                                m.category === 'Structure' ? 'badge-blue' : 
                                m.category === 'Finishes' ? 'badge-orange' : 
                                m.category === 'Electrical' ? 'badge-green' : 'badge-gray'
                              }`} style={{ fontSize: 9 }}>
                                {m.category}
                              </span>
                            </td>
                            <td style={{ fontWeight: 600 }}>{m.name}</td>
                            <td style={{ textAlign: 'right' }}>
                              <input 
                                type="number" 
                                className="form-input" 
                                style={{ width: 80, padding: '4px 8px', fontSize: 12, textAlign: 'right', display: 'inline' }}
                                value={m.quantity} 
                                onChange={(e) => handleMaterialChange(idx, 'quantity', parseFloat(e.target.value) || 0)}
                              />
                            </td>
                            <td style={{ color: 'var(--text-secondary)' }}>{m.unit}</td>
                            <td style={{ textAlign: 'right' }}>
                              <input 
                                type="number" 
                                className="form-input" 
                                style={{ width: 80, padding: '4px 8px', fontSize: 12, textAlign: 'right', display: 'inline' }}
                                value={m.rate} 
                                step="0.01"
                                onChange={(e) => handleMaterialChange(idx, 'rate', parseFloat(e.target.value) || 0)}
                              />
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 700 }}>
                              ${m.cost.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                        {(!materialsDb[currentProject?.id] || materialsDb[currentProject?.id].length === 0) && (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-secondary)' }}>
                              No material details generated. Please upload a design.
                            </td>
                          </tr>
                        )}
                        <tr style={{ background: '#0B0E17', fontWeight: 800 }}>
                          <td colSpan={5} style={{ textAlign: 'right', padding: 16 }}>Calculated Total Sum:</td>
                          <td style={{ textAlign: 'right', padding: 16, color: 'var(--accent-orange)', fontSize: 15 }}>
                            ${(materialsDb[currentProject?.id] || []).reduce((sum, item) => sum + item.cost, 0).toLocaleString()}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SUBVIEW 5: CONSTRUCTION COST */}
              {activeTab === 'cost' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                  <div className="grid-cols-12">
                    {/* Visual Pie Chart */}
                    <div className="col-span-6">
                      <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <h3 className="heading-md" style={{ alignSelf: 'flex-start', marginBottom: 20 }}>Cost Component Breakdown</h3>
                        
                        {/* Custom SVG Pie Chart */}
                        <div style={{ position: 'relative', width: 220, height: 220, margin: '20px 0' }}>
                          <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                            {/* Cumulative percentages to draw strokes */}
                            {/* Foundation 12.8%, Structure 35.8%, Roofing 9.8%, Interior 15.2%, Labour 8.3%, Others 18.1% */}
                            <circle cx="18" cy="18" r="15.915" fill="none" stroke="#FF6B35" strokeWidth="3" strokeDasharray="12.8 87.2" strokeDashoffset="0" />
                            <circle cx="18" cy="18" r="15.915" fill="none" stroke="#1E90FF" strokeWidth="3" strokeDasharray="35.8 64.2" strokeDashoffset="-12.8" />
                            <circle cx="18" cy="18" r="15.915" fill="none" stroke="#8B5CF6" strokeWidth="3" strokeDasharray="9.8 90.2" strokeDashoffset="-48.6" />
                            <circle cx="18" cy="18" r="15.915" fill="none" stroke="#EC4899" strokeWidth="3" strokeDasharray="15.2 84.8" strokeDashoffset="-58.4" />
                            <circle cx="18" cy="18" r="15.915" fill="none" stroke="#10B981" strokeWidth="3" strokeDasharray="8.3 91.7" strokeDashoffset="-73.6" />
                            <circle cx="18" cy="18" r="15.915" fill="none" stroke="#6B7280" strokeWidth="3" strokeDasharray="18.1 81.9" strokeDashoffset="-81.9" />
                          </svg>
                          <div style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            textAlign: 'center'
                          }}>
                            <span style={{ fontSize: 10, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Total Budget</span>
                            <div style={{ fontSize: 18, fontWeight: 800 }}>${currentProject ? currentProject.estimatedCost.toLocaleString() : '145,000'}</div>
                          </div>
                        </div>

                        {/* Legend */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, width: '100%', marginTop: 12 }}>
                          {(MOCK_COST_CATEGORIES[currentProject?.id] || MOCK_COST_CATEGORIES['proj-1']).map((item, idx) => (
                            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                              <div style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: item.color }} />
                              <span style={{ flex: 1, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{item.name}</span>
                              <span style={{ fontWeight: 700 }}>{item.percentage}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Bar Chart comparisons */}
                    <div className="col-span-6">
                      <div className="card" style={{ height: '100%' }}>
                        <h3 className="heading-md" style={{ marginBottom: 20 }}>Spend Bar Visualizations</h3>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                          {(MOCK_COST_CATEGORIES[currentProject?.id] || MOCK_COST_CATEGORIES['proj-1']).map((item, idx) => (
                            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                                <span style={{ fontWeight: 600 }}>{item.name}</span>
                                <span style={{ color: 'var(--text-secondary)' }}>${item.cost.toLocaleString()} ({item.percentage}%)</span>
                              </div>
                              <div style={{ width: '100%', height: 8, background: '#0B0E17', borderRadius: 4, overflow: 'hidden' }}>
                                <div style={{
                                  width: `${item.percentage}%`,
                                  height: '100%',
                                  backgroundColor: item.color,
                                  borderRadius: 4
                                }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SUBVIEW 6: COMPARISON ENGINE */}
              {activeTab === 'comparison' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                  
                  {/* Selectors card */}
                  <div className="card">
                    <h3 className="heading-md" style={{ marginBottom: 16 }}>Select Blueprint Designs to Compare</h3>
                    <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
                      <div style={{ flex: 1, minWidth: 200 }}>
                        <label className="form-label">Design Variant A</label>
                        <select 
                          className="form-input" 
                          value={compareId1} 
                          onChange={(e) => setCompareId1(e.target.value)}
                        >
                          {projects.map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                      </div>

                      <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-muted)', marginTop: 20 }}>VS</span>

                      <div style={{ flex: 1, minWidth: 200 }}>
                        <label className="form-label">Design Variant B</label>
                        <select 
                          className="form-input" 
                          value={compareId2} 
                          onChange={(e) => setCompareId2(e.target.value)}
                        >
                          {projects.map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                      </div>

                      <button 
                        onClick={() => {
                          setIsComparing(true);
                          setTimeout(() => setIsComparing(false), 1200);
                        }} 
                        className="btn btn-primary"
                        style={{ marginTop: 20 }}
                      >
                        Run AI Comparison
                      </button>
                    </div>
                  </div>

                  {/* Comparisons Grid Table */}
                  <div className="card">
                    <h3 className="heading-md" style={{ marginBottom: 16 }}>Technical Parameters Compare</h3>
                    
                    {isComparing ? (
                      <div style={{ padding: 48, textAlign: 'center' }}>
                        <RefreshCw className="skeleton" style={{ width: 36, height: 36, borderRadius: '50%', padding: 8 }} />
                        <p style={{ marginTop: 12 }}>Comparing space layouts and carbon parameters...</p>
                      </div>
                    ) : (
                      <div className="table-container">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Feature / Parameter</th>
                              <th>{projects.find(p=>p.id===compareId1)?.name} (A)</th>
                              <th>{projects.find(p=>p.id===compareId2)?.name} (B)</th>
                              <th>Delta / AI Variance</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td style={{ fontWeight: 600 }}>Estimated Build Cost</td>
                              <td>${(projects.find(p=>p.id===compareId1)?.estimatedCost || 145000).toLocaleString()}</td>
                              <td>${(projects.find(p=>p.id===compareId2)?.estimatedCost || 482000).toLocaleString()}</td>
                              <td style={{ color: 'var(--accent-orange)', fontWeight: 700 }}>
                                {Math.round(Math.abs((projects.find(p=>p.id===compareId1)?.estimatedCost || 145000) - (projects.find(p=>p.id===compareId2)?.estimatedCost || 482000)) / 1000)}k variance
                              </td>
                            </tr>
                            <tr>
                              <td style={{ fontWeight: 600 }}>Space Utilization</td>
                              <td>92% (High Efficiency)</td>
                              <td>84% (Medium Spans)</td>
                              <td style={{ color: 'var(--accent-green)', fontWeight: 700 }}>+8% A advantage</td>
                            </tr>
                            <tr>
                              <td style={{ fontWeight: 600 }}>Solar Readiness</td>
                              <td>High Potential (8.5 kW)</td>
                              <td>Medium Potential (30 kW)</td>
                              <td>B holds higher flat space</td>
                            </tr>
                            <tr>
                              <td style={{ fontWeight: 600 }}>Carbon Footprint (Annual)</td>
                              <td>14.2 Tons CO2</td>
                              <td>45.8 Tons CO2</td>
                              <td style={{ color: 'var(--accent-green)', fontWeight: 700 }}>A holds lower emissions</td>
                            </tr>
                            <tr>
                              <td style={{ fontWeight: 600 }}>Build Schedule Duration</td>
                              <td>10 Months</td>
                              <td>14 Months</td>
                              <td style={{ color: 'var(--accent-green)', fontWeight: 700 }}>A is 4 months faster</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Recommendations */}
                  <div className="card" style={{ background: 'linear-gradient(135deg, rgba(30,144,255,0.08), rgba(255,107,53,0.08))', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                      <Sparkles style={{ color: 'var(--accent-orange)' }} />
                      <h4 className="heading-sm">AI Recommendation Engine Response</h4>
                    </div>
                    <p style={{ lineHeight: 1.6, fontSize: 13 }}>
                      "We highly recommend <strong>{projects.find(p=>p.id===compareId1)?.name}</strong> for residential builders. It utilizes structural spans more effectively, reducing structural concrete costs by 18% compared to commercial cores. Additionally, the southern orientation guarantees an estimated 8.5 kW solar offset, saving approximately $1,200 annually on electrical utilities."
                    </p>
                  </div>
                </div>
              )}

              {/* SUBVIEW 7: CONSTRUCTION SCHEDULE GANTT */}
              {activeTab === 'timeline' && (
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <div>
                      <h3 className="heading-md">Gantt construction timeline</h3>
                      <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Calculated construction schedule based on material estimates.</p>
                    </div>
                    <span className="badge badge-orange">{currentProject ? currentProject.durationMonths : '10'} Months Duration</span>
                  </div>

                  <div className="gantt-chart">
                    <div className="gantt-header">
                      <span>Phase / Task Name</span>
                      <div className="gantt-months">
                        {Array.from({ length: 12 }).map((_, i) => (
                          <span key={i}>M{i+1}</span>
                        ))}
                      </div>
                    </div>

                    {(MOCK_TIMELINE[currentProject?.id] || MOCK_TIMELINE['proj-1']).map((task) => (
                      <div key={task.id} className="gantt-row">
                        <div className="gantt-task-name">
                          <Check size={14} style={{ color: task.progress === 100 ? 'var(--accent-green)' : 'var(--text-muted)' }} />
                          <span style={{ fontSize: 12, fontWeight: 600 }}>{task.name}</span>
                        </div>
                        <div className="gantt-timeline-bar-container">
                          {/* Grid Lines */}
                          <div className="gantt-timeline-grid-lines">
                            {Array.from({ length: 12 }).map((_, idx) => (
                              <div key={idx} className="gantt-grid-line" />
                            ))}
                          </div>
                          {/* Active Bar */}
                          <div 
                            className="gantt-bar"
                            style={{
                              gridColumnStart: Math.floor(task.startMonth) + 1,
                              gridColumnEnd: Math.floor(task.startMonth) + Math.ceil(task.duration) + 1,
                              backgroundColor: task.progress === 100 ? 'var(--accent-green)' : 'var(--accent-blue)',
                              opacity: task.progress === 100 ? 0.8 : 1
                            }}
                          >
                            {task.progress}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SUBVIEW 8: SUSTAINABILITY */}
              {activeTab === 'sustainability' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 20 }}>
                    <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                      <h4 className="heading-sm" style={{ marginBottom: 12 }}>Green Score Index</h4>
                      
                      {/* Circle Progress */}
                      <div style={{ position: 'relative', width: 120, height: 120, margin: '12px 0' }}>
                        <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%' }}>
                          <circle cx="18" cy="18" r="16" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="3" />
                          <circle cx="18" cy="18" r="16" fill="none" stroke="var(--accent-green)" strokeWidth="3" 
                            strokeDasharray={`${MOCK_SUSTAINABILITY[currentProject?.id]?.greenScore || 80} 100`} 
                          />
                        </svg>
                        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontWeight: 800, fontSize: 24 }}>
                          {MOCK_SUSTAINABILITY[currentProject?.id]?.greenScore || 80}%
                        </div>
                      </div>
                      <span className="badge badge-green" style={{ marginTop: 8 }}>Tier 1 Eco Builder</span>
                    </div>

                    <div className="card">
                      <h4 className="heading-sm" style={{ marginBottom: 16 }}>Sustainability Breakdown</h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)' }}>
                            <span>Eco Materials Utilization</span>
                            <span>{MOCK_SUSTAINABILITY[currentProject?.id]?.ecoMaterialsPercent || 40}%</span>
                          </div>
                          <div style={{ width: '100%', height: 4, background: '#0B0E17', borderRadius: 2, marginTop: 4 }}>
                            <div style={{ width: `${MOCK_SUSTAINABILITY[currentProject?.id]?.ecoMaterialsPercent || 40}%`, height: '100%', background: 'var(--accent-green)' }} />
                          </div>
                        </div>

                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)' }}>
                            <span>Solar Readiness</span>
                            <span style={{ fontWeight: 600 }}>{MOCK_SUSTAINABILITY[currentProject?.id]?.solarReady || 'High'}</span>
                          </div>
                        </div>

                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)' }}>
                            <span>Rainwater Sump</span>
                            <span style={{ fontWeight: 600 }}>{MOCK_SUSTAINABILITY[currentProject?.id]?.rainwaterHarvesting || 'Yes'}</span>
                          </div>
                        </div>

                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)' }}>
                            <span>Carbon Footprint</span>
                            <span style={{ fontWeight: 700, color: 'var(--accent-orange)' }}>
                              {MOCK_SUSTAINABILITY[currentProject?.id]?.carbonFootprint || '14.2'} tons CO2/yr
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="card" style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                    <div style={{ padding: 10, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-green)' }}>
                      <Leaf size={24} />
                    </div>
                    <div>
                      <h4 className="heading-sm" style={{ marginBottom: 6 }}>Eco Material Recommendations</h4>
                      <p style={{ color: 'var(--text-secondary)', fontSize: 12.5, lineHeight: 1.5 }}>
                        Using Portland Pozzolana Cement (PPC) reduces chemical carbon release during setting by 15% and increases structural curing lifespan by 8 years. Additionally, substituting autoclaved aerated concrete (AAC) blocks cuts brickwork weights in half, resulting in minor structural foundation cost savings.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* SUBVIEW 9: REPORTS HUB */}
              {activeTab === 'reports' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
                    
                    <div className="card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                        <div>
                          <h4 className="heading-sm">Bill of Quantities (BOQ)</h4>
                          <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>Complete materials counts, rates and pricing estimates.</p>
                        </div>
                        <FileSpreadsheet size={24} style={{ color: 'var(--accent-blue)' }} />
                      </div>
                      <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                        <button onClick={() => window.print()} className="btn btn-primary" style={{ padding: '8px 14px', fontSize: 12 }}>
                          <Download size={14} /> PDF Export
                        </button>
                        <button 
                          onClick={() => {
                            const csvContent = "data:text/csv;charset=utf-8,Category,Material Name,Quantity,Unit,Rate,Cost\n" + 
                              (materialsDb[currentProject?.id] || []).map(m => `"${m.category}","${m.name}",${m.quantity},"${m.unit}",${m.rate},${m.cost}`).join("\n");
                            const encodedUri = encodeURI(csvContent);
                            const link = document.createElement("a");
                            link.setAttribute("href", encodedUri);
                            link.setAttribute("download", `${currentProject?.name}_BOQ.csv`);
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }}
                          className="btn btn-secondary" 
                          style={{ padding: '8px 14px', fontSize: 12 }}
                        >
                          CSV Export
                        </button>
                      </div>
                    </div>

                    <div className="card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                        <div>
                          <h4 className="heading-sm">Cost Analysis Summary</h4>
                          <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>Visual charts, structural foundation pricing, and deltas.</p>
                        </div>
                        <BarChart3 size={24} style={{ color: 'var(--accent-orange)' }} />
                      </div>
                      <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                        <button onClick={() => window.print()} className="btn btn-orange" style={{ padding: '8px 14px', fontSize: 12 }}>
                          <Download size={14} /> PDF Report
                        </button>
                      </div>
                    </div>

                    <div className="card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                        <div>
                          <h4 className="heading-sm">Comparison Report</h4>
                          <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>Side-by-side design comparisons and AI recommendations.</p>
                        </div>
                        <Scale size={24} style={{ color: 'var(--accent-green)' }} />
                      </div>
                      <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                        <button onClick={() => window.print()} className="btn btn-outline" style={{ padding: '8px 14px', fontSize: 12 }}>
                          <Download size={14} /> Export Compare
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              )}

              {/* SUBVIEW 10: PROJECT HISTORY */}
              {activeTab === 'history' && (
                <div className="card">
                  <h3 className="heading-md" style={{ marginBottom: 16 }}>Calculations Audit Log</h3>
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Action Time</th>
                          <th>Project</th>
                          <th>Task Detail</th>
                          <th>Initiated By</th>
                        </tr>
                      </thead>
                      <tbody>
                        {MOCK_HISTORY.map((h) => (
                          <tr key={h.id}>
                            <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{h.time}</td>
                            <td style={{ fontWeight: 600 }}>{h.projectName}</td>
                            <td>{h.action}</td>
                            <td>
                              <span className="badge badge-gray">{h.user}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SUBVIEW 11: SYSTEM ALERTS / NOTIFICATIONS */}
              {activeTab === 'notifications' && (
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <h3 className="heading-md">Notifications Center</h3>
                    <button onClick={() => setNotifications([])} className="btn btn-outline" style={{ padding: '6px 12px', fontSize: 11 }}>
                      Clear All
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {notifications.map((n) => (
                      <div 
                        key={n.id} 
                        style={{
                          display: 'flex',
                          gap: 16,
                          padding: 16,
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border-color)',
                          background: '#0B0E17',
                          alignItems: 'center'
                        }}
                      >
                        <div style={{
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          background: n.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 107, 53, 0.1)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: n.type === 'success' ? 'var(--accent-green)' : 'var(--accent-orange)'
                        }}>
                          <Bell size={18} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{n.title}</div>
                          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{n.message}</p>
                        </div>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{n.time}</span>
                      </div>
                    ))}
                    {notifications.length === 0 && (
                      <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-secondary)' }}>
                        No new notifications.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SUBVIEW 12: API CONFIG / SETTINGS */}
              {activeTab === 'settings' && (
                <div className="card" style={{ maxWidth: 600 }}>
                  <h3 className="heading-md" style={{ marginBottom: 12 }}>Google Gemini API Configuration</h3>
                  <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 24, lineHeight: 1.5 }}>
                    BlueprintIQ integrates with the Google Gemini API to analyze blueprint images and generate material estimations. Set your API Key below. Keys are stored locally in your browser cache.
                  </p>

                  <div className="form-group" style={{ marginBottom: 20 }}>
                    <label className="form-label">Gemini API Key</label>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <input 
                        type="password" 
                        className="form-input" 
                        placeholder={isApiKeySet ? "••••••••••••••••••••••••••••" : "AIzaSy..."} 
                        value={apiKey} 
                        onChange={(e) => setApiKey(e.target.value)}
                        disabled={isApiKeySet}
                      />
                      {isApiKeySet ? (
                        <button onClick={handleDeleteApiKey} className="btn btn-danger">
                          Clear Key
                        </button>
                      ) : (
                        <button onClick={() => handleSaveApiKey(apiKey)} className="btn btn-primary">
                          Save Key
                        </button>
                      )}
                    </div>
                  </div>

                  <div style={{ 
                    padding: 14, 
                    borderRadius: 'var(--radius-md)', 
                    background: isApiKeySet ? 'rgba(16,185,129,0.06)' : 'rgba(255,107,53,0.06)',
                    border: `1px solid ${isApiKeySet ? 'rgba(16,185,129,0.15)' : 'rgba(255,107,53,0.15)'}`,
                    display: 'flex',
                    gap: 10,
                    alignItems: 'center'
                  }}>
                    <Info size={16} style={{ color: isApiKeySet ? 'var(--accent-green)' : 'var(--accent-orange)' }} />
                    <span style={{ fontSize: 11.5 }}>
                      {isApiKeySet ? (
                        <strong>Gemini Live mode enabled!</strong>
                      ) : (
                        <strong>Simulator fallback enabled.</strong>
                      )} We run client-side Gemini calls.
                    </span>
                  </div>
                </div>
              )}

              {/* SUBVIEW 13: LICENSES / SUBSCRIPTIONS */}
              {activeTab === 'subscription' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                  <div style={{ textAlign: 'center', marginBottom: 16 }}>
                    <span className="badge badge-blue">Licensing Portal</span>
                    <h3 className="heading-lg" style={{ marginTop: 8 }}>BlueprintIQ Subscription Models</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Choose the workspace capacity tailored to your operations.</p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
                    {[
                      { name: 'Free Trial', price: '$0', desc: '1 Upload/mo, mock estimates, simulator access.', active: selectedPlan === 'Free Trial' },
                      { name: 'Pro Builder', price: '$89/mo', desc: 'Unlimited uploads, custom rates, full reports.', active: selectedPlan === 'Pro Builder' },
                      { name: 'Enterprise Core', price: '$249/mo', desc: 'Multiple API keys, structural team audits, Priority SLA.', active: selectedPlan === 'Enterprise Core' }
                    ].map((plan) => (
                      <div 
                        key={plan.name} 
                        className={`card ${plan.active ? 'glow-blue' : ''}`}
                        style={{ border: plan.active ? '1px solid var(--accent-blue)' : '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 24 }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 800, fontSize: 16 }}>{plan.name}</span>
                            {plan.active && <span className="badge badge-blue" style={{ fontSize: 8 }}>Active</span>}
                          </div>
                          <div style={{ fontSize: 28, fontWeight: 800, margin: '16px 0', color: 'white' }}>{plan.price}</div>
                          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 20 }}>{plan.desc}</p>
                        </div>
                        <button 
                          onClick={() => setSelectedPlan(plan.name)} 
                          className={`btn ${plan.active ? 'btn-primary' : 'btn-outline'}`}
                          style={{ width: '100%' }}
                        >
                          {plan.active ? 'Current Plan' : 'Select Plan'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SUBVIEW 14: USER PROFILE */}
              {activeTab === 'profile' && (
                <div className="card" style={{ maxWidth: 500 }}>
                  <h3 className="heading-md" style={{ marginBottom: 20 }}>Profile Configurations</h3>
                  
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input type="text" className="form-input" value={userName} onChange={(e) => setUserName(e.target.value)} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email address</label>
                    <input type="email" className="form-input" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Assigned Engineering Role</label>
                    <select className="form-input" value={userRole} onChange={(e) => setUserRole(e.target.value)}>
                      <option value="Architect">Architect</option>
                      <option value="Civil Engineer">Civil Engineer</option>
                      <option value="Builder">Builder</option>
                      <option value="Contractor">Contractor</option>
                      <option value="Home Owner">Home Owner</option>
                    </select>
                  </div>

                  <button className="btn btn-primary" style={{ marginTop: 12 }}>
                    Save Profile
                  </button>
                </div>
              )}

            </div>
          </main>

          {/* FLOATING AI ASSISTANT OVERLAY */}
          <FloatingAssistant currentProject={currentProject} apiKey={apiKey} />

        </div>
      )}
    </div>
  );
}

export default App;
