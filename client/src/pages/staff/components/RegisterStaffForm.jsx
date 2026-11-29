import React, { useState } from 'react';
import { UserPlus, CheckCircle, AlertCircle, Eye, EyeOff } from 'lucide-react';

export const RegisterStaffForm = ({
  name,
  setName,
  email,
  setEmail,
  password,
  setPassword,
  role,
  setRole,
  outletId,
  setOutletId,
  outlets = [],
  outletsLoading = false,
  submitting = false,
  onSubmit,
  successMsg = '',
  errorMsg = ''
}) => {
  const [showPassword, setShowPassword] = useState(false);
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <UserPlus size={16} /> Register New Staff
        </h3>
      </div>

      {successMsg && (
        <div style={{
          background: 'var(--success-bg)',
          color: 'var(--success-text)',
          border: '1px solid var(--success-border)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.65rem 0.85rem',
          fontSize: '0.825rem',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem'
        }}>
          <CheckCircle size={14} />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div style={{
          background: 'var(--danger-bg)',
          color: 'var(--danger-text)',
          border: '1px solid var(--danger-border)',
          borderRadius: 'var(--radius-sm)',
          padding: '0.65rem 0.85rem',
          fontSize: '0.825rem',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem'
        }}>
          <AlertCircle size={14} />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={onSubmit}>
        <div className="form-group">
          <label className="form-label">Full Name</label>
          <input
            type="text"
            className="form-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Alex Johnson"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Email Address</label>
          <input
            type="email"
            className="form-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. alex@fnb.com"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <div style={{ position: 'relative' }}>
            <input
              type={showPassword ? 'text' : 'password'}
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              minLength={6}
              required
              style={{ paddingRight: '2.5rem' }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              style={{
                position: 'absolute',
                right: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                padding: '0.2rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: showPassword ? 'var(--primary)' : 'var(--text-muted)'
              }}
              title={showPassword ? 'Hide password' : 'Show password'}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">System Role</label>
          <select
            className="form-select"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="CASHIER">CASHIER — POS Terminal Only</option>
            <option value="OUTLET_MANAGER">OUTLET_MANAGER — Store Inventory, Menu &amp; Reports</option>
            <option value="HQ_ADMIN">HQ_ADMIN — Global System Administrator</option>
          </select>
        </div>

        {role !== 'HQ_ADMIN' && (
          <div className="form-group">
            <label className="form-label">Assigned Store / Outlet</label>
            <select
              className="form-select"
              value={outletId || (outlets[0]?.id ? String(outlets[0].id) : '')}
              onChange={(e) => setOutletId(e.target.value)}
              disabled={outletsLoading}
              required
            >
              {outlets.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({o.code})
                </option>
              ))}
            </select>
            <div className="form-helper">
              User will be scoped to this store location.
            </div>
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary"
          disabled={submitting}
          style={{ width: '100%', marginTop: '0.5rem', justifyContent: 'center' }}
        >
          {submitting ? 'Registering Staff...' : 'Create Account'}
        </button>
      </form>
    </div>
  );
};
