// @ts-nocheck
import React, { useEffect, useState, useRef } from 'react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { authService } from '../../../services/auth';
import './SignInModal.css';

// Falling 3D Wireframe Boxes Canvas component
function FallingBoxesCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let animId: number;

    const resize = () => {
      if (!canvas.parentElement) return;
      width = canvas.parentElement.clientWidth;
      height = canvas.parentElement.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
    };

    resize();
    window.addEventListener('resize', resize);

    // Falling 3D box shapes
    const shapes = Array.from({ length: 18 }).map(() => ({
      x: Math.random() * (width || 350),
      y: Math.random() * (height || 500),
      size: 32 + Math.random() * 40,
      vy: 0.6 + Math.random() * 0.9,
      vx: (Math.random() - 0.5) * 0.3,
      rotX: Math.random() * Math.PI * 2,
      rotY: Math.random() * Math.PI * 2,
      rotZ: Math.random() * Math.PI * 2,
      vRotX: 0.008 + Math.random() * 0.015,
      vRotY: 0.006 + Math.random() * 0.012,
      vRotZ: 0.005 + Math.random() * 0.01,
      type: Math.random() > 0.35 ? 'box' : 'dieline',
      opacity: 0.25 + Math.random() * 0.45
    }));

    const rotate = (p: number[], rx: number, ry: number, rz: number) => {
      let y1 = p[1] * Math.cos(rx) - p[2] * Math.sin(rx);
      let z1 = p[1] * Math.sin(rx) + p[2] * Math.cos(rx);
      let x2 = p[0] * Math.cos(ry) + z1 * Math.sin(ry);
      let z2 = -p[0] * Math.sin(ry) + z1 * Math.cos(ry);
      let x3 = x2 * Math.cos(rz) - y1 * Math.sin(rz);
      let y3 = x2 * Math.sin(rz) + y1 * Math.cos(rz);
      return [x3, y3, z2];
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      shapes.forEach((shape) => {
        shape.y += shape.vy;
        shape.x += shape.vx;
        shape.rotX += shape.vRotX;
        shape.rotY += shape.vRotY;
        shape.rotZ += shape.vRotZ;

        if (shape.y > height + 60) {
          shape.y = -60;
          shape.x = Math.random() * width;
        }
        if (shape.x < -60) shape.x = width + 60;
        if (shape.x > width + 60) shape.x = -60;

        ctx.save();
        ctx.translate(shape.x, shape.y);
        ctx.strokeStyle = `rgba(255, 255, 255, ${shape.opacity})`;
        ctx.lineWidth = 1.3;
        ctx.lineJoin = 'round';
        ctx.beginPath();

        if (shape.type === 'box') {
          const w = shape.size * 0.5;
          const h = shape.size * 0.35;
          const d = shape.size * 0.4;
          const vertices = [
            [-w, -h, -d], [w, -h, -d], [w, h, -d], [-w, h, -d],
            [-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d]
          ];
          const pts = vertices.map(v => {
            const p = rotate(v, shape.rotX, shape.rotY, shape.rotZ);
            const pers = 350 / (350 + p[2]);
            return { x: p[0] * pers, y: p[1] * pers };
          });
          const edges = [
            [0,1], [1,2], [2,3], [3,0],
            [4,5], [5,6], [6,7], [7,4],
            [0,4], [1,5], [2,6], [3,7]
          ];
          edges.forEach(edge => {
            ctx.moveTo(pts[edge[0]].x, pts[edge[0]].y);
            ctx.lineTo(pts[edge[1]].x, pts[edge[1]].y);
          });
        } else {
          const w = shape.size * 0.35;
          const h = shape.size * 0.35;
          const f = shape.size * 0.15;
          const dielineEdges = [
            [[-w, -h, 0], [w, -h, 0]], [[w, -h, 0], [w, h, 0]], [[w, h, 0], [-w, h, 0]], [[-w, h, 0], [-w, -h, 0]],
            [[-w, -h, 0], [-w, -h-f, 0]], [[w, -h, 0], [w, -h-f, 0]], [[-w, -h-f, 0], [w, -h-f, 0]],
            [[-w, h, 0], [-w, h+f, 0]], [[w, h, 0], [w, h+f, 0]], [[-w, h+f, 0], [w, h+f, 0]]
          ];
          dielineEdges.forEach(edge => {
            const p1 = rotate(edge[0], shape.rotX, shape.rotY, shape.rotZ);
            const p2 = rotate(edge[1], shape.rotX, shape.rotY, shape.rotZ);
            const pers1 = 350 / (350 + p1[2]);
            const pers2 = 350 / (350 + p2[2]);
            ctx.moveTo(p1[0] * pers1, p1[1] * pers1);
            ctx.lineTo(p2[0] * pers2, p2[1] * pers2);
          });
        }

        ctx.stroke();
        ctx.restore();
      });

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animId);
    };
  }, []);

  return <canvas ref={canvasRef} />;
}

