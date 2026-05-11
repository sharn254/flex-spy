import { useState, useEffect, useMemo } from 'react';
import { auth, db, doc, setDoc, serverTimestamp, onSnapshot, collection, query, where, signInWithPopup, googleProvider, onAuthStateChanged, orderBy, limit } from '../firebase';
import { QRCodeSVG } from 'qrcode.react';
import { Battery, MapPin, Smartphone, Activity, Plus, LogOut, Shield, Trash2, ExternalLink, History as HistoryIcon, MessageSquare, Phone, AlertTriangle, Copy, Check, Radar, Globe, Cpu, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { Device, OperationType } from '../types';
import { handleFirestoreError } from '../lib/error-handler';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
  const [user, setUser] = useState<any>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [showQR, setShowQR] = useState(false);
  const [newDeviceId, setNewDeviceId] = useState('');
  const [copied, setCopied] = useState(false);

  // Simulated live traffic data for the chart
  const [trafficData, setTrafficData] = useState<any[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTrafficData(prev => {
        const newData = [...prev, { time: new Date().toLocaleTimeString(), value: Math.floor(Math.random() * 100) }];
        if (newData.length > 20) return newData.slice(1);
        return newData;
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, 'devices'), where('ownerId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const devList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Device));
      setDevices(devList);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'devices');
    });

    return () => unsubscribe();
  }, [user]);

  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [activities, setActivities] = useState<any[]>([]);

  useEffect(() => {
    if (!selectedDevice) {
      setActivities([]);
      return;
    }

    const q = query(
      collection(db, 'activity'), 
      where('deviceId', '==', selectedDevice),
      orderBy('timestamp', 'desc'),
      limit(50)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setActivities(list);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'activity');
    });

    return () => unsubscribe();
  }, [selectedDevice]);

  const login = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const logout = () => auth.signOut();

  const generateNewTracker = () => {
    const id = Math.random().toString(36).substring(2, 10);
    setNewDeviceId(id);
    setShowQR(true);
  };

  const deleteDevice = async (id: string) => {
    try {
      await setDoc(doc(db, 'devices', id), { status: 'offline' }, { merge: true });
      if (selectedDevice === id) setSelectedDevice(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `devices/${id}`);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy!', err);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4 font-mono">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full text-center space-y-8"
        >
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400">
              <Shield size={40} />
            </div>
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-zinc-100 tracking-tighter uppercase">FlexTracker</h1>
            <p className="text-zinc-500 text-sm">ADVANCED DEVICE SURVEILLANCE SYSTEM</p>
          </div>
          <button
            onClick={login}
            className="w-full py-4 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 font-bold rounded-sm transition-all uppercase tracking-widest text-xs"
          >
            Initialize Session
          </button>
        </motion.div>
      </div>
    );
  }

  const trackingUrl = `${window.location.origin}/track/${user.uid}/${newDeviceId}`;
  const activeDevice = devices.find(d => d.id === selectedDevice);

  return (
    <div className="min-h-screen bg-black text-emerald-500 font-mono p-4 md:p-8 selection:bg-emerald-500 selection:text-black relative overflow-hidden">
      {/* Matrix Background Effect */}
      <div className="absolute inset-0 pointer-events-none opacity-10">
        <div className="absolute inset-0 flex justify-around overflow-hidden">
          {[...Array(30)].map((_, i) => (
            <div
              key={i}
              className="w-px h-full bg-gradient-to-b from-transparent via-emerald-500 to-transparent animate-matrix-fall"
              style={{
                left: `${i * 3.33}%`,
                animationDelay: `${i * 0.2}s`,
                animationDuration: `${2 + Math.random() * 4}s`
              }}
            />
          ))}
        </div>
      </div>

      {/* Decorative scanline */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-transparent via-emerald-500/5 to-transparent h-1 w-full animate-scanline z-50" />

      <header className="max-w-7xl mx-auto flex justify-between items-center mb-12 border-b-2 border-emerald-900/30 pb-6 relative z-10">
        <div className="absolute -bottom-[2px] left-0 w-24 h-[2px] bg-emerald-500 shadow-[0_0_10px_#10b981]" />
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-none bg-emerald-900/20 border border-emerald-500/50 flex items-center justify-center text-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
            <Activity size={20} className="animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-[0.2em] uppercase text-emerald-500">FlexTracker v3.0</h1>
            <p className="text-[10px] text-emerald-500/60 uppercase tracking-[0.3em]">Operator: {user.displayName || user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-8">
          <div className="hidden lg:flex gap-6">
            <div className="flex flex-col items-center">
              <span className="text-[8px] uppercase tracking-widest text-emerald-500/40">Nodes</span>
              <span className="text-xs font-black text-emerald-500">{devices.length}</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[8px] uppercase tracking-widest text-emerald-500/40">Uplink</span>
              <span className="text-xs font-black text-emerald-500">{devices.filter(d => d.status === 'online').length}</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[8px] uppercase tracking-widest text-emerald-500/40">Security</span>
              <Zap size={10} className="text-emerald-500" />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end mr-4">
              <span className="text-[8px] uppercase tracking-widest text-emerald-500/40">Node Status</span>
              <span className="text-[10px] font-bold uppercase text-emerald-500">Secure Uplink Active</span>
            </div>
            <button onClick={logout} className="p-2 text-emerald-500/50 hover:text-emerald-500 transition-all hover:scale-110">
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar / Actions */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-zinc-950 border border-emerald-900/50 p-6 rounded-none space-y-6 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
            <h2 className="text-[10px] font-black text-emerald-500/40 uppercase tracking-[0.4em] border-b border-emerald-900/20 pb-2">Operations</h2>
            <button
              onClick={generateNewTracker}
              className="w-full flex items-center justify-center gap-3 py-3 bg-emerald-900/20 hover:bg-emerald-500 hover:text-black border border-emerald-500/50 text-emerald-500 font-black transition-all uppercase tracking-[0.2em] text-[10px]"
            >
              <Plus size={16} /> Deploy Node
            </button>
          </div>

          <div className="bg-zinc-950 border border-emerald-900/50 p-6 rounded-none space-y-4">
            <h2 className="text-[10px] font-black text-emerald-500/40 uppercase tracking-[0.4em] border-b border-emerald-900/20 pb-2">Active Nodes</h2>
            <div className="space-y-2">
              {devices.map(device => (
                <button
                  key={device.id}
                  onClick={() => setSelectedDevice(device.id)}
                  className={cn(
                    "w-full text-left p-3 rounded-none border transition-all flex items-center justify-between group",
                    selectedDevice === device.id 
                      ? "bg-emerald-500 border-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.3)]" 
                      : "bg-black border-emerald-900/30 text-emerald-500/60 hover:border-emerald-500/50 hover:text-emerald-500"
                  )}
                >
                  <span className="text-[10px] font-black truncate pr-2 tracking-widest">{device.name || 'UNKNOWN_NODE'}</span>
                  <div className={cn(
                    "w-1.5 h-1.5 rounded-full transition-all",
                    device.status === 'online' 
                      ? "bg-emerald-500 shadow-[0_0_8px_#10b981] group-hover:bg-white" 
                      : "bg-zinc-800"
                  )} />
                </button>
              ))}
              {devices.length === 0 && <p className="text-[10px] text-emerald-900 text-center py-4 uppercase tracking-widest animate-pulse">No nodes detected</p>}
            </div>
          </div>

          <AnimatePresence>
            {showQR && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-zinc-950 border border-emerald-500/50 p-6 rounded-none space-y-4 shadow-[0_0_30px_rgba(16,185,129,0.1)]"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">Deployment Payload</h3>
                  <button onClick={() => setShowQR(false)} className="text-emerald-900 hover:text-emerald-500 transition-colors">✕</button>
                </div>
                <div className="bg-emerald-500 p-4 rounded-none flex justify-center">
                  <QRCodeSVG value={trackingUrl} size={200} fgColor="#000000" bgColor="#10b981" />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => copyToClipboard(trackingUrl)}
                    className="flex-1 flex items-center justify-center gap-2 py-2 bg-emerald-900/20 border border-emerald-500/30 hover:bg-emerald-900/40 text-emerald-500 text-[10px] font-black uppercase tracking-widest transition-all"
                  >
                    {copied ? <Check size={12} className="text-white" /> : <Copy size={12} />}
                    {copied ? 'Copied' : 'Copy Link'}
                  </button>
                  <a
                    href={trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-emerald-900/20 border border-emerald-500/30 hover:bg-emerald-900/40 text-emerald-500 transition-all"
                  >
                    <ExternalLink size={14} />
                  </a>
                </div>
                <p className="text-[9px] text-emerald-500/40 text-center leading-relaxed uppercase tracking-widest">
                  Scan to initialize remote node connection.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Main Content Area */}
        <div className="lg:col-span-9 space-y-6">
          {activeDevice ? (
            <div className="space-y-6">
              {/* Device Overview Header */}
              <div className="bg-zinc-950 border border-emerald-900/50 p-6 rounded-none flex flex-col md:flex-row justify-between gap-6 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500 shadow-[0_0_10px_#10b981]" />
                <div className="space-y-4 relative z-10">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-3 h-3 rounded-full",
                      activeDevice.status === 'online' ? "bg-emerald-500 shadow-[0_0_15px_#10b981]" : "bg-zinc-800"
                    )} />
                    <h2 className="text-2xl font-black tracking-[0.2em] uppercase text-emerald-500">{activeDevice.name}</h2>
                  </div>
                  <div className="flex flex-wrap gap-6">
                    <div className="flex items-center gap-2 text-emerald-500/60">
                      <Battery size={14} className="text-emerald-500" />
                      <span className="text-[10px] font-black tracking-widest">{activeDevice.batteryLevel ? `${Math.round(activeDevice.batteryLevel * 100)}%` : 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-emerald-500/60">
                      <MapPin size={14} className="text-emerald-500" />
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black tracking-widest">{activeDevice.latitude ? `${activeDevice.latitude.toFixed(4)}, ${activeDevice.longitude?.toFixed(4)}` : 'UNKNOWN'}</span>
                        {activeDevice.accuracy && (
                          <span className={cn(
                            "text-[8px] font-black uppercase tracking-[0.2em] flex items-center gap-1 mt-1",
                            activeDevice.accuracy > 100 ? "text-red-500" : "text-emerald-500"
                          )}>
                            {activeDevice.accuracy > 100 && <AlertTriangle size={8} />}
                            ±{Math.round(activeDevice.accuracy)}m Precision
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-emerald-500/60">
                      <Smartphone size={14} className="text-emerald-500" />
                      <span className="text-[10px] font-black tracking-widest truncate max-w-[200px]">{activeDevice.userAgent}</span>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => deleteDevice(activeDevice.id)}
                  className="px-4 py-2 bg-red-900/10 border border-red-900/50 text-red-500 hover:bg-red-500 hover:text-black text-[10px] font-black uppercase tracking-[0.3em] transition-all self-start"
                >
                  Terminate Node
                </button>
              </div>

              {/* Advanced Display Features Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Radar Map Simulation */}
                <div className="md:col-span-1 bg-zinc-950 border border-emerald-900/50 p-4 rounded-none h-[300px] relative overflow-hidden flex flex-col items-center justify-center">
                  <div className="absolute top-2 left-2 flex items-center gap-2">
                    <Radar size={12} className="text-emerald-500" />
                    <span className="text-[8px] font-black uppercase tracking-widest text-emerald-500/60">Tactical Radar</span>
                  </div>
                  <div className="relative w-48 h-48 border-2 border-emerald-900/30 rounded-full flex items-center justify-center">
                    <div className="absolute inset-0 border border-emerald-900/20 rounded-full scale-75" />
                    <div className="absolute inset-0 border border-emerald-900/20 rounded-full scale-50" />
                    <div className="absolute inset-0 border border-emerald-900/20 rounded-full scale-25" />
                    <div className="absolute top-1/2 left-0 w-full h-px bg-emerald-900/20" />
                    <div className="absolute left-1/2 top-0 w-px h-full bg-emerald-900/20" />
                    
                    {/* Radar Sweep */}
                    <motion.div 
                      animate={{ rotate: 360 }}
                      transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                      className="absolute inset-0 bg-gradient-to-tr from-emerald-500/20 to-transparent rounded-full origin-center"
                    />

                    {/* Target Dot */}
                    {activeDevice.latitude && (
                      <motion.div 
                        initial={{ scale: 0 }}
                        animate={{ scale: [1, 1.5, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="absolute w-3 h-3 bg-emerald-500 rounded-full shadow-[0_0_15px_#10b981] z-10"
                        style={{ 
                          top: `${50 + (Math.sin(activeDevice.latitude) * 30)}%`, 
                          left: `${50 + (Math.cos(activeDevice.longitude || 0) * 30)}%` 
                        }}
                      />
                    )}
                  </div>
                  <div className="mt-4 text-[8px] text-emerald-500/40 uppercase tracking-widest text-center">
                    Triangulating signal...
                  </div>
                </div>

                {/* Network Traffic Chart */}
                <div className="md:col-span-2 bg-zinc-950 border border-emerald-900/50 p-4 rounded-none h-[300px] flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Globe size={12} className="text-emerald-500" />
                      <span className="text-[8px] font-black uppercase tracking-widest text-emerald-500/60">Live Data Uplink (kb/s)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                      <span className="text-[8px] text-emerald-500 uppercase tracking-widest">Streaming</span>
                    </div>
                  </div>
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trafficData}>
                        <defs>
                          <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#064e3b" vertical={false} />
                        <XAxis dataKey="time" hide />
                        <YAxis hide domain={[0, 100]} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#000', border: '1px solid #064e3b', fontSize: '10px', color: '#10b981' }}
                          itemStyle={{ color: '#10b981' }}
                        />
                        <Area type="monotone" dataKey="value" stroke="#10b981" fillOpacity={1} fill="url(#colorValue)" isAnimationActive={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Data Tabs/Grids */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Activity Log */}
                <div className="bg-zinc-950 border border-emerald-900/50 rounded-none overflow-hidden flex flex-col h-[500px] shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                  <div className="p-4 border-b border-emerald-900/30 bg-emerald-900/10 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <HistoryIcon size={14} className="text-emerald-500" />
                      <h3 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">Activity Stream</h3>
                    </div>
                    <div className="flex gap-1">
                      <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse" />
                      <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse delay-75" />
                      <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse delay-150" />
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-emerald-900 scrollbar-track-black">
                    {activities.map((act) => (
                      <div key={act.id} className="flex gap-4 text-[10px] group">
                        <div className="text-emerald-900 shrink-0 tabular-nums font-black group-hover:text-emerald-500 transition-colors">
                          {act.timestamp ? new Date(act.timestamp.toDate()).toLocaleTimeString([], { hour12: false }) : '--:--'}
                        </div>
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-2">
                            <span className={cn(
                              "px-2 py-0.5 rounded-none font-black uppercase text-[8px] tracking-widest border",
                              act.type === 'battery' ? "bg-emerald-900/20 text-emerald-500 border-emerald-500/30" :
                              act.type === 'network' ? "bg-blue-900/20 text-blue-400 border-blue-500/30" :
                              act.type === 'call' ? "bg-red-900/20 text-red-500 border-red-500/30" :
                              "bg-zinc-900 text-zinc-500 border-zinc-800"
                            )}>
                              {act.type}
                            </span>
                          </div>
                          <p className="text-emerald-500/80 leading-relaxed tracking-wide uppercase text-[9px]">{act.description}</p>
                          {act.metadata?.analysis && (
                            <div className="mt-2 p-3 bg-black border border-emerald-900/50 text-[9px] text-emerald-500/60 italic leading-relaxed border-l-2 border-l-emerald-500">
                              <span className="text-emerald-500 font-black not-italic mr-2">ANALYSIS:</span>
                              {act.metadata.analysis}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {activities.length === 0 && <p className="text-center text-emerald-900 py-12 text-[10px] uppercase tracking-[0.4em] animate-pulse">No data packets received</p>}
                  </div>
                </div>

                {/* System Health / Intercepts */}
                <div className="space-y-6">
                  {/* System Health Dashboard */}
                  <div className="bg-zinc-950 border border-emerald-900/50 p-6 space-y-6 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                    <div className="flex items-center gap-2 border-b border-emerald-900/20 pb-2">
                      <Cpu size={14} className="text-emerald-500" />
                      <h3 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">Node Health</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <div className="flex justify-between text-[8px] uppercase tracking-widest text-emerald-500/60">
                          <span>CPU Load</span>
                          <span>{Math.floor(Math.random() * 30) + 10}%</span>
                        </div>
                        <div className="w-full h-1 bg-emerald-900/20 rounded-none overflow-hidden">
                          <div className="h-full bg-emerald-500 w-[25%]" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-[8px] uppercase tracking-widest text-emerald-500/60">
                          <span>Memory</span>
                          <span>{Math.floor(Math.random() * 20) + 40}%</span>
                        </div>
                        <div className="w-full h-1 bg-emerald-900/20 rounded-none overflow-hidden">
                          <div className="h-full bg-emerald-500 w-[45%]" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-[8px] uppercase tracking-widest text-emerald-500/60">
                          <span>Uplink</span>
                          <span>Stable</span>
                        </div>
                        <div className="w-full h-1 bg-emerald-900/20 rounded-none overflow-hidden">
                          <div className="h-full bg-emerald-500 w-[90%]" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-[8px] uppercase tracking-widest text-emerald-500/60">
                          <span>Encryption</span>
                          <span>AES-256</span>
                        </div>
                        <div className="w-full h-1 bg-emerald-900/20 rounded-none overflow-hidden">
                          <div className="h-full bg-emerald-500 w-[100%]" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-zinc-950 border border-emerald-900/50 p-6 space-y-4 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                    <div className="flex items-center justify-between border-b border-emerald-900/20 pb-2">
                      <div className="flex items-center gap-2">
                        <MessageSquare size={14} className="text-emerald-500" />
                        <h3 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">Message Intercepts</h3>
                      </div>
                      <span className="text-[8px] px-2 py-0.5 bg-red-900/20 text-red-500 border border-red-900/50 uppercase font-black tracking-widest">Restricted</span>
                    </div>
                    <div className="space-y-3 opacity-20 grayscale pointer-events-none">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="p-3 bg-black border border-emerald-900/20 space-y-1">
                          <div className="flex justify-between text-[9px] font-black text-emerald-900">
                            <span>CONTACT_{i}</span>
                            <span>12:4{i}</span>
                          </div>
                          <p className="text-[10px] text-emerald-900 italic">Encrypted communication detected...</p>
                        </div>
                      ))}
                    </div>
                    <p className="text-[8px] text-emerald-900 text-center leading-relaxed uppercase tracking-widest">
                      Node sandbox restricts direct SMS access. 
                      Requires kernel-level agent deployment.
                    </p>
                  </div>

                  <div className="bg-zinc-950 border border-emerald-900/50 p-6 space-y-4 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                    <div className="flex items-center justify-between border-b border-emerald-900/20 pb-2">
                      <div className="flex items-center gap-2">
                        <Phone size={14} className="text-emerald-500" />
                        <h3 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">Call Registry</h3>
                      </div>
                      <span className="text-[8px] px-2 py-0.5 bg-red-900/20 text-red-500 border border-red-900/50 uppercase font-black tracking-widest">Restricted</span>
                    </div>
                    <div className="space-y-3 opacity-20 grayscale pointer-events-none">
                      {[1, 2].map(i => (
                        <div key={i} className="flex items-center justify-between p-3 bg-black border border-emerald-900/20">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-emerald-900/10 flex items-center justify-center text-emerald-900 border border-emerald-900/20">
                              <Phone size={12} />
                            </div>
                            <div className="space-y-0.5">
                              <p className="text-[10px] font-black text-emerald-900 tracking-widest">+1 (555) 0192-3{i}</p>
                              <p className="text-[8px] text-emerald-900 uppercase tracking-widest">Incoming • 2m 14s</p>
                            </div>
                          </div>
                          <span className="text-[8px] text-emerald-900 font-black">YESTERDAY</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-[600px] bg-zinc-950 border-2 border-dashed border-emerald-900/20 flex flex-col items-center justify-center text-emerald-900 space-y-6">
              <div className="relative">
                <Smartphone size={80} className="opacity-10" />
                <motion.div 
                  animate={{ opacity: [0, 1, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <Shield size={40} className="text-emerald-500/20" />
                </motion.div>
              </div>
              <div className="text-center space-y-3">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] text-emerald-500/40">Select node for uplink</p>
                <div className="flex justify-center gap-1">
                  <div className="w-1 h-1 bg-emerald-900/40 rounded-full animate-bounce" />
                  <div className="w-1 h-1 bg-emerald-900/40 rounded-full animate-bounce delay-100" />
                  <div className="w-1 h-1 bg-emerald-900/40 rounded-full animate-bounce delay-200" />
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
