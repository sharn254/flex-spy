import { useState, useEffect } from 'react';
import { auth, db, doc, getDoc, setDoc, updateDoc } from '../firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { Terminal, ShieldAlert, Lock, CreditCard, Loader2, Skull, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';

interface UserData {
  uid: string;
  role: 'admin' | 'sub-admin' | 'user';
  isPaid: boolean;
  email: string;
}

export default function Gate({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [view, setView] = useState<'login' | 'gate' | 'payment'>('login');
  const [paymentMessage, setPaymentMessage] = useState('');
  const [isInitializing, setIsInitializing] = useState(false);
  const [initProgress, setInitProgress] = useState(0);
  const [initLog, setInitLog] = useState('');

  useEffect(() => {
    if (isInitializing) {
      const logs = [
        'ESTABLISHING SECURE TUNNEL...',
        'BYPASSING REGIONAL FIREWALLS...',
        'INJECTING ROOT CERTIFICATES...',
        'SYNCHRONIZING SATELLITE UPLINK...',
        'DECRYPTING NODE MANIFEST...',
        'INITIALIZING SURVEILLANCE ENGINE...',
        'READY.'
      ];
      let logIdx = 0;
      const interval = setInterval(() => {
        setInitProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setTimeout(() => {
              setIsInitializing(false);
              setView('gate'); // This will trigger the final return children logic
            }, 1000);
            return 100;
          }
          if (prev % 15 === 0 && logIdx < logs.length) {
            setInitLog(logs[logIdx]);
            logIdx++;
          }
          return prev + 1;
        });
      }, 40);
      return () => clearInterval(interval);
    }
  }, [isInitializing]);

  const [sessionVerified, setSessionVerified] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const docRef = doc(db, 'users', u.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setUserData(docSnap.data() as UserData);
        } else {
          const newData: UserData = {
            uid: u.uid,
            role: 'user',
            isPaid: false,
            email: u.email || '',
          };
          await setDoc(docRef, newData);
          setUserData(newData);
        }
        // Start initialization sequence only if paid
        if (docSnap.exists() && (docSnap.data() as UserData).isPaid) {
          setIsInitializing(true);
        } else {
          setView('gate');
        }
      } else {
        setView('login');
        setSessionVerified(false);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (err) {
      setError('Login failed. Access denied.');
    }
  };

  const verifyAccess = async () => {
    if (!userData) return;

    // Admin check
    if (password === 'flex254') {
      await updateDoc(doc(db, 'users', userData.uid), { role: 'admin', isPaid: true });
      setUserData({ ...userData, role: 'admin', isPaid: true });
      setSessionVerified(true);
      return;
    }

    // Sub-admin check (requires payment first)
    if (userData.isPaid && password === 'shadow_node_2026') {
       await updateDoc(doc(db, 'users', userData.uid), { role: 'sub-admin' });
       setUserData({ ...userData, role: 'sub-admin' });
       setSessionVerified(true);
       return;
    }

    // Regular paid user check
    if (userData.isPaid && password === 'flex_access_2026') {
      setSessionVerified(true);
      return;
    }

    if (!userData.isPaid) {
      setView('payment');
    } else {
      setError('Invalid password. Access denied.');
    }
  };

  const confirmPayment = async () => {
    if (!userData) return;
    // Validate transaction message contains "Stephen Mutua" and looks like a valid confirmation
    const msg = paymentMessage.toUpperCase();
    if (msg.includes('STEPHEN MUTUA') && (msg.includes('CONFIRMED') || msg.includes('RECEIVED'))) {
      try {
        await updateDoc(doc(db, 'users', userData.uid), { isPaid: true, lastPaymentMessage: paymentMessage });
        setUserData({ ...userData, isPaid: true });
        setIsInitializing(true); // Re-initialize after payment
        setError('');
      } catch (err) {
        console.error("Payment update failed", err);
        setError('System error during activation. Contact support.');
      }
    } else {
      setError('Invalid transaction message. Must be a valid confirmation for Stephen Mutua.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center font-mono">
        <div className="text-emerald-500 flex flex-col items-center gap-4">
          <Loader2 className="animate-spin" size={48} />
          <p className="animate-pulse tracking-[0.2em] uppercase text-xs">Decrypting Access...</p>
        </div>
      </div>
    );
  }

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-black text-emerald-500 font-mono flex flex-col items-center justify-center p-8 overflow-hidden relative">
        <div className="absolute inset-0 opacity-20 pointer-events-none overflow-hidden">
          {Array.from({ length: 20 }).map((_, i) => (
            <div key={i} className="absolute text-[10px] whitespace-nowrap animate-matrix-fall" style={{ left: `${i * 5}%`, animationDelay: `${Math.random() * 2}s` }}>
              {Array.from({ length: 50 }).map(() => Math.random() > 0.5 ? '1' : '0').join(' ')}
            </div>
          ))}
        </div>
        <div className="w-full max-w-md space-y-8 relative z-10">
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 border-2 border-emerald-500/50 rounded-none shadow-[0_0_30px_rgba(16,185,129,0.2)]">
              <Terminal size={48} className="animate-pulse" />
            </div>
            <h2 className="text-xl font-black uppercase tracking-[0.4em]">System Initialization</h2>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
              <span>{initLog}</span>
              <span>{initProgress}%</span>
            </div>
            <div className="h-2 bg-emerald-900/20 border border-emerald-500/30 p-0.5">
              <motion.div 
                className="h-full bg-emerald-500 shadow-[0_0_15px_#10b981]"
                initial={{ width: 0 }}
                animate={{ width: `${initProgress}%` }}
              />
            </div>
          </div>
          <div className="bg-zinc-950 border border-emerald-900/50 p-4 h-32 overflow-hidden font-mono text-[8px] text-emerald-500/40 uppercase leading-relaxed">
            <p className="animate-pulse">_ BOOTING KERNEL...</p>
            <p>_ LOADING SURVEILLANCE_MODULES...</p>
            <p>_ ESTABLISHING_ENCRYPTED_HANDSHAKE...</p>
            <p>_ MOUNTING_REMOTE_FILESYSTEMS...</p>
            <p>_ INITIALIZING_AI_ANALYTICS...</p>
            <p className="text-emerald-500">_ ACCESS_GRANTED_V3.0</p>
          </div>
        </div>
      </div>
    );
  }

  if (sessionVerified) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-black text-emerald-500 font-mono flex items-center justify-center p-4 overflow-hidden relative">
      {/* Matrix-like background effect */}
      <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden">
        {Array.from({ length: 30 }).map((_, i) => (
          <div 
            key={i}
            className="absolute text-[10px] whitespace-nowrap animate-matrix-fall"
            style={{ 
              left: `${i * 3.33}%`, 
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${3 + Math.random() * 8}s`
            }}
          >
            {Array.from({ length: 100 }).map(() => Math.random() > 0.5 ? '1' : '0').join(' ')}
          </div>
        ))}
      </div>

      {/* Glitch Overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] mix-blend-overlay" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md bg-zinc-950 border-2 border-emerald-900/50 p-8 rounded-none shadow-[0_0_100px_rgba(16,185,129,0.05)] relative z-10"
      >
        {/* Decorative scanline */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-transparent via-emerald-500/5 to-transparent h-1 w-full animate-scanline z-20" />

        <div className="flex justify-center mb-8 relative">
          <motion.div 
            animate={{ 
              filter: ["hue-rotate(0deg)", "hue-rotate(90deg)", "hue-rotate(0deg)"],
              scale: [1, 1.05, 1]
            }}
            transition={{ duration: 4, repeat: Infinity }}
            className="p-4 bg-emerald-900/20 border-2 border-emerald-500/50 rounded-none shadow-[0_0_30px_rgba(16,185,129,0.2)]"
          >
            <Skull size={48} className="text-emerald-500" />
          </motion.div>
          <div className="absolute -top-2 -right-2 bg-red-500 text-black text-[8px] font-black px-1 py-0.5 animate-pulse">RESTRICTED</div>
        </div>

        <div className="space-y-1 mb-8 text-center">
          <h1 className="text-3xl font-black uppercase tracking-[0.4em] text-emerald-500 drop-shadow-[0_0_10px_rgba(16,185,129,0.5)]">FlexTracker</h1>
          <div className="flex items-center justify-center gap-2">
            <div className="h-px w-8 bg-emerald-900" />
            <p className="text-[9px] text-emerald-500/60 uppercase tracking-[0.3em]">Deep Web Surveillance Node</p>
            <div className="h-px w-8 bg-emerald-900" />
          </div>
        </div>

        <AnimatePresence mode="wait">
          {view === 'login' && (
            <motion.div 
              key="login"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <div className="bg-red-900/10 border-l-4 border-red-500 p-4 rounded-none flex items-start gap-3">
                <ShieldAlert className="text-red-500 shrink-0" size={20} />
                <div className="space-y-1">
                  <p className="text-[10px] text-red-500 font-black uppercase tracking-widest">System Warning</p>
                  <p className="text-[9px] text-red-900 uppercase leading-relaxed font-bold">
                    Unauthorized access to this node is a federal offense. Your IP and hardware ID have been logged.
                  </p>
                </div>
              </div>
              <button 
                onClick={handleLogin}
                className="w-full py-4 bg-emerald-900/20 border-2 border-emerald-500/50 hover:bg-emerald-500 hover:text-black transition-all font-black uppercase tracking-[0.3em] flex items-center justify-center gap-3 group relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-emerald-500/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />
                <Terminal size={18} />
                Initialize Identity
              </button>
              <p className="text-[8px] text-center text-emerald-900 uppercase tracking-[0.2em]">
                Awaiting handshake from secure authentication server...
              </p>
            </motion.div>
          )}

          {view === 'gate' && (
            <motion.div 
              key="gate"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <div className="space-y-2">
                <div className="flex justify-between items-end">
                  <label className="text-[9px] font-black uppercase tracking-widest text-emerald-500/60">Access Passphrase</label>
                  <span className="text-[7px] text-emerald-900 uppercase tracking-widest">Encrypted Input</span>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-500/40" size={16} />
                  <input 
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="****************"
                    className="w-full bg-black border-2 border-emerald-900/50 p-4 pl-12 focus:outline-none focus:border-emerald-500 text-sm tracking-[0.5em] placeholder:text-emerald-900/30"
                  />
                </div>
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 text-red-500 text-[10px] font-black uppercase bg-red-950/20 p-3 border border-red-900/50"
                >
                  <AlertCircle size={14} />
                  {error}
                </motion.div>
              )}

              <button 
                onClick={verifyAccess}
                className="w-full py-4 bg-emerald-900/20 border-2 border-emerald-500/50 hover:bg-emerald-500 hover:text-black transition-all font-black uppercase tracking-[0.3em] shadow-[0_0_20px_rgba(16,185,129,0.1)]"
              >
                Verify Credentials
              </button>

              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="p-3 bg-zinc-900/50 border border-emerald-900/30 space-y-1">
                  <p className="text-[8px] text-emerald-500/40 uppercase tracking-widest">Node Status</p>
                  <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Awaiting Auth</p>
                </div>
                <div className="p-3 bg-zinc-900/50 border border-emerald-900/30 space-y-1">
                  <p className="text-[8px] text-emerald-500/40 uppercase tracking-widest">Privilege Level</p>
                  <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">{userData?.role === 'sub-admin' ? 'SUB_ROOT' : 'GUEST'}</p>
                </div>
              </div>

              {!userData?.isPaid && (
                <div className="p-4 bg-emerald-900/5 border border-emerald-900/20 space-y-2">
                  <p className="text-[9px] text-center text-emerald-500/40 uppercase tracking-widest leading-relaxed">
                    Standard guest access is locked. Node activation required for surveillance uplink.
                  </p>
                  <button 
                    onClick={() => setView('payment')}
                    className="w-full py-2 text-[9px] font-black uppercase tracking-widest text-emerald-500 hover:text-white transition-colors"
                  >
                    [ REQUEST_ACTIVATION ]
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {view === 'payment' && (
            <motion.div 
              key="payment"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <div className="bg-emerald-900/10 border-2 border-emerald-900/50 p-6 space-y-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/5 rotate-45 translate-x-8 -translate-y-8" />
                <div className="flex items-center gap-3 text-emerald-500">
                  <CreditCard size={20} />
                  <span className="text-sm font-black uppercase tracking-[0.2em]">Node Activation</span>
                </div>
                <div className="space-y-3">
                  <p className="text-[10px] text-emerald-500/80 leading-relaxed uppercase font-bold">
                    To activate this surveillance node and gain access to tracking features, send payment to the following till:
                  </p>
                  <div className="bg-black p-4 border-2 border-emerald-500/30 text-center relative group">
                    <div className="absolute inset-0 bg-emerald-500/5 animate-pulse" />
                    <span className="text-2xl font-black tracking-[0.3em] relative z-10">TILL: 6785508</span>
                  </div>
                  <p className="text-[9px] text-emerald-900 uppercase font-black tracking-widest text-center">
                    Stephen Mutua • Activation is instant upon verification.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-widest text-emerald-500/60">Transaction Confirmation Message</label>
                <textarea 
                  value={paymentMessage}
                  onChange={(e) => setPaymentMessage(e.target.value)}
                  placeholder="PASTE_FULL_CONFIRMATION_MESSAGE_HERE"
                  className="w-full bg-black border-2 border-emerald-900/50 p-4 focus:outline-none focus:border-emerald-500 text-[10px] tracking-widest font-black placeholder:text-emerald-900/30 min-h-[100px] resize-none"
                />
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 text-red-500 text-[10px] font-black uppercase bg-red-950/20 p-3 border border-red-900/50"
                >
                  <AlertCircle size={14} />
                  {error}
                </motion.div>
              )}

              <div className="flex gap-3">
                <button 
                  onClick={() => setView('gate')}
                  className="flex-1 py-4 border-2 border-emerald-900/50 hover:bg-zinc-900 transition-all text-[10px] font-black uppercase tracking-widest"
                >
                  Abort
                </button>
                <button 
                  onClick={confirmPayment}
                  className="flex-[2] py-4 bg-emerald-900/20 border-2 border-emerald-500/50 hover:bg-emerald-500 hover:text-black transition-all text-[10px] font-black uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(16,185,129,0.1)]"
                >
                  Verify Message
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-8 pt-8 border-t border-emerald-900/20 flex justify-between items-center text-[8px] text-emerald-500/30 uppercase tracking-[0.3em] font-black">
          <div className="flex items-center gap-2">
            <div className="w-1 h-1 bg-emerald-500 rounded-full animate-ping" />
            <span>Node: {userData?.uid.slice(0, 8) || 'OFFLINE'}</span>
          </div>
          <span>v3.0.1-STABLE</span>
        </div>
      </motion.div>
    </div>
  );
}
