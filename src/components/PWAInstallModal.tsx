import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Smartphone, 
  Download, 
  Share2, 
  PlusSquare, 
  X, 
  Check, 
  Sparkles, 
  WifiOff, 
  Zap, 
  ExternalLink,
  ShieldCheck,
  QrCode,
  AlertCircle,
  Laptop,
  Copy
} from 'lucide-react';
import inansProfile from '../assets/images/inans_profile_1783881234753.jpg';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  deferredPrompt: any;
  isStandalone: boolean;
  onInstalled?: () => void;
  onPromptConsumed?: () => void;
}

type DeviceCategory = 'android' | 'ios' | 'desktop' | 'qr';

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  isOpen,
  onClose,
  deferredPrompt,
  isStandalone,
  onInstalled,
  onPromptConsumed
}) => {
  const [deviceType, setDeviceType] = useState<DeviceCategory>('android');
  const [isInIframe, setIsInIframe] = useState(false);
  const [activeTab, setActiveTab] = useState<DeviceCategory>('android');
  const [copiedLink, setCopiedLink] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [currentUrl, setCurrentUrl] = useState('');
  const [promptAvailable, setPromptAvailable] = useState(false);
  const [swReady, setSwReady] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    const isAndroidDevice = /android/.test(userAgent);

    if (isIOSDevice) {
      setDeviceType('ios');
      setActiveTab('ios');
    } else if (isAndroidDevice) {
      setDeviceType('android');
      setActiveTab('android');
    } else {
      setDeviceType('desktop');
      setActiveTab('desktop');
    }

    // Check iframe
    try {
      setIsInIframe(window.self !== window.top);
    } catch {
      setIsInIframe(true);
    }

    const syncPromptState = () => {
      const hasPrompt = Boolean(deferredPrompt || (window as any).__inans_install_prompt);
      setPromptAvailable(hasPrompt);
    };
    syncPromptState();

    const handlePromptAvailable = () => setPromptAvailable(true);
    const handleInstalled = () => setPromptAvailable(false);
    window.addEventListener('beforeinstallprompt', handlePromptAvailable);
    window.addEventListener('inans-prompt-ready', handlePromptAvailable);
    window.addEventListener('appinstalled', handleInstalled);
    window.addEventListener('inans-installed', handleInstalled);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => setSwReady(Boolean(reg && (reg.active || reg.waiting || reg.installing))))
        .catch(() => setSwReady(false));
    } else {
      setSwReady(false);
    }

    // Get current standalone target URL
    const target = window.location.origin || window.location.href;
    setCurrentUrl(target);
    setQrFailed(false);

    return () => {
      window.removeEventListener('beforeinstallprompt', handlePromptAvailable);
      window.removeEventListener('inans-prompt-ready', handlePromptAvailable);
      window.removeEventListener('appinstalled', handleInstalled);
      window.removeEventListener('inans-installed', handleInstalled);
    };
  }, [isOpen, deferredPrompt]);

  // Universal Native Install Trigger (Direct 1-tap browser prompt)
  const handleNativeInstallClick = async () => {
    if (installing) return;
    const activePrompt = deferredPrompt || (typeof window !== 'undefined' ? (window as any).__inans_install_prompt : null);

    if (activePrompt && typeof activePrompt.prompt === 'function') {
      setInstalling(true);
      try {
        await activePrompt.prompt();
        const choice = await activePrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          onInstalled?.();
          onClose();
        }
      } catch (err) {
        console.error('Install prompt error:', err);
      } finally {
        if (typeof window !== 'undefined' && (window as any).__inans_install_prompt === activePrompt) {
          (window as any).__inans_install_prompt = null;
        }
        setPromptAvailable(false);
        onPromptConsumed?.();
        setInstalling(false);
      }
    } else {
      setActiveTab(deviceType === 'ios' ? 'ios' : (deviceType === 'desktop' ? 'desktop' : 'android'));
    }
  };

  const handleCopyLink = async () => {
    const urlToCopy = currentUrl || window.location.href;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(urlToCopy);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = urlToCopy;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (ok) {
          setCopiedLink(true);
          setTimeout(() => setCopiedLink(false), 2500);
        }
      } catch {
        // Ignore copy failure in heavily restricted webviews
      }
    }
  };

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(currentUrl || (typeof window !== 'undefined' ? window.location.href : '/'))}&color=ea580c&bgcolor=ffffff&margin=4`;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/75 backdrop-blur-sm overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-stone-100 relative text-stone-800 my-auto"
          >
            {/* Top Header with App Identity */}
            <div className="bg-gradient-to-br from-orange-500 via-orange-600 to-amber-600 p-5 sm:p-6 text-white relative">
              <button
                type="button"
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3.5 sm:gap-4">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white p-1 shadow-lg overflow-hidden border-2 border-white/40 shrink-0">
                  <img 
                    src={inansProfile} 
                    alt="inans icon" 
                    className="w-full h-full object-cover rounded-xl"
                    onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/icon-192.png'; }}
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[10px] uppercase font-sans font-bold tracking-wider mb-1">
                    <Sparkles className="w-2.5 h-2.5" />
                    PWA App Installer
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold tracking-tight">Install inans on Your Device</h3>
                  <p className="text-xs text-orange-100 font-sans">Full screen native app with zero address bar</p>
                </div>
              </div>

              {/* Navigation Device Tabs */}
              <div className="grid grid-cols-4 gap-1.5 mt-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('android')}
                  className={`py-1.5 px-1 rounded-xl text-xs font-sans font-bold transition-all text-center flex items-center justify-center gap-1 cursor-pointer ${
                    activeTab === 'android' ? 'bg-white text-orange-600 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <span>🤖</span>
                  <span className="truncate">Android</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('ios')}
                  className={`py-1.5 px-1 rounded-xl text-xs font-sans font-bold transition-all text-center flex items-center justify-center gap-1 cursor-pointer ${
                    activeTab === 'ios' ? 'bg-white text-orange-600 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <span>🍎</span>
                  <span className="truncate">iPhone</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('desktop')}
                  className={`py-1.5 px-1 rounded-xl text-xs font-sans font-bold transition-all text-center flex items-center justify-center gap-1 cursor-pointer ${
                    activeTab === 'desktop' ? 'bg-white text-orange-600 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <Laptop className="w-3 h-3" />
                  <span className="truncate">PC/Mac</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('qr')}
                  className={`py-1.5 px-1 rounded-xl text-xs font-sans font-bold transition-all text-center flex items-center justify-center gap-1 cursor-pointer ${
                    activeTab === 'qr' ? 'bg-white text-orange-600 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <QrCode className="w-3 h-3" />
                  <span className="truncate">Scan QR</span>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 space-y-4 max-h-[65vh] overflow-y-auto">
              {isStandalone ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                    <Check className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-emerald-900 text-base">App Is Already Installed!</h4>
                  <p className="text-xs text-emerald-700 leading-relaxed font-sans">
                    You are already using inans in standalone app mode with a full-screen display.
                  </p>
                </div>
              ) : (
                <>
                  {/* Primary 1-Tap Trigger (if supported by current browser session) */}
                  {(promptAvailable || deferredPrompt) && (
                    <div className="p-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-2xl space-y-2 shadow-md">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Zap className="w-5 h-5 text-amber-200 animate-pulse" />
                          <span className="text-xs font-bold uppercase tracking-wider font-sans">Instant 1-Tap Install Ready</span>
                        </div>
                        <span className="text-[10px] bg-white/25 px-2 py-0.5 rounded-full font-bold">Fast</span>
                      </div>
                      <p className="text-xs text-orange-50 font-sans leading-relaxed">
                        Your browser is ready to install inans to your home screen right now.
                      </p>
                      <button
                        type="button"
                        onClick={handleNativeInstallClick}
                        disabled={installing}
                        className="w-full py-3 px-4 bg-white text-orange-600 hover:bg-orange-50 rounded-xl font-sans font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                      >
                        <Download className="w-4 h-4" />
                        <span>{installing ? "Installing..." : "Tap Here to Install inans"}</span>
                      </button>
                    </div>
                  )}

                  {/* Notice if viewing inside iframe preview */}
                  {isInIframe && (
                    <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-3.5 space-y-2 text-left font-sans">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div className="text-xs text-amber-900 space-y-1">
                          <p className="font-bold">Opening from Preview Mode?</p>
                          <p className="text-amber-800 text-[11px] leading-relaxed">
                            To install on your phone or desktop, open the app directly in your browser tab:
                          </p>
                        </div>
                      </div>
                      <a
                        href={currentUrl || (typeof window !== 'undefined' ? window.location.href : '/')}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 px-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open Direct in Chrome / Safari ↗
                      </a>
                    </div>
                  )}

                  {/* TAB 1: ANDROID STEP-BY-STEP */}
                  {activeTab === 'android' && (
                    <div className="space-y-3 font-sans">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                          <Smartphone className="w-4 h-4 text-orange-600" />
                          <span>How to Install on Android (Chrome & Samsung):</span>
                        </p>
                      </div>

                      <div className="space-y-2.5 text-xs text-stone-700">
                        {/* Step 1 */}
                        <div className="flex items-start gap-3 p-3 bg-stone-50 rounded-2xl border border-stone-200/80 shadow-2xs">
                          <span className="w-6 h-6 rounded-full bg-orange-500 text-white font-bold flex items-center justify-center shrink-0 text-xs shadow-xs">1</span>
                          <div className="flex-1">
                            <p className="font-bold text-stone-900">Tap Browser Menu (Top-Right)</p>
                            <p className="text-[11px] text-stone-500 mt-0.5">
                              Tap the <strong>3 vertical dots (⋮)</strong> located at the top-right corner of your browser screen.
                            </p>
                          </div>
                        </div>

                        {/* Step 2 */}
                        <div className="flex items-start gap-3 p-3 bg-orange-50/70 rounded-2xl border border-orange-200/80 shadow-2xs">
                          <span className="w-6 h-6 rounded-full bg-orange-500 text-white font-bold flex items-center justify-center shrink-0 text-xs shadow-xs">2</span>
                          <div className="flex-1">
                            <p className="font-bold text-orange-950">Tap "Install App" or "Add to Home Screen"</p>
                            <p className="text-[11px] text-orange-900/80 mt-0.5">
                              Scroll down the menu and tap <strong>"Install app"</strong> (or <strong>"Add to Home screen"</strong> <PlusSquare className="w-3 h-3 inline text-orange-600" />).
                            </p>
                          </div>
                        </div>

                        {/* Step 3 */}
                        <div className="flex items-start gap-3 p-3 bg-stone-50 rounded-2xl border border-stone-200/80 shadow-2xs">
                          <span className="w-6 h-6 rounded-full bg-orange-500 text-white font-bold flex items-center justify-center shrink-0 text-xs shadow-xs">3</span>
                          <div className="flex-1">
                            <p className="font-bold text-stone-900">Confirm "Install"</p>
                            <p className="text-[11px] text-stone-500 mt-0.5">
                              Tap <strong>Install</strong> on the confirmation popup. inans will automatically appear on your home screen and app launcher!
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: iOS / iPHONE / iPAD */}
                  {activeTab === 'ios' && (
                    <div className="space-y-3 font-sans">
                      <p className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-orange-600" />
                        <span>How to Install on iPhone / iPad (Safari):</span>
                      </p>

                      <div className="space-y-2.5 text-xs text-stone-700">
                        <div className="flex items-start gap-3 p-3 bg-stone-50 rounded-2xl border border-stone-200/80 shadow-2xs">
                          <span className="w-6 h-6 rounded-full bg-orange-500 text-white font-bold flex items-center justify-center shrink-0 text-xs shadow-xs">1</span>
                          <div className="flex-1">
                            <p className="font-bold text-stone-900">Tap the Safari Share Icon</p>
                            <p className="text-[11px] text-stone-500 mt-0.5">
                              At the bottom of Safari, tap the <strong>Share button</strong> <Share2 className="w-3.5 h-3.5 inline mx-0.5 text-blue-600" /> (square with up arrow).
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 p-3 bg-orange-50/70 rounded-2xl border border-orange-200/80 shadow-2xs">
                          <span className="w-6 h-6 rounded-full bg-orange-500 text-white font-bold flex items-center justify-center shrink-0 text-xs shadow-xs">2</span>
                          <div className="flex-1">
                            <p className="font-bold text-orange-950">Tap "Add to Home Screen"</p>
                            <p className="text-[11px] text-orange-900/80 mt-0.5">
                              Scroll down the action list and select <strong>"Add to Home Screen"</strong> <PlusSquare className="w-3.5 h-3.5 inline mx-0.5 text-stone-700" />.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 p-3 bg-stone-50 rounded-2xl border border-stone-200/80 shadow-2xs">
                          <span className="w-6 h-6 rounded-full bg-orange-500 text-white font-bold flex items-center justify-center shrink-0 text-xs shadow-xs">3</span>
                          <div className="flex-1">
                            <p className="font-bold text-stone-900">Tap "Add" in Top-Right</p>
                            <p className="text-[11px] text-stone-500 mt-0.5">
                              Tap <strong>Add</strong> in the top-right corner. inans will launch directly from your home screen in standalone mode!
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: DESKTOP */}
                  {activeTab === 'desktop' && (
                    <div className="space-y-3 font-sans">
                      <p className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                        <Laptop className="w-4 h-4 text-orange-600" />
                        <span>Desktop (Windows, Mac, Linux):</span>
                      </p>

                      <div className="space-y-2.5 text-xs text-stone-700">
                        <div className="flex items-start gap-3 p-3 bg-stone-50 rounded-2xl border border-stone-200/80 shadow-2xs">
                          <span className="w-6 h-6 rounded-full bg-orange-500 text-white font-bold flex items-center justify-center shrink-0 text-xs shadow-xs">1</span>
                          <div className="flex-1">
                            <p className="font-bold text-stone-900">Look at the URL Address Bar</p>
                            <p className="text-[11px] text-stone-500 mt-0.5">
                              In Chrome or Edge, click the <strong>Install icon <Download className="w-3.5 h-3.5 inline text-orange-600 mx-0.5" /></strong> on the right edge of the address bar.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 p-3 bg-stone-50 rounded-2xl border border-stone-200/80 shadow-2xs">
                          <span className="w-6 h-6 rounded-full bg-orange-500 text-white font-bold flex items-center justify-center shrink-0 text-xs shadow-xs">2</span>
                          <div className="flex-1">
                            <p className="font-bold text-stone-900">Or Open Chrome Menu</p>
                            <p className="text-[11px] text-stone-500 mt-0.5">
                              Click <strong>Menu (⋮)</strong> → <strong>"Save and Share"</strong> or <strong>"Apps"</strong> → <strong>"Install inans"</strong>.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: QR CODE */}
                  {activeTab === 'qr' && (
                    <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-4 space-y-3 text-center font-sans">
                      <p className="text-xs font-bold text-stone-800">
                        Scan with your phone's camera to install directly:
                      </p>
                      <div className="w-44 h-44 mx-auto bg-white p-2.5 rounded-2xl border border-stone-200 shadow-sm flex items-center justify-center">
                        {qrFailed ? (
                          <p className="text-[11px] text-stone-500 px-2 leading-relaxed">
                            QR preview unavailable right now. Use <strong>Copy App Install URL</strong> below instead.
                          </p>
                        ) : (
                          <img 
                            src={qrCodeUrl} 
                            alt="QR Code for inans app" 
                            className="w-full h-full object-contain"
                            onError={() => setQrFailed(true)}
                          />
                        )}
                      </div>
                      <p className="text-[11px] text-stone-500 leading-relaxed">
                        Instantly opens inans on your phone browser ready to install to your home screen.
                      </p>
                    </div>
                  )}

                  {/* Benefits Grid */}
                  <div className="grid grid-cols-3 gap-2 text-center font-sans pt-1">
                    <div className="p-2.5 bg-stone-50 rounded-2xl border border-stone-100">
                      <Zap className="w-4 h-4 text-orange-500 mx-auto mb-1" />
                      <p className="text-[11px] font-bold text-stone-800">Home Icon</p>
                      <p className="text-[9px] text-stone-400">1-Tap launch</p>
                    </div>
                    <div className="p-2.5 bg-stone-50 rounded-2xl border border-stone-100">
                      <Smartphone className="w-4 h-4 text-orange-500 mx-auto mb-1" />
                      <p className="text-[11px] font-bold text-stone-800">Full Screen</p>
                      <p className="text-[9px] text-stone-400">No URL bar</p>
                    </div>
                    <div className="p-2.5 bg-stone-50 rounded-2xl border border-stone-100">
                      <WifiOff className="w-4 h-4 text-orange-500 mx-auto mb-1" />
                      <p className="text-[11px] font-bold text-stone-800">Fast Shell</p>
                      <p className="text-[9px] text-stone-400">Instant cache</p>
                    </div>
                  </div>

                  {/* Action Link Row */}
                  <div className="pt-2 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-2 font-sans">
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="w-full sm:flex-1 py-2.5 px-3 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-stone-500" />}
                      <span>{copiedLink ? "Link Copied to Clipboard!" : "Copy App Install URL"}</span>
                    </button>
                    <a
                      href={currentUrl || (typeof window !== 'undefined' ? window.location.href : '/')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto py-2.5 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-xs active:scale-95"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-orange-400" />
                      <span>Open Clean Tab</span>
                    </a>
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="bg-stone-50 px-6 py-3 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-400 font-sans">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>{isStandalone ? 'Running in App Mode' : swReady ? 'Offline Shell Ready' : 'Install Ready'}</span>
              </span>
              <button 
                type="button"
                onClick={onClose} 
                className="text-stone-600 hover:text-stone-900 font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
export default PWAInstallModal;
