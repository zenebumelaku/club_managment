import React, { useState } from 'react';
import { GraduationCap, X } from 'lucide-react';
import { useUniSphere } from '../context/UniSphereContext';
import { UserRole } from '../types/unisphere';
import { BrandLogo } from './ClubIcon';

export const LoginPage: React.FC = () => {
  const { loginAs, notify } = useUniSphere();
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [identifier, setIdentifier] = useState('UGR/4821/15');
  const [password, setPassword] = useState('••••••••••');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const handleRoleChange = (role: UserRole) => {
    setSelectedRole(role);
    if (role === 'student') setIdentifier('UGR/4821/15');
    if (role === 'officer') setIdentifier('dawit.mekonnen@aau.edu.et');
    if (role === 'admin') setIdentifier('tigist.tadesse@aau.edu.et');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginAs(selectedRole, identifier);
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotOpen(false);
    setResetEmail('');
    notify('Password reset instructions sent to your AAU email.', 'info');
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-primary-hover via-primary to-primary-hover flex flex-col items-center justify-center p-4 sm:p-6">
      <main className="w-full max-w-md">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl p-6 sm:p-8 flex flex-col gap-6">
          {/* AAU Institutional Header */}
          <header className="flex flex-col items-center text-center gap-3 pb-4 border-b border-outline-variant">
            <BrandLogo size="lg" />
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-[22px] leading-[28px] tracking-[-0.15px] font-semibold text-on-surface text-balance">
                UniSphere AAU Club Management System
              </h1>
              <p className="font-body text-xs text-on-surface-variant">
                Office of Student Services · 2025/26 Academic Year
              </p>
            </div>
          </header>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {/* Role / Portal Access Selector */}
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">Portal Access</span>
              <div role="group" aria-label="Select portal role" className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleRoleChange('student')}
                  className={`px-3 py-2 rounded font-label text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    selectedRole === 'student'
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Student
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleChange('officer')}
                  className={`px-3 py-2 rounded font-label text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    selectedRole === 'officer'
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Club Officer
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleChange('admin')}
                  className={`px-3 py-2 rounded font-label text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    selectedRole === 'admin'
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Admin
                </button>
              </div>
            </div>

            {/* Officer Club-Scope Verification Notice */}
            {selectedRole === 'officer' && (
              <div className="p-3.5 rounded bg-primary-container border border-outline-variant flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-xs font-semibold text-on-primary-container">
                    Assigned Club Scope
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-surface-container-lowest text-primary font-label text-xs font-semibold">
                    Verified Officer
                  </span>
                </div>
                <span className="font-body text-xs text-on-primary-container">
                  You will be signed in exclusively to <strong>AAU Robotics &amp; AI Club</strong>. Officers cannot
                  access other clubs&apos; dashboards.
                </span>
              </div>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-xs font-semibold text-on-surface">
                Student ID or University Email
              </span>
              <input
                type="text"
                name="identifier"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. UGR/4821/15 or name@aau.edu.et"
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition-colors"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-xs font-semibold text-on-surface">Password</span>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="font-label text-xs font-semibold text-primary hover:text-primary-hover transition-colors cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                name="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition-colors"
              />
            </label>

            <div className="flex flex-col gap-3 pt-1">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors shadow-sm cursor-pointer"
              >
                <span className="font-label text-sm font-semibold">Log In</span>
              </button>

              <button
                type="button"
                onClick={() => loginAs(selectedRole, identifier)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary transition-colors cursor-pointer"
              >
                <GraduationCap className="w-[18px] h-[18px]" aria-hidden="true" />
                <span className="font-label text-sm font-semibold">Login with University SSO</span>
              </button>
            </div>
          </form>

          {/* Institutional Access Notice */}
          <footer className="pt-4 border-t border-outline-variant text-center">
            <p className="font-body text-xs text-on-surface-variant text-pretty">
              Only currently enrolled students and authorized staff can access this system.
            </p>
          </footer>
        </div>
      </main>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div
          className="fixed inset-0 z-50 bg-scrim/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-title"
        >
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md shadow-xl max-w-md w-full p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
              <h2 id="forgot-title" className="font-headline text-lg font-semibold text-on-surface">
                Reset University Password
              </h2>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                aria-label="Close password reset"
                className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleForgotSubmit} className="flex flex-col gap-4">
              <p className="text-sm text-on-surface-variant">
                Enter your AAU Student ID or institutional email to receive a reset link from AAU ICT Services.
              </p>
              <input
                type="text"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="name@aau.edu.et or UGR/4821/15"
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="px-4 py-2 rounded border border-outline-variant text-sm font-semibold text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover cursor-pointer"
                >
                  Send Reset Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
