import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { db, doc, setDoc, serverTimestamp, addDoc, collection } from '../firebase';
import { Smartphone, ShieldCheck, Activity, Wifi, WifiOff, Battery as BatteryIcon, MapPin, MessageSquare, Phone, History, AlertTriangle, Terminal, Download, Mic, MicOff, Loader2, Globe, Skull } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { OperationType } from '../types';
import { handleFirestoreError } from '../lib/error-handler';
import { GoogleGenAI } from "@google/genai";

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export default function Tracker() {
  const { ownerId, deviceId } = useParams();
  const [status, setStatus] = useState<'initializing' | 'tracking' | 'error'>('initializing');
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>({
    battery: null,
    location: null,
    online: true
  });
  const [isIntercepting, setIsIntercepting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const lastBatteryRef = useRef<number | null>(null);

  const [isBreaching, setIsBreaching] = useState(true);
  const [breachProgress, setBreachProgress] = useState(0);
  const [scanStatus, setScanStatus] = useState('IDLE');

  useEffect(() => {
    if (isBreaching) {
      const interval = setInterval(() => {
        setBreachProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setTimeout(() => setIsBreaching(false), 1000);
            return 100;
          }
          return prev + 2;
        });
      }, 50);
      return () => clearInterval(interval);
    }
  }, [isBreaching]);

  useEffect(() => {
    if (!isBreaching) {
      const statuses = ['SCANNING_LOCAL_NODES', 'IDENTIFYING_VULNERABILITIES', 'MAPPING_TOPOLOGY', 'SNIFFING_PACKETS', 'BYPASSING_FIREWALL'];
      let i = 0;
      const interval = setInterval(() => {
        setScanStatus(statuses[i % statuses.length]);
        i++;
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [isBreaching]);

  const [crackingLogs, setCrackingLogs] = useState<string[]>([]);
  const [crackingProgress, setCrackingProgress] = useState(0);

  useEffect(() => {
    const commands = [
      'INITIALIZING BRUTEFORCE...',
      'SCANNING PORT 8080...',
      'EXPLOITING CVE-2024-3820...',
      'INJECTING SHELLCODE...',
      'ESCALATING PRIVILEGES...',
      'BYPASSING AMSI...',
      'DUMPING HASHES...',
      'CRACKING NTLM...',
      'ESTABLISHING PERSISTENCE...',
      'CLEANING LOGS...'
    ];
    
    let cmdIdx = 0;
    const interval = setInterval(() => {
      setCrackingProgress(prev => {
        if (prev >= 100) return 0;
        return prev + 1;
      });
      
      if (Math.random() > 0.7) {
        setCrackingLogs(prev => {
          const next = [...prev, `_ ${commands[cmdIdx % commands.length]}`];
          cmdIdx++;
          return next.slice(-5);
        });
      }
    }, 200);
    
    return () => clearInterval(interval);
  }, []);

  const [alerts, setAlerts] = useState<{ id: string; type: 'critical' | 'warning' | 'info'; message: string }[]>([]);

  const addAlert = (type: 'critical' | 'warning' | 'info', message: string) => {
    const id = Math.random().toString(36).substr(2, 9);
    setAlerts(prev => [{ id, type, message }, ...prev].slice(0, 3));
    setTimeout(() => {
      setAlerts(prev => prev.filter(a => a.id !== id));
    }, 5000);
  };

  useEffect(() => {
    const handleOnline = () => addAlert('info', 'Network connection restored');
    const handleOffline = () => addAlert('critical', 'Network connection lost - switching to offline buffer');
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Simulate anomalies
    const anomalyInterval = setInterval(() => {
      if (Math.random() > 0.95) {
        const anomalies = [
          'Unauthorized access attempt detected',
          'Encrypted packet mismatch',
          'Signal interference detected',
          'Remote node heartbeat irregular'
        ];
        addAlert('warning', anomalies[Math.floor(Math.random() * anomalies.length)]);
      }
    }, 10000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(anomalyInterval);
    };
  }, []);

  const logActivity = async (type: string, description: string, metadata: any = {}) => {
    if (!deviceId) return;
    try {
      await addDoc(collection(db, 'activity'), {
        deviceId,
        type,
        description,
        timestamp: serverTimestamp(),
        metadata
      });
    } catch (e) {
      console.error("Failed to log activity", e);
    }
  };

  const downloadManifest = () => {
    const manifest = {
      deviceId,
      ownerId,
      timestamp: new Date().toISOString(),
      platform: navigator.platform,
      userAgent: navigator.userAgent,
      trackingStatus: 'active',
      uplink: 'established'
    };
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omnitrack_manifest_${deviceId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    logActivity('system', 'System manifest downloaded to device');
  };

  const toggleCallIntercept = async () => {
    if (isIntercepting) {
      stopIntercept();
    } else {
      startIntercept();
    }
  };

  const startIntercept = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        analyzeAudio(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsIntercepting(true);
      logActivity('system', 'Call interception module activated');
    } catch (err) {
      console.error("Failed to start audio intercept", err);
      setError("Microphone access required for call interception simulation.");
    }
  };

  const stopIntercept = () => {
    if (mediaRecorderRef.current && isIntercepting) {
      mediaRecorderRef.current.stop();
      setIsIntercepting(false);
    }
  };

  const analyzeAudio = async (blob: Blob) => {
    setIsAnalyzing(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64Data = (reader.result as string).split(',')[1];
        
        const model = "gemini-3-flash-preview";
        const prompt = "This is a simulated intercepted phone call audio. Please transcribe the key points and analyze the sentiment and intent. Format the response as a short summary.";
        
        const response = await genAI.models.generateContent({
          model,
          contents: [
            {
              parts: [
                { text: prompt },
                { inlineData: { data: base64Data, mimeType: "audio/webm" } }
              ]
            }
          ]
        });

        const analysis = response.text || "Analysis unavailable.";
        logActivity('call', 'Intercepted call analyzed', { analysis });
        setIsAnalyzing(false);
      };
    } catch (err) {
      console.error("Gemini analysis failed", err);
      setIsAnalyzing(false);
      logActivity('error', 'Call analysis failed');
    }
  };

  useEffect(() => {
    if (!ownerId || !deviceId) {
      setStatus('error');
      setError('Invalid tracking parameters');
      return;
    }

    let interval: any;

    const startTracking = async () => {
      try {
        await updateDeviceData();
        setStatus('tracking');
        logActivity('system', 'Uplink established');

        interval = setInterval(updateDeviceData, 15000); // Every 15 seconds
      } catch (err) {
        console.error("Tracking failed", err);
        setStatus('error');
        setError('System initialization failed');
      }
    };

    const updateDeviceData = async () => {
      const battery: any = (navigator as any).getBattery ? await (navigator as any).getBattery() : null;
      
      if (battery && lastBatteryRef.current !== null && battery.level !== lastBatteryRef.current) {
        logActivity('battery', `Battery level changed to ${Math.round(battery.level * 100)}%`);
        if (battery.level < 0.2) {
          addAlert('critical', `Critical Battery: ${Math.round(battery.level * 100)}% - Node shutdown imminent`);
        } else if (battery.level < 0.4) {
          addAlert('warning', `Low Battery: ${Math.round(battery.level * 100)}% - Power saving enabled`);
        }
      }
      if (battery) lastBatteryRef.current = battery.level;

      let location = null;
      try {
        const pos: any = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { 
            timeout: 10000,
            enableHighAccuracy: true 
          });
        });
        location = { 
          lat: pos.coords.latitude, 
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy
        };
      } catch (e) {
        console.warn("Location access denied or unavailable");
      }

      const deviceData = {
        id: deviceId,
        ownerId: ownerId,
        name: `${navigator.platform} Node`,
        batteryLevel: battery ? battery.level : null,
        isCharging: battery ? battery.charging : null,
        latitude: location ? location.lat : null,
        longitude: location ? location.lng : null,
        accuracy: location ? location.accuracy : null,
        lastActive: serverTimestamp(),
        status: 'online',
        userAgent: navigator.userAgent
      };

      setData({
        battery: battery ? { level: battery.level, charging: battery.charging } : null,
        location,
        online: navigator.onLine
      });

      try {
        await setDoc(doc(db, 'devices', deviceId), deviceData, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `devices/${deviceId}`);
      }
    };

    startTracking();

    const handleOffline = () => {
      setData(prev => ({ ...prev, online: false }));
      logActivity('network', 'Device went offline');
      setDoc(doc(db, 'devices', deviceId), { status: 'offline' }, { merge: true });
    };

    const handleOnline = () => {
      setData(prev => ({ ...prev, online: true }));
      logActivity('network', 'Device back online');
      setDoc(doc(db, 'devices', deviceId), { status: 'online' }, { merge: true });
    };

    window.addEventListener('beforeunload', handleOffline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      clearInterval(interval);
      window.removeEventListener('beforeunload', handleOffline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [ownerId, deviceId]);

  return (
    <div className="min-h-screen bg-black text-emerald-500 font-mono flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Real-time Alerts Overlay */}
      <div className="fixed top-6 right-6 z-[100] space-y-3 w-full max-w-[300px]">
        <AnimatePresence>
          {alerts.map(alert => (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 50, scale: 0.9 }}
              className={cn(
                "p-4 border-2 flex items-start gap-3 shadow-[0_0_20px_rgba(0,0,0,0.5)] relative overflow-hidden",
                alert.type === 'critical' ? "bg-red-950/40 border-red-500 text-red-500" :
                alert.type === 'warning' ? "bg-amber-950/40 border-amber-500 text-amber-500" :
                "bg-emerald-950/40 border-emerald-500 text-emerald-500"
              )}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-scanline pointer-events-none" />
              <AlertTriangle size={18} className="shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-widest">
                  {alert.type === 'critical' ? 'CRITICAL_ALERT' : alert.type === 'warning' ? 'SYSTEM_ANOMALY' : 'STATUS_UPDATE'}
                </p>
                <p className="text-[9px] leading-relaxed font-bold uppercase">{alert.message}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {isBreaching && (
          <motion.div 
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center p-8 space-y-8"
          >
            <div className="relative">
              <Skull size={80} className="text-emerald-500 animate-pulse" />
              <motion.div 
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute inset-0 bg-emerald-500/20 blur-2xl rounded-full"
              />
            </div>
            <div className="w-full max-w-xs space-y-4">
              <div className="flex justify-between text-[10px] font-black uppercase tracking-[0.3em]">
                <span>Breaching System</span>
                <span>{breachProgress}%</span>
              </div>
              <div className="h-2 bg-emerald-900/20 border border-emerald-500/30 p-0.5">
                <motion.div 
                  className="h-full bg-emerald-500 shadow-[0_0_15px_#10b981]"
                  style={{ width: `${breachProgress}%` }}
                />
              </div>
              <div className="text-[8px] text-emerald-900 uppercase tracking-widest text-center animate-pulse">
                _ INITIALIZING_KERNEL_EXPLOIT...
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Matrix Background Effect */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute inset-0 flex justify-around overflow-hidden">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="w-px h-full bg-gradient-to-b from-transparent via-emerald-500 to-transparent animate-matrix-fall"
              style={{
                left: `${i * 5}%`,
                animationDelay: `${i * 0.3}s`,
                animationDuration: `${1.5 + Math.random() * 2.5}s`
              }}
            />
          ))}
        </div>
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-sm w-full bg-zinc-950 border-2 border-emerald-900/30 rounded-none p-8 space-y-8 relative overflow-hidden shadow-[0_0_100px_rgba(16,185,129,0.05)]"
      >
        {/* Decorative scanline */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-transparent via-emerald-500/5 to-transparent h-1 w-full animate-scanline z-20" />
        
        {/* Decorative Corners */}
        <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-emerald-500" />
        <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-emerald-500" />
        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-emerald-500" />
        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-emerald-500" />

        {/* Background Glow */}
        <div className={cn(
          "absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 blur-[80px] pointer-events-none transition-colors duration-1000",
          data.online ? "bg-emerald-500/20" : "bg-red-500/20"
        )} />

        {/* Offline Overlay */}
        <AnimatePresence>
          {!data.online && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center space-y-6"
            >
              <div className="w-20 h-20 rounded-none bg-red-950/20 border-2 border-red-500 flex items-center justify-center text-red-500 shadow-[0_0_20px_rgba(239,68,68,0.3)]">
                <WifiOff size={40} />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-black text-red-500 uppercase tracking-tighter italic">LINK_SEVERED</h2>
                <p className="text-[10px] text-red-900 uppercase font-black tracking-[0.3em] leading-relaxed">
                  CRITICAL: Network connection lost. Re-establish uplink to resume data extraction.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-col items-center text-center space-y-6">
          <div className={cn(
            "w-20 h-20 rounded-none border-2 flex items-center justify-center transition-all duration-1000 shadow-inner",
            data.online 
              ? "bg-emerald-950/20 border-emerald-500 text-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.2)]" 
              : "bg-red-950/20 border-red-500 text-red-500 shadow-[0_0_30px_rgba(239,68,68,0.2)]"
          )}>
            {status === 'tracking' ? (
              data.online ? <ShieldCheck size={40} /> : <WifiOff size={40} />
            ) : (
              <Activity size={40} className="animate-pulse" />
            )}
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black tracking-tighter uppercase italic text-emerald-500">FLEX_NODE_ACTIVE</h1>
            <div className="flex items-center justify-center gap-2">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
              <p className="text-[10px] text-emerald-900 font-black uppercase tracking-[0.4em]">
                {status === 'tracking' ? 'SECURE_UPLINK_ESTABLISHED' : 'INITIALIZING_UPLINK...'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-black border-2 border-emerald-900/30 p-4 rounded-none space-y-2 relative group">
            <div className="absolute top-0 left-0 w-1 h-1 bg-emerald-500" />
            <p className="text-[9px] text-emerald-900 font-black uppercase tracking-widest flex items-center gap-2">
              <BatteryIcon size={12} className="text-emerald-500" /> POWER_CELL
            </p>
            <p className="text-lg font-black text-emerald-500">
              {data.battery ? `${Math.round(data.battery.level * 100)}%` : '---'}
              {data.battery?.charging && <span className="ml-1 text-emerald-400 text-[10px] animate-pulse">⚡</span>}
            </p>
          </div>
          <div className="bg-black border-2 border-emerald-900/30 p-4 rounded-none space-y-2 relative">
            <div className="absolute top-0 right-0 w-1 h-1 bg-emerald-500" />
            <p className="text-[9px] text-emerald-900 font-black uppercase tracking-widest flex items-center gap-2">
              <Wifi size={12} className="text-emerald-500" /> NETWORK_STATUS
            </p>
            <p className={cn(
              "text-lg font-black",
              data.online ? "text-emerald-500" : "text-red-500"
            )}>
              {data.online ? 'ONLINE' : 'OFFLINE'}
            </p>
          </div>
          <div className="col-span-2 bg-black border-2 border-emerald-900/30 p-4 rounded-none space-y-3 relative">
            <div className="absolute bottom-0 left-0 w-1 h-1 bg-emerald-500" />
            <div className="flex justify-between items-center">
              <p className="text-[9px] text-emerald-900 font-black uppercase tracking-widest flex items-center gap-2">
                <MapPin size={12} className="text-emerald-500" /> GEOLOCATION_COORDS
              </p>
              {data.location?.accuracy && (
                <div className={cn(
                  "flex items-center gap-1 text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 border",
                  data.location.accuracy > 100 ? "text-amber-500 border-amber-900/50 bg-amber-950/20" : "text-emerald-500 border-emerald-900/50 bg-emerald-950/20"
                )}>
                  {data.location.accuracy > 100 && <AlertTriangle size={8} />}
                  ±{Math.round(data.location.accuracy)}M
                </div>
              )}
            </div>
            <p className="text-xs font-black text-emerald-500 tracking-wider truncate bg-emerald-950/10 p-2 border border-emerald-900/20">
              {data.location ? `${data.location.lat.toFixed(6)}, ${data.location.lng.toFixed(6)}` : 'AWAITING_PERMISSION'}
            </p>
          </div>
        </div>

        {/* Hacking Tool Simulation UI */}
        <div className="bg-black border-2 border-emerald-900/30 rounded-none p-4 space-y-4 relative">
          <div className="flex items-center justify-between border-b border-emerald-900/30 pb-2">
            <div className="flex items-center gap-2">
              <Terminal size={14} className="text-emerald-500" />
              <span className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">System Cracking Tool</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-1 h-1 bg-red-500 rounded-full animate-pulse" />
              <span className="text-[8px] text-red-500 font-bold uppercase">Active Exploit</span>
            </div>
          </div>
          
          <div className="space-y-3">
            <div className="flex justify-between text-[8px] font-black uppercase tracking-widest text-emerald-500/60">
              <span>Cracking Target: {deviceId.slice(0, 12)}</span>
              <span>{crackingProgress}%</span>
            </div>
            <div className="h-1.5 bg-emerald-900/20 border border-emerald-500/30 p-0.5">
              <motion.div 
                className="h-full bg-emerald-500 shadow-[0_0_10px_#10b981]"
                initial={{ width: 0 }}
                animate={{ width: `${crackingProgress}%` }}
              />
            </div>
            
            <div className="bg-zinc-950 border border-emerald-900/50 p-3 h-24 overflow-hidden font-mono text-[7px] text-emerald-500/40 uppercase leading-relaxed">
              <AnimatePresence mode="popLayout">
                {crackingLogs.map((log, i) => (
                  <motion.p 
                    key={`${log}-${i}`}
                    initial={{ opacity: 0, x: -5 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {log}
                  </motion.p>
                ))}
              </AnimatePresence>
              <p className="animate-pulse text-emerald-500">_ AWAITING_KERNEL_RESPONSE...</p>
            </div>
          </div>
        </div>

        {/* Network Scan Simulation */}
        <div className="bg-black border-2 border-emerald-900/30 rounded-none p-4 space-y-4 relative">
          <div className="flex items-center justify-between border-b border-emerald-900/30 pb-2">
            <div className="flex items-center gap-2">
              <Globe size={14} className="text-emerald-500" />
              <span className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">Network Scan</span>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {Array.from({ length: 12 }).map((_, i) => (
              <motion.div 
                key={i}
                animate={{ 
                  opacity: [0.1, 1, 0.1],
                  backgroundColor: ["rgba(16,185,129,0.1)", "rgba(16,185,129,0.4)", "rgba(16,185,129,0.1)"]
                }}
                transition={{ duration: 0.5 + Math.random(), repeat: Infinity }}
                className="h-4 bg-emerald-900/20 border border-emerald-500/20"
              />
            ))}
          </div>
          <div className="flex items-center justify-center gap-2">
            <div className="w-1 h-1 bg-emerald-500 rounded-full animate-ping" />
            <p className="text-[7px] text-emerald-500 font-black uppercase tracking-[0.2em]">{scanStatus}</p>
          </div>
        </div>

        {/* Call Intercept UI */}
        <div className="bg-black border-2 border-emerald-900/30 rounded-none p-4 space-y-4 relative">
          <div className="flex items-center justify-between border-b border-emerald-900/30 pb-2">
            <div className="flex items-center gap-2">
              <Phone size={14} className={cn(isIntercepting ? "text-red-500 animate-pulse" : "text-emerald-900")} />
              <span className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">Call Intercept Module</span>
            </div>
            {isAnalyzing && <Loader2 size={12} className="text-emerald-500 animate-spin" />}
          </div>
          
          <button
            onClick={toggleCallIntercept}
            disabled={isAnalyzing}
            className={cn(
              "w-full py-3 rounded-none text-[10px] font-black uppercase tracking-[0.4em] transition-all flex items-center justify-center gap-3 border-2",
              isIntercepting 
                ? "bg-red-950/20 border-red-500 text-red-500 shadow-[0_0_20px_rgba(239,68,68,0.2)]" 
                : "bg-emerald-950/10 border-emerald-900/50 text-emerald-900 hover:text-emerald-500 hover:border-emerald-500"
            )}
          >
            {isIntercepting ? <MicOff size={14} /> : <Mic size={14} />}
            {isIntercepting ? "STOP_INTERCEPTION" : "START_INTERCEPT"}
          </button>

          <div className="bg-emerald-950/5 p-2 border border-emerald-900/10">
            <p className="text-[7px] text-emerald-900 uppercase font-black tracking-[0.2em] leading-tight text-center">
              {isIntercepting 
                ? "RECORDING_AUDIO_STREAM_FOR_AI_EXTRACTION..." 
                : isAnalyzing 
                  ? "GEMINI_AI_ANALYZING_INTERCEPTED_DATA_PACKETS..." 
                  : "AWAITING_TRIGGER_FOR_VOICE_DATA_EXTRACTION."}
            </p>
          </div>
        </div>

        <div className="pt-4 space-y-4">
          <button 
            onClick={downloadManifest}
            className="w-full flex items-center justify-center gap-3 py-3 bg-emerald-950/10 hover:bg-emerald-500 hover:text-black text-emerald-500 text-[10px] font-black uppercase tracking-[0.4em] rounded-none border-2 border-emerald-500 transition-all shadow-[0_0_20px_rgba(16,185,129,0.1)]"
          >
            <Download size={14} /> DOWNLOAD_MANIFEST
          </button>
          <div className="p-3 border border-emerald-900/20 bg-emerald-950/5">
            <p className="text-[8px] text-emerald-900 font-black uppercase tracking-[0.25em] leading-relaxed text-center">
              WARNING: THIS NODE IS UNDER OMNITRACK SURVEILLANCE. 
              DO NOT TERMINATE SESSION TO MAINTAIN DATA FLOW.
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-red-950/20 border-2 border-red-500 p-4 rounded-none text-red-500 text-[10px] text-center font-black uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(239,68,68,0.1)]">
            ERROR: {error}
          </div>
        )}
      </motion.div>

      <div className="mt-12 flex items-center gap-3 text-emerald-900 font-black">
        <Smartphone size={16} className="text-emerald-500" />
        <span className="text-[11px] uppercase tracking-[0.5em]">NODE_ID: {deviceId}</span>
      </div>
    </div>
  );
}