export default function SignInModal({ onClose }: { onClose: () => void }) {
  const [view, setView] = useState<'social' | 'emailSignIn' | 'emailSignUp' | 'forgotPassword' | 'resetPassword' | 'otp'>('social');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [signupOtp, setSignupOtp] = useState('');
  const [isSignupOtpSent, setIsSignupOtpSent] = useState(false);
  const [isSignupEmailVerified, setIsSignupEmailVerified] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '451067192990-5ii3d2qhhne36opb0orr8u5lr9chdl6v.apps.googleusercontent.com';

  const handleGoogleSuccess = async (credentialResponse: any) => {
    if (!credentialResponse?.credential) return;
    setError(null);
    setIsLoading(true);
    try {
      const res = await authService.googleLogin(credentialResponse.credential);
      onClose();
      if (res.data?.user?.role === 'ADMIN') {
        window.dispatchEvent(new CustomEvent('navigate', { detail: 'admin' }));
      }
    } catch (err: any) {
      setError(err.message || 'Google Sign-In failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError('Google Sign-In was cancelled or failed.');
  };

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  useEffect(() => {
    if (timerSeconds <= 0) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timerSeconds]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await authService.login(email, password);
      onClose();
      if (res.data?.user?.role === 'ADMIN') {
        window.dispatchEvent(new CustomEvent('navigate', { detail: 'admin' }));
      }
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendSignupOtp = async () => {
    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address first.');
      return;
    }
    setError(null);
    setInfoMsg(null);
    setIsLoading(true);

    try {
      const res = await authService.sendSignupOtp(email);
      setIsSignupOtpSent(true);
      setTimerSeconds(60);
      setInfoMsg(res.message || 'Verification code sent to your email.');
    } catch (err: any) {
      setError(err.message || 'Failed to send verification code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifySignupOtp = async () => {
    if (!signupOtp || signupOtp.length < 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }
    setError(null);
    setIsLoading(true);

    try {
      await authService.verifySignupOtp(email, signupOtp);
      setIsSignupEmailVerified(true);
      setInfoMsg('Email verified successfully! Set your password below.');
    } catch (err: any) {
      setError(err.message || 'Invalid or expired verification code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignupEmailVerified) {
      setError('Please verify your email address with OTP before creating your account.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please ensure both fields are identical.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const res = await authService.register(email, password, fullName);
      onClose();
      if (res.data?.user?.role === 'ADMIN') {
        window.dispatchEvent(new CustomEvent('navigate', { detail: 'admin' }));
      }
    } catch (err: any) {
      setError(err.message || 'Account registration failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError(null);
    setIsLoading(true);

    try {
      const res = await authService.forgotPassword(email);
      setInfoMsg(res.message || `Password reset code sent to ${email}.`);
      setView('resetPassword');
    } catch (err: any) {
      setError(err.message || 'Failed to send reset code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await authService.resetPassword(email, otp, newPassword);
      setInfoMsg('Password reset successfully! Please sign in.');
      setView('emailSignIn');
      setPassword('');
      setOtp('');
    } catch (err: any) {
      setError(err.message || 'Password reset failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="signin-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="signin-modal-dialog">
        
        {/* LEFT COLUMN: BACKGROUND WITH EXACT 5-BOX 3D STACK & FALLING ANIMATION */}
        <div className="signin-modal-showcase">
          <FallingBoxesCanvas />
          
          {/* Animated 3D Stacked Boxes (Exact original 5 boxes preserved) */}
          <div className="signin-stack-container">
            <div className="signin-floor-shadow"></div>
            <div className="signin-box-stack">
              {/* Box 5 (Top Center) */}
              <div className="signin-box-drop signin-box5-drop">
                <div className="signin-cardboard-box" style={{ '--w': '160px', '--h': '120px', '--d': '140px', '--lh': '30px' } as any}>
                  <div className="signin-c-body">
                    <div className="signin-c-face signin-c-front signin-has-tape-x"></div>
                    <div className="signin-c-face signin-c-back"></div>
                    <div className="signin-c-face signin-c-right"></div>
                    <div className="signin-c-face signin-c-left"></div>
                    <div className="signin-c-face signin-c-top signin-has-tape-z"></div>
                    <div className="signin-c-face signin-c-bottom"></div>
                  </div>
                  <div className="signin-c-lid">
                    <div className="signin-c-face signin-c-front signin-has-tape-x"></div>
                    <div className="signin-c-face signin-c-back"></div>
                    <div className="signin-c-face signin-c-right"></div>
                    <div className="signin-c-face signin-c-left"></div>
                    <div className="signin-c-face signin-c-top signin-has-tape-z"></div>
                    <div className="signin-c-face signin-c-bottom"></div>
                  </div>
                </div>
              </div>

              {/* Box 4 (Middle Left, Small) */}
              <div className="signin-box-drop signin-box4-drop">
                <div className="signin-cardboard-box" style={{ '--w': '120px', '--h': '80px', '--d': '100px', '--lh': '25px' } as any}>
                  <div className="signin-c-body">
                    <div className="signin-c-face signin-c-front signin-has-tape-x"></div>
                    <div className="signin-c-face signin-c-back"></div>
                    <div className="signin-c-face signin-c-right"></div>
                    <div className="signin-c-face signin-c-left"></div>
                    <div className="signin-c-face signin-c-top signin-has-tape-z"></div>
                    <div className="signin-c-face signin-c-bottom"></div>
                  </div>
                  <div className="signin-c-lid">
                    <div className="signin-c-face signin-c-front signin-has-tape-x"></div>
                    <div className="signin-c-face signin-c-back"></div>
                    <div className="signin-c-face signin-c-right"></div>
                    <div className="signin-c-face signin-c-left"></div>
                    <div className="signin-c-face signin-c-top signin-has-tape-z"></div>
                    <div className="signin-c-face signin-c-bottom"></div>
                  </div>
                </div>
              </div>

              {/* Box 3 (Middle Right with Keyline Design Logo) */}
              <div className="signin-box-drop signin-box3-drop">
                <div className="signin-cardboard-box" style={{ '--w': '280px', '--h': '140px', '--d': '200px', '--lh': '35px' } as any}>
                  <div className="signin-c-body">
                    <div className="signin-c-face signin-c-front" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(50, 30, 20, 0.85)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', transform: 'scale(1.4)' }}>
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                          <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                          <line x1="12" y1="22.08" x2="12" y2="12"></line>
                          <line x1="7.635" y1="4.48" x2="16.365" y2="9.48"></line>
                        </svg>
                        <span style={{ fontWeight: 800, letterSpacing: '1px', fontSize: '16px', lineHeight: 1.1 }}>KEYLINE<br />DESIGN</span>
                      </div>
                    </div>
                    <div className="signin-c-face signin-c-back"></div>
                    <div className="signin-c-face signin-c-right"></div>
                    <div className="signin-c-face signin-c-left"></div>
                    <div className="signin-c-face signin-c-top"></div>
                    <div className="signin-c-face signin-c-bottom"></div>
                  </div>
                  <div className="signin-c-lid">
                    <div className="signin-c-face signin-c-front"></div>
                    <div className="signin-c-face signin-c-back"></div>
                    <div className="signin-c-face signin-c-right"></div>
                    <div className="signin-c-face signin-c-left"></div>
                    <div className="signin-c-face signin-c-top"></div>
                    <div className="signin-c-face signin-c-bottom"></div>
                  </div>
                </div>
              </div>

              {/* Box 2 (Bottom Left) */}
              <div className="signin-box-drop signin-box2-drop">
                <div className="signin-cardboard-box" style={{ '--w': '200px', '--h': '90px', '--d': '140px', '--lh': '30px' } as any}>
                  <div className="signin-c-body">
                    <div className="signin-c-face signin-c-front"></div>
                    <div className="signin-c-face signin-c-back"></div>
                    <div className="signin-c-face signin-c-right"></div>
                    <div className="signin-c-face signin-c-left"></div>
                    <div className="signin-c-face signin-c-top"></div>
                    <div className="signin-c-face signin-c-bottom"></div>
                  </div>
                  <div className="signin-c-lid">
                    <div className="signin-c-face signin-c-front"></div>
                    <div className="signin-c-face signin-c-back"></div>
                    <div className="signin-c-face signin-c-right"></div>
                    <div className="signin-c-face signin-c-left"></div>
                    <div className="signin-c-face signin-c-top"></div>
                    <div className="signin-c-face signin-c-bottom"></div>
                  </div>
                </div>
              </div>

              {/* Box 1 (Bottom Right) */}
              <div className="signin-box-drop signin-box1-drop">
                <div className="signin-cardboard-box" style={{ '--w': '300px', '--h': '100px', '--d': '220px', '--lh': '35px' } as any}>
                  <div className="signin-c-body">
                    <div className="signin-c-face signin-c-front"></div>
                    <div className="signin-c-face signin-c-back"></div>
                    <div className="signin-c-face signin-c-right"></div>
                    <div className="signin-c-face signin-c-left"></div>
                    <div className="signin-c-face signin-c-top"></div>
                    <div className="signin-c-face signin-c-bottom"></div>
                  </div>
                  <div className="signin-c-lid">
                    <div className="signin-c-face signin-c-front"></div>
                    <div className="signin-c-face signin-c-back"></div>
                    <div className="signin-c-face signin-c-right"></div>
                    <div className="signin-c-face signin-c-left"></div>
                    <div className="signin-c-face signin-c-top"></div>
                    <div className="signin-c-face signin-c-bottom"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Subtle Branding Overlay */}
          <div style={{ position: 'relative', zIndex: 10, padding: '16px 24px 20px', background: 'linear-gradient(to top, rgba(9, 13, 22, 0.95) 0%, rgba(9, 13, 22, 0) 100%)', color: '#ffffff' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
              <div style={{ width: '26px', height: '26px', borderRadius: '7px', background: '#000000', border: '1px solid rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '12px' }}>K</div>
              <span style={{ fontWeight: '700', fontSize: '13px', letterSpacing: '0.5px' }}>KEYLINE DESIGN</span>
            </div>
            <p style={{ margin: 0, fontSize: '11px', color: 'rgba(255, 255, 255, 0.75)', lineHeight: '1.4' }}>
              Parametric CAD Dielines & 3D Packaging Studio
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: LOGIN & AUTH CONTROLS */}
        <div className="signin-modal-content">
          
          {/* Close Button */}
          <button 
            onClick={onClose} 
            className="signin-modal-close-btn"
            title="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>

          <div>
            {/* Header */}
            <div className="signin-modal-header">
              {view !== 'social' && (
                <button 
                  onClick={() => { setView('social'); setError(null); setInfoMsg(null); }}
                  style={{ background: 'none', border: 'none', color: '#71717a', fontSize: '13px', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', padding: 0, marginBottom: '12px' }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                  Back to login options
                </button>
              )}
              <h2 className="signin-modal-title">
                {view === 'social' && 'Log in to Keyline Design'}
                {view === 'emailSignIn' && 'Sign in with Email'}
                {view === 'emailSignUp' && 'Create Account'}
                {view === 'forgotPassword' && 'Reset Password'}
                {view === 'resetPassword' && 'Set New Password'}
                {view === 'otp' && 'Enter Verification Code'}
              </h2>
              {view === 'social' && <p className="signin-modal-subtitle">Choose your preferred login method to continue</p>}
            </div>

            {/* Alert Messages */}
            {error && (
              <div className="signin-alert signin-alert-error">
                {error}
              </div>
            )}
            {infoMsg && (
              <div className="signin-alert signin-alert-success">
                {infoMsg}
              </div>
            )}

            {/* 1. SOCIAL LOGIN VIEW */}
            {view === 'social' && (
              <div className="signin-buttons-stack">
                
                {/* Google Sign In */}
                <GoogleOAuthProvider clientId={googleClientId}>
                  <div style={{ width: '100%', position: 'relative' }}>
                    <button 
                      type="button"
                      className="signin-btn-google"
                      onClick={() => {
                        const googleBtn = document.querySelector('.signin-hidden-google-btn div[role="button"]') as HTMLElement;
                        if (googleBtn) googleBtn.click();
                      }}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                      </svg>
                      Continue with Google
                    </button>
                    <div className="signin-hidden-google-btn" style={{ position: 'absolute', top: 0, left: 0, opacity: 0.01, width: '100%', height: '48px', overflow: 'hidden', pointerEvents: 'none' }}>
                      <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={handleGoogleError}
                        useOneTap={false}
                        shape="rectangular"
                        theme="filled_black"
                        size="large"
                        width="300"
                      />
                    </div>
                  </div>
                </GoogleOAuthProvider>

                {/* Facebook Sign In */}
                <button 
                  type="button"
                  className="signin-btn-facebook"
                  onClick={() => {
                    setError('Facebook login is currently being configured. Please use Google or Email.');
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#1877F2">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                  Continue with Facebook
                </button>

                {/* Email Sign In */}
                <button 
                  type="button"
                  className="signin-btn-email"
                  onClick={() => { setView('emailSignIn'); setError(null); setInfoMsg(null); }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
                  </svg>
                  Continue with email
                </button>
              </div>
            )}

            {/* 2. EMAIL SIGN IN FORM */}
            {view === 'emailSignIn' && (
              <form onSubmit={handleSignIn}>
                <div className="signin-input-wrapper">
                  <label htmlFor="signin-email">Email Address</label>
                  <input 
                    type="email" 
                    id="signin-email" 
                    className="signin-input-field"
                    placeholder="name@company.com" 
                    required 
                    value={email} 
                    onChange={(e) => setEmail(e.target.value)} 
                  />
                </div>
                
                <div className="signin-input-wrapper">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label htmlFor="signin-password">Password</label>
                    <button 
                      type="button" 
                      onClick={() => { setView('forgotPassword'); setError(null); setInfoMsg(null); }}
                      style={{ background: 'none', border: 'none', color: '#6366f1', fontSize: '11px', fontWeight: '600', cursor: 'pointer', padding: 0 }}
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input 
                      type={showPassword ? 'text' : 'password'} 
                      id="signin-password" 
                      className="signin-input-field"
                      placeholder="Enter password" 
                      required 
                      value={password} 
                      onChange={(e) => setPassword(e.target.value)} 
                    />
                  </div>
                </div>

                <button type="submit" className="signin-submit-btn" disabled={isLoading}>
                  {isLoading ? 'Signing In...' : 'Sign In'}
                </button>

                <div style={{ textAlign: 'center', marginTop: '14px', fontSize: '12px', color: '#71717a' }}>
                  Don't have an account?{' '}
                  <span 
                    onClick={() => { setView('emailSignUp'); setError(null); setInfoMsg(null); }}
                    style={{ color: '#4f46e5', fontWeight: '600', cursor: 'pointer' }}
                  >
                    Create an account
                  </span>
                </div>
              </form>
            )}

            {/* 3. EMAIL SIGN UP FORM WITH OTP */}
            {view === 'emailSignUp' && (
              <form onSubmit={handleSignUp}>
                <div className="signin-input-wrapper">
                  <label>Full Name</label>
                  <input 
                    type="text" 
                    className="signin-input-field"
                    placeholder="Your name" 
                    required 
                    value={fullName} 
                    onChange={(e) => setFullName(e.target.value)} 
                  />
                </div>

                <div className="signin-input-wrapper">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label>Email Address</label>
                    {isSignupEmailVerified && <span style={{ fontSize: '11px', color: '#16a34a', fontWeight: '600' }}>Verified</span>}
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input 
                      type="email" 
                      className="signin-input-field"
                      placeholder="name@company.com" 
                      required 
                      disabled={isSignupEmailVerified}
                      value={email} 
                      onChange={(e) => setEmail(e.target.value)} 
                    />
                    {!isSignupEmailVerified && (
                      <button 
                        type="button" 
                        onClick={handleSendSignupOtp}
                        disabled={isLoading || timerSeconds > 0}
                        style={{ padding: '0 12px', borderRadius: '10px', background: '#f4f4f5', border: '1px solid #e4e4e7', fontSize: '12px', fontWeight: '600', color: '#18181b', cursor: 'pointer', whiteSpace: 'nowrap' }}
                      >
                        {timerSeconds > 0 ? `${timerSeconds}s` : isSignupOtpSent ? 'Resend' : 'Verify'}
                      </button>
                    )}
                  </div>
                </div>

                {isSignupOtpSent && !isSignupEmailVerified && (
                  <div className="signin-input-wrapper">
                    <label>Verification Code</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input 
                        type="text" 
                        className="signin-input-field"
                        placeholder="6-digit code" 
                        maxLength={6}
                        value={signupOtp} 
                        onChange={(e) => setSignupOtp(e.target.value)} 
                      />
                      <button 
                        type="button" 
                        onClick={handleVerifySignupOtp}
                        disabled={isLoading}
                        style={{ padding: '0 16px', borderRadius: '10px', background: '#18181b', color: '#fff', border: 'none', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                      >
                        Confirm
                      </button>
                    </div>
                  </div>
                )}

                <div className="signin-input-wrapper">
                  <label>Password</label>
                  <input 
                    type="password" 
                    className="signin-input-field"
                    placeholder="Create a password" 
                    required 
                    value={password} 
                    onChange={(e) => setPassword(e.target.value)} 
                  />
                </div>

                <div className="signin-input-wrapper">
                  <label>Confirm Password</label>
                  <input 
                    type="password" 
                    className="signin-input-field"
                    placeholder="Re-enter password" 
                    required 
                    value={confirmPassword} 
                    onChange={(e) => setConfirmPassword(e.target.value)} 
                  />
                </div>

                <button type="submit" className="signin-submit-btn" disabled={isLoading}>
                  {isLoading ? 'Creating Account...' : 'Create Account'}
                </button>

                <div style={{ textAlign: 'center', marginTop: '14px', fontSize: '12px', color: '#71717a' }}>
                  Already have an account?{' '}
                  <span 
                    onClick={() => { setView('emailSignIn'); setError(null); setInfoMsg(null); }}
                    style={{ color: '#4f46e5', fontWeight: '600', cursor: 'pointer' }}
                  >
                    Sign In
                  </span>
                </div>
              </form>
            )}

            {/* 4. FORGOT PASSWORD FORM */}
            {view === 'forgotPassword' && (
              <form onSubmit={handleForgotPassword}>
                <div className="signin-input-wrapper">
                  <label>Email Address</label>
                  <input 
                    type="email" 
                    className="signin-input-field"
                    placeholder="name@company.com" 
                    required 
                    value={email} 
                    onChange={(e) => setEmail(e.target.value)} 
                  />
                </div>

                <button type="submit" className="signin-submit-btn" disabled={isLoading}>
                  {isLoading ? 'Sending Code...' : 'Send Reset Code'}
                </button>
              </form>
            )}

            {/* 5. RESET PASSWORD FORM */}
            {view === 'resetPassword' && (
              <form onSubmit={handleResetPassword}>
                <div className="signin-input-wrapper">
                  <label>6-Digit Reset Code</label>
                  <input 
                    type="text" 
                    className="signin-input-field"
                    placeholder="e.g. 123456" 
                    required 
                    maxLength={6}
                    value={otp} 
                    onChange={(e) => setOtp(e.target.value)} 
                  />
                </div>

                <div className="signin-input-wrapper">
                  <label>New Password</label>
                  <input 
                    type="password" 
                    className="signin-input-field"
                    placeholder="At least 8 characters" 
                    required 
                    value={newPassword} 
                    onChange={(e) => setNewPassword(e.target.value)} 
                  />
                </div>

                <button type="submit" className="signin-submit-btn" disabled={isLoading}>
                  {isLoading ? 'Resetting Password...' : 'Set New Password'}
                </button>
              </form>
            )}

          </div>

          {/* Legal / Terms Footer */}
          <div className="signin-modal-footer">
            By continuing, you accept our <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>
          </div>

        </div>

      </div>
    </div>
  );
}
