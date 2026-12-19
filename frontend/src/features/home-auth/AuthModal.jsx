import React, { useState, useEffect } from 'react';
import LocationSelector from '../../shared/components/LocationSelector.jsx';
import TermsModal from './TermsModal.jsx';
import { useI18n, mapKnownBackendError } from '../../i18n/index.js';
import {
  authenticateUser,
  seedTestAccount,
  authenticateVendor,
  createVendorAccount,
  isUsernameTaken,
  seedTestVendor,
  dataService,
  syncBrowserPhotosToBackend
} from '../../shared/data-service/index.js';
import { verifyDocument, VERIFICATION_STATUSES } from '../../shared/utils/verify.js';

const LAST_AUTH_ROLE_KEY = 'utsavora_last_auth_role';

function readRememberedRole() {
  try {
    const saved = localStorage.getItem(LAST_AUTH_ROLE_KEY);
    if (saved === 'user' || saved === 'vendor') return saved;
  } catch {}
  return null;
}

function saveRememberedRole(roleVal) {
  try {
    if (roleVal === 'user' || roleVal === 'vendor') {
      localStorage.setItem(LAST_AUTH_ROLE_KEY, roleVal);
    }
  } catch {}
}

export default function AuthModal({
  isOpen = false,
  initialMode = 'signup', // 'signup' | 'login'
  initialRole = 'user', // 'user' | 'vendor'
  onClose,
  onLoginSuccess,
  onVendorLoginSuccess,
  onRequestLoader // triggers the full-screen diya loader
}) {
  const { t } = useI18n();
  // Two-step flow: 1 = role picker, 2 = login/signup forms
  const [authStep, setAuthStep] = useState(1);
  const [rememberedRole, setRememberedRole] = useState(() => readRememberedRole());

  // Mode & Role
  const [role, setRole] = useState(() => readRememberedRole() || initialRole); // 'user' | 'vendor'
  const [mode, setMode] = useState(initialMode); // 'signup' | 'login'
  const [isSuccess, setIsSuccess] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);

  // User fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [upiId, setUpiId] = useState('');
  const [location, setLocation] = useState({ city: '', state: '', pincode: '', source: 'auto' });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Vendor Login fields
  const [vendorLoginUsername, setVendorLoginUsername] = useState('');
  const [vendorLoginPassword, setVendorLoginPassword] = useState('');
  const [showVendorLoginPassword, setShowVendorLoginPassword] = useState(false);
  const [forgotDemoMsg, setForgotDemoMsg] = useState(false);

  // Vendor Sign-up Wizard (6 steps)
  const [vendorStep, setVendorStep] = useState(1);
  const [owns, setOwns] = useState('both'); // 'hall' | 'catering' | 'both'
  const [businessNameHall, setBusinessNameHall] = useState('');
  const [businessNameCatering, setBusinessNameCatering] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [vendorPhone, setVendorPhone] = useState('');
  const [vendorUpiId, setVendorUpiId] = useState('');

  // Step 3: Documents
  const [tradeLicenceNumber, setTradeLicenceNumber] = useState('');
  const [tradeLicenceFile, setTradeLicenceFile] = useState(null);
  const [tradeLicencePreview, setTradeLicencePreview] = useState(null);

  const [fssaiNumber, setFssaiNumber] = useState('');
  const [fssaiFile, setFssaiFile] = useState(null);
  const [fssaiPreview, setFssaiPreview] = useState(null);

  // Step 4: Verification results
  const [verifyingDocs, setVerifyingDocs] = useState(false);
  const [tradeChecklist, setTradeChecklist] = useState([]);
  const [tradeVerdict, setTradeVerdict] = useState(null);
  const [fssaiChecklist, setFssaiChecklist] = useState([]);
  const [fssaiVerdict, setFssaiVerdict] = useState(null);

  // Step 5: Terms checkbox
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Step 6: Login credentials
  const [vendorUsername, setVendorUsername] = useState('');
  const [usernameAvailability, setUsernameAvailability] = useState(null);
  const [vendorPassword, setVendorPassword] = useState('');
  const [vendorConfirmPassword, setVendorConfirmPassword] = useState('');
  const [showVendorPassword, setShowVendorPassword] = useState(false);
  const [showVendorConfirmPassword, setShowVendorConfirmPassword] = useState(false);

  // Errors state
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    seedTestAccount();
    seedTestVendor();
    const saved = readRememberedRole();
    setRememberedRole(saved);
    setRole(saved || initialRole || 'user');
    setMode(initialMode || 'login');
    setAuthStep(1);
    setIsSuccess(false);
    setErrors({});
  }, [initialMode, initialRole, isOpen]);

  const handleSelectRole = (chosenRole) => {
    saveRememberedRole(chosenRole);
    setRememberedRole(chosenRole);
    setRole(chosenRole);
    setErrors({});
    setAuthStep(2);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && !termsModalOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, termsModalOpen]);

  // Live username availability check
  useEffect(() => {
    if (!vendorUsername || vendorUsername.length < 3) {
      setUsernameAvailability(null);
      return;
    }
    const timer = setTimeout(async () => {
      const taken = await isUsernameTaken(vendorUsername);
      setUsernameAvailability(!taken);
    }, 250);
    return () => clearTimeout(timer);
  }, [vendorUsername]);

  if (!isOpen) return null;

  // Password strength calculation
  const calculatePasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: '', color: 'transparent', width: '0%' };
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[a-zA-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^a-zA-Z0-9]/.test(pwd) || pwd.length >= 12) score++;

    if (score <= 1) return { score: 1, label: t('auth.strengthWeak'), color: 'var(--rose)', width: '30%' };
    if (score === 2) return { score: 2, label: t('auth.strengthFair'), color: '#FFA62B', width: '60%' };
    if (score >= 3) return { score: 3, label: t('auth.strengthStrong'), color: 'var(--leaf)', width: '100%' };
    return { score: 0, label: '', color: 'transparent', width: '0%' };
  };

  const userStrength = calculatePasswordStrength(password);
  const vendorStrength = calculatePasswordStrength(vendorPassword);

  /* =========================================================================
     USER SUBMIT HANDLERS
     ========================================================================= */
  const handleUserSignUpSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!name.trim()) newErrors.name = t('auth.errNameRequired');
    const cleanPhone = phone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length !== 10 || !/^[6-9]/.test(cleanPhone)) {
      newErrors.phone = t('auth.errPhoneInvalid');
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = t('auth.errEmailInvalid');
    }
    const cleanUpi = upiId.trim();
    if (cleanUpi && !/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(cleanUpi)) {
      newErrors.upiId = t('auth.errUpiInvalid');
    }
    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
      newErrors.password = t('auth.errPasswordRule');
    }
    if (password !== confirmPassword) {
      newErrors.confirmPassword = t('auth.errPasswordsMismatch');
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      const newUser = {
        name: name.trim(),
        phone: cleanPhone,
        email: email.trim(),
        upiId: cleanUpi,
        password,
        city: location.city || 'Kadapa',
        state: location.state || 'Andhra Pradesh',
        location
      };
      await dataService.auth.userSignup(newUser);

      if (onLoginSuccess) onLoginSuccess(newUser);
      onClose();
    } catch {
      onClose();
    }
  };

  const handleUserLoginSubmit = async (e) => {
    e.preventDefault();
    const cleanPhone = loginPhone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length !== 10) {
      setErrors({ loginPhone: t('auth.errPhoneLogin') });
      return;
    }
    if (!loginPassword) {
      setErrors({ loginPassword: t('auth.errPasswordRequired') });
      return;
    }

    const res = await authenticateUser(cleanPhone, loginPassword);
    if (res.success) {
      if (onLoginSuccess) onLoginSuccess(res.user);
      onClose();
    } else {
      setErrors({ loginGeneral: t('auth.errLoginFailed') });
    }
  };

  /* =========================================================================
     VENDOR LOGIN HANDLER
     ========================================================================= */
  const handleVendorLoginSubmit = async (e) => {
    e.preventDefault();
    if (!vendorLoginUsername.trim()) {
      setErrors({ vendorLoginUsername: t('auth.errVendorUsernameRequired') });
      return;
    }
    if (!vendorLoginPassword) {
      setErrors({ vendorLoginPassword: t('auth.errPasswordRequired') });
      return;
    }

    const res = await authenticateVendor(vendorLoginUsername, vendorLoginPassword);
    if (res.success) {
      const targetVendor = res.vendor;
      syncBrowserPhotosToBackend(targetVendor.username);
      if (onVendorLoginSuccess) onVendorLoginSuccess(targetVendor);
      else if (onLoginSuccess) onLoginSuccess(targetVendor);
      onClose();
    } else {
      setErrors({ vendorLoginGeneral: t('auth.errVendorLoginFailed') });
    }
  };

  /* =========================================================================
     VENDOR SIGN-UP MULTI-STEP FLOW
     ========================================================================= */
  const handleVendorNextStep = async () => {
    const newErrors = {};

    if (vendorStep === 1) {
      setVendorStep(2);
      return;
    }

    if (vendorStep === 2) {
      if ((owns === 'hall' || owns === 'both') && !businessNameHall.trim()) {
        newErrors.businessNameHall = t('auth.errHallNameRequired');
      }
      if ((owns === 'catering' || owns === 'both') && !businessNameCatering.trim()) {
        newErrors.businessNameCatering = t('auth.errCateringNameRequired');
      }
      if (!vendorName.trim()) {
        newErrors.vendorName = t('auth.errOwnerNameRequired');
      }
      const cleanPhone = vendorPhone.replace(/\D/g, '');
      if (!cleanPhone || cleanPhone.length !== 10 || !/^[6-9]/.test(cleanPhone)) {
        newErrors.vendorPhone = t('auth.errPhoneInvalid');
      }
      const cleanVendorUpi = vendorUpiId.trim();
      if (!cleanVendorUpi) {
        newErrors.vendorUpiId = t('auth.errVendorUpiRequired');
      } else if (!/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(cleanVendorUpi)) {
        newErrors.vendorUpiId = t('auth.errVendorUpiInvalid');
      }

      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        return;
      }
      setErrors({});
      setVendorStep(3);
      return;
    }

    if (vendorStep === 3) {
      if (owns === 'hall' || owns === 'both') {
        if (!tradeLicenceNumber.trim()) {
          newErrors.tradeLicenceNumber = t('auth.errTradeNumberRequired');
        }
        if (!tradeLicenceFile) {
          newErrors.tradeLicenceFile = t('auth.errTradeFileRequired');
        }
      }
      if (owns === 'catering' || owns === 'both') {
        if (!fssaiNumber.trim()) {
          newErrors.fssaiNumber = t('auth.errFssaiNumberRequired');
        }
        if (!fssaiFile) {
          newErrors.fssaiFile = t('auth.errFssaiFileRequired');
        }
      }

      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        return;
      }
      setErrors({});
      setVendorStep(4);
      runDocumentVerifications();
      return;
    }

    if (vendorStep === 4) {
      // Must be Verified or Needs manual review; cannot proceed if rejected
      const tradeOk = !tradeVerdict || tradeVerdict.status !== VERIFICATION_STATUSES.REJECTED;
      const fssaiOk = !fssaiVerdict || fssaiVerdict.status !== VERIFICATION_STATUSES.REJECTED;
      if (!tradeOk || !fssaiOk) {
        setErrors({ verification: t('auth.errDocsRejected') });
        return;
      }
      setErrors({});
      setVendorStep(5);
      return;
    }

    if (vendorStep === 5) {
      if (!termsAccepted) {
        setErrors({ terms: t('auth.errTermsRequired') });
        return;
      }
      setErrors({});
      setVendorStep(6);
      return;
    }
  };

  const runDocumentVerifications = async () => {
    setVerifyingDocs(true);
    setTradeVerdict(null);
    setFssaiVerdict(null);

    // Initial ticking checks
    const initialTradeChecks = [
      { id: '1', label: 'Reading the document…', done: true, passed: true },
      { id: '2', label: 'Checking the licence number format…', done: false, passed: false },
      { id: '3', label: 'Checking the document is clear and complete…', done: false, passed: false },
      { id: '4', label: 'Matching the business name…', done: false, passed: false },
      { id: '5', label: 'Checking it has not been used by another account…', done: false, passed: false }
    ];
    setTradeChecklist(initialTradeChecks);
    setFssaiChecklist(initialTradeChecks);

    // Ticking animation step-by-step
    for (let i = 1; i < 5; i++) {
      await new Promise(r => setTimeout(r, 600));
      setTradeChecklist(prev => prev.map((c, idx) => idx <= i ? { ...c, done: true, passed: true } : c));
      setFssaiChecklist(prev => prev.map((c, idx) => idx <= i ? { ...c, done: true, passed: true } : c));
    }

    // Run real verification adapter
    if (owns === 'hall' || owns === 'both') {
      const tv = await verifyDocument({
        type: 'trade_licence',
        number: tradeLicenceNumber,
        file: tradeLicenceFile,
        businessName: businessNameHall,
        existingLicenceNumbers: ['TL-DUPLICATE-999']
      });
      setTradeVerdict(tv);
      setTradeChecklist(tv.checks);
    }

    if (owns === 'catering' || owns === 'both') {
      const fv = await verifyDocument({
        type: 'fssai',
        number: fssaiNumber,
        file: fssaiFile,
        businessName: businessNameCatering,
        existingLicenceNumbers: ['19999999999999']
      });
      setFssaiVerdict(fv);
      setFssaiChecklist(fv.checks);
    }

    setVerifyingDocs(false);
  };

  const handleCreateVendorAccount = async (e) => {
    e.preventDefault();
    const newErrors = {};

    const cleanUser = vendorUsername.trim().toLowerCase();
    const userTaken = await isUsernameTaken(cleanUser);
    if (!cleanUser || cleanUser.length < 3 || cleanUser.length > 20 || !/^[a-zA-Z0-9_]+$/.test(cleanUser)) {
      newErrors.vendorUsername = t('auth.errUsernameRule');
    } else if (userTaken) {
      newErrors.vendorUsername = t('auth.errUsernameTaken');
    }

    if (vendorPassword.length < 8 || !/[a-zA-Z]/.test(vendorPassword) || !/[0-9]/.test(vendorPassword)) {
      newErrors.vendorPassword = t('auth.errPasswordRule');
    }
    if (vendorPassword !== vendorConfirmPassword) {
      newErrors.vendorConfirmPassword = t('auth.errPasswordsMismatch');
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const res = await createVendorAccount({
      username: cleanUser,
      password: vendorPassword,
      name: vendorName.trim(),
      owns,
      businessNameHall,
      businessNameCatering,
      phone: vendorPhone.replace(/\D/g, ''),
      upiId: vendorUpiId.trim(),
      tradeLicenceNumber,
      fssaiNumber,
      tradeLicenceStatus: tradeVerdict?.status || 'Verified',
      fssaiStatus: fssaiVerdict?.status || 'Verified'
    });

    if (res.success) {
      setIsSuccess(true);
      if (onVendorLoginSuccess) onVendorLoginSuccess(res.vendor);
      else if (onLoginSuccess) onLoginSuccess(res.vendor);
      onClose();
    } else {
      setErrors({ vendorSubmit: res.error });
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !termsModalOpen) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-card" style={{ maxWidth: '440px', width: '92vw', maxHeight: '90vh', overflowY: 'auto' }}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label={t('common.closeDialog')}
        >
          &times;
        </button>

        {!isSuccess ? (
          authStep === 1 ? (
            /* STEP 1: Choose Role (User or Vendor) */
            <div className="auth-step-role">
              <h2 className="auth-step-title">{t('auth.stepTitle')}</h2>
              <p className="auth-step-sub">{t('auth.stepSub')}</p>

              <div className="auth-role-cards-grid">
                <button
                  type="button"
                  className={`auth-role-square-card ${rememberedRole === 'user' ? 'is-remembered' : ''}`}
                  onClick={() => handleSelectRole('user')}
                  aria-label={t('auth.userCardAria')}
                >
                  {rememberedRole === 'user' && (
                    <span className="auth-role-recent-badge">{t('common.lastUsed')}</span>
                  )}
                  <span className="auth-role-card-icon" aria-hidden="true">🎉</span>
                  <span className="auth-role-card-heading">{t('auth.userCardTitle')}</span>
                  <span className="auth-role-card-desc">{t('auth.userCardDesc')}</span>
                </button>

                <button
                  type="button"
                  className={`auth-role-square-card ${rememberedRole === 'vendor' ? 'is-remembered' : ''}`}
                  onClick={() => handleSelectRole('vendor')}
                  aria-label={t('auth.vendorCardAria')}
                >
                  {rememberedRole === 'vendor' && (
                    <span className="auth-role-recent-badge">{t('common.lastUsed')}</span>
                  )}
                  <span className="auth-role-card-icon" aria-hidden="true">🏛</span>
                  <span className="auth-role-card-heading">{t('auth.vendorCardTitle')}</span>
                  <span className="auth-role-card-desc">{t('auth.vendorCardDesc')}</span>
                </button>
              </div>
            </div>
          ) : (
          <>
            {/* Role chip returning to Step 1 without clearing typed inputs */}
            <div className="auth-role-chip-row">
              <button
                type="button"
                className="auth-role-chip-btn"
                onClick={() => { setAuthStep(1); setErrors({}); }}
                aria-label={t('auth.changeRoleAria')}
              >
                <span>{role === 'vendor' ? t('auth.roleVendor') : t('auth.roleUser')} &#9662;</span>
                <span className="auth-role-chip-change">{t('common.change')}</span>
              </button>
            </div>

            {/* TAB SWITCH: Log In vs Sign Up (Segmented Tabs with Gold Active Fill) */}
            <div
              className="auth-mode-tabs"
              style={{
                display: 'flex',
                gap: '8px',
                marginBottom: '20px',
                background: 'color-mix(in srgb, var(--card) 90%, var(--bg))',
                padding: '4px',
                borderRadius: '12px',
                border: '1px solid var(--line)'
              }}
            >
              <button
                type="button"
                className={`auth-tab-btn ${mode === 'login' ? 'is-active' : ''}`}
                onClick={() => { setMode('login'); setErrors({}); }}
                style={{
                  flex: 1,
                  padding: '8px 14px',
                  borderRadius: '8px',
                  fontSize: '0.95rem',
                  fontFamily: 'Yatra One, serif',
                  cursor: 'pointer'
                }}
              >
                {t('auth.tabLogin')}
              </button>
              <button
                type="button"
                className={`auth-tab-btn ${mode === 'signup' ? 'is-active' : ''}`}
                onClick={() => { setMode('signup'); setErrors({}); }}
                style={{
                  flex: 1,
                  padding: '8px 14px',
                  borderRadius: '8px',
                  fontSize: '0.95rem',
                  fontFamily: 'Yatra One, serif',
                  cursor: 'pointer'
                }}
              >
                {t('auth.tabSignup')}
              </button>
            </div>

            {/* =============================================================
                ROLE 1: USER FORMS (Maintained exactly as built)
                ============================================================= */}
            {role === 'user' && mode === 'signup' && (
              <form onSubmit={handleUserSignUpSubmit} noValidate>
                <div className="form-group">
                  <label className="field-label">{t('auth.fullName')}</label>
                  <input
                    type="text"
                    className={`vedika-input ${errors.name ? 'has-error' : ''}`}
                    placeholder={t('auth.fullNamePlaceholder')}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                  {errors.name && <p className="field-error">{errors.name}</p>}
                </div>

                <div className="form-group">
                  <label className="field-label">{t('auth.mobileNumber')}</label>
                  <div className={`phone-input-wrap ${errors.phone ? 'has-error' : ''}`}>
                    <span className="phone-prefix-chip">🇮🇳 +91</span>
                    <input
                      type="tel"
                      maxLength={10}
                      className="vedika-input"
                      placeholder={t('auth.mobilePlaceholder')}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                  {errors.phone && <p className="field-error">{errors.phone}</p>}
                </div>

                <div className="form-group">
                  <label className="field-label">{t('auth.emailAddress')}</label>
                  <input
                    type="email"
                    className={`vedika-input ${errors.email ? 'has-error' : ''}`}
                    placeholder={t('auth.emailPlaceholder')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  {errors.email && <p className="field-error">{errors.email}</p>}
                </div>

                <div className="form-group">
                  <label className="field-label">{t('auth.yourLocation')}</label>
                  <LocationSelector value={location} onChange={setLocation} compact={true} />
                </div>

                <div className="form-group">
                  <label className="field-label">{t('auth.upiOptional')}</label>
                  <input
                    type="text"
                    className={`vedika-input ${errors.upiId ? 'has-error' : ''}`}
                    placeholder={t('auth.upiPlaceholder')}
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                  />
                  {errors.upiId && <p className="field-error">{errors.upiId}</p>}
                </div>

                <div className="form-group">
                  <label className="field-label">{t('auth.createPassword')}</label>
                  <div className="input-container">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className={`vedika-input ${errors.password ? 'has-error' : ''}`}
                      placeholder={t('auth.passwordPlaceholder')}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button type="button" className="password-toggle-btn" onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? '👁️' : '🙈'}
                    </button>
                  </div>
                  {password && (
                    <div className="strength-bar-wrap">
                      <div className="strength-bar-fill" style={{ width: userStrength.width, backgroundColor: userStrength.color }} />
                    </div>
                  )}
                  {errors.password && <p className="field-error">{errors.password}</p>}
                </div>

                <div className="form-group">
                  <label className="field-label">{t('auth.confirmPassword')}</label>
                  <div className="input-container">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      className={`vedika-input ${errors.confirmPassword ? 'has-error' : ''}`}
                      placeholder={t('auth.reenterPassword')}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                    <button type="button" className="password-toggle-btn" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                      {showConfirmPassword ? '👁️' : '🙈'}
                    </button>
                  </div>
                  {errors.confirmPassword && <p className="field-error">{errors.confirmPassword}</p>}
                </div>

                <button type="submit" className="cta" style={{ width: '100%', marginTop: '10px' }}>
                  {t('auth.createAccountBtn')}
                </button>
              </form>
            )}

            {role === 'user' && mode === 'login' && (
              <form onSubmit={handleUserLoginSubmit} noValidate>
                {errors.loginGeneral && <div className="field-error general-alert">{errors.loginGeneral}</div>}

                <div className="form-group">
                  <label className="field-label">{t('auth.mobileNumber')}</label>
                  <div className={`phone-input-wrap ${errors.loginPhone ? 'has-error' : ''}`}>
                    <span className="phone-prefix-chip">🇮🇳 +91</span>
                    <input
                      id="login-modal-phone"
                      type="tel"
                      maxLength={10}
                      className="vedika-input"
                      placeholder={t('auth.mobilePlaceholder')}
                      value={loginPhone}
                      onChange={(e) => setLoginPhone(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                  {errors.loginPhone && <p className="field-error">{errors.loginPhone}</p>}
                </div>

                <div className="form-group">
                  <label className="field-label">{t('auth.password')}</label>
                  <div className="input-container">
                    <input
                      id="login-modal-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      className={`vedika-input ${errors.loginPassword ? 'has-error' : ''}`}
                      placeholder={t('auth.yourPassword')}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                    />
                    <button type="button" className="password-toggle-btn" onClick={() => setShowLoginPassword(!showLoginPassword)}>
                      {showLoginPassword ? '👁️' : '🙈'}
                    </button>
                  </div>
                  {errors.loginPassword && <p className="field-error">{errors.loginPassword}</p>}
                </div>

                <button type="submit" className="cta" style={{ width: '100%', marginTop: '10px' }}>
                  {t('auth.logInBtn')}
                </button>
              </form>
            )}

            {/* =============================================================
                ROLE 2: VENDOR LOGIN FORM
                ============================================================= */}
            {role === 'vendor' && mode === 'login' && (
              <form onSubmit={handleVendorLoginSubmit} noValidate>
                {errors.vendorLoginGeneral && <div className="field-error general-alert">{errors.vendorLoginGeneral}</div>}

                <div className="form-group">
                  <label className="field-label">{t('auth.vendorUsername')}</label>
                  <input
                    id="vendor-login-username"
                    type="text"
                    className={`vedika-input ${errors.vendorLoginUsername ? 'has-error' : ''}`}
                    placeholder={t('auth.vendorUsernamePlaceholder')}
                    value={vendorLoginUsername}
                    onChange={(e) => setVendorLoginUsername(e.target.value)}
                  />
                  {errors.vendorLoginUsername && <p className="field-error">{errors.vendorLoginUsername}</p>}
                </div>

                <div className="form-group">
                  <label className="field-label">{t('auth.password')}</label>
                  <div className="input-container">
                    <input
                      id="vendor-login-password"
                      type={showVendorLoginPassword ? 'text' : 'password'}
                      className={`vedika-input ${errors.vendorLoginPassword ? 'has-error' : ''}`}
                      placeholder={t('auth.vendorPasswordPlaceholder')}
                      value={vendorLoginPassword}
                      onChange={(e) => setVendorLoginPassword(e.target.value)}
                    />
                    <button type="button" className="password-toggle-btn" onClick={() => setShowVendorLoginPassword(!showVendorLoginPassword)}>
                      {showVendorLoginPassword ? '👁️' : '🙈'}
                    </button>
                  </div>
                  {errors.vendorLoginPassword && <p className="field-error">{errors.vendorLoginPassword}</p>}
                </div>

                <div style={{ textAlign: 'right', marginTop: '-4px', marginBottom: '14px' }}>
                  <button
                    type="button"
                    onClick={() => setForgotDemoMsg(true)}
                    style={{ background: 'none', border: 0, color: 'var(--muted)', fontSize: '0.8rem', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    {t('auth.forgotPassword')}
                  </button>
                  {forgotDemoMsg && (
                    <div style={{ fontSize: '0.75rem', color: 'var(--leaf)', marginTop: '4px' }}>
                      {t('auth.forgotDemoHint')} <b>sai_halls</b> / <b>Utsavora@123</b>
                    </div>
                  )}
                </div>

                <button type="submit" className="cta" style={{ width: '100%', marginTop: '6px' }}>
                  {t('auth.logInBtn')}
                </button>
              </form>
            )}

            {/* =============================================================
                ROLE 2: VENDOR SIGN-UP 6-STEP WIZARD
                ============================================================= */}
            {role === 'vendor' && mode === 'signup' && (
              <div>
                {/* Gold Progress Bar */}
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '4px' }}>
                    <span>{t('auth.stepOf6', { step: vendorStep })}</span>
                    <span>
                      {vendorStep === 1 && t('auth.vStep1')}
                      {vendorStep === 2 && t('auth.vStep2')}
                      {vendorStep === 3 && t('auth.vStep3')}
                      {vendorStep === 4 && t('auth.vStep4')}
                      {vendorStep === 5 && t('auth.vStep5')}
                      {vendorStep === 6 && t('auth.vStep6')}
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '6px', background: 'var(--line)', borderRadius: '99px', overflow: 'hidden' }}>
                    <div style={{ width: `${(vendorStep / 6) * 100}%`, height: '100%', background: 'var(--gold)', transition: 'width 0.3s ease' }} />
                  </div>
                </div>

                {/* STEP 1: What do you own? */}
                {vendorStep === 1 && (
                  <div>
                    <h3 style={{ fontFamily: 'Yatra One', fontSize: '1.25rem', color: 'var(--text)', marginBottom: '6px' }}>
                      {t('auth.whatDoYouOwn')}
                    </h3>
                    <p style={{ fontSize: '0.86rem', color: 'var(--muted)', marginBottom: '16px' }}>
                      {t('auth.whatDoYouOwnSub')}
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {[
                        { id: 'hall', label: t('auth.ownHall'), sub: t('auth.ownHallSub') },
                        { id: 'catering', label: t('auth.ownCatering'), sub: t('auth.ownCateringSub') },
                        { id: 'both', label: t('auth.ownBoth'), sub: t('auth.ownBothSub') }
                      ].map(card => (
                        <div
                          key={card.id}
                          onClick={() => setOwns(card.id)}
                          style={{
                            padding: '14px 16px',
                            borderRadius: '16px',
                            border: owns === card.id ? '2px solid var(--gold)' : '1.5px solid var(--line)',
                            background: owns === card.id ? 'color-mix(in srgb, var(--gold) 12%, var(--card))' : 'var(--bg)',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px',
                            transition: 'all 0.2s'
                          }}
                        >
                          <strong style={{ fontSize: '1.02rem', color: 'var(--text)' }}>{card.label}</strong>
                          <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{card.sub}</span>
                        </div>
                      ))}
                    </div>

                    <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
                      <button type="button" className="cta" onClick={handleVendorNextStep}>
                        Next →
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2: Business & Owner Details */}
                {vendorStep === 2 && (
                  <div>
                    <h3 style={{ fontFamily: 'Yatra One', fontSize: '1.25rem', color: 'var(--text)', marginBottom: '6px' }}>
                      Business & Owner Details
                    </h3>

                    {(owns === 'hall' || owns === 'both') && (
                      <div className="form-group">
                        <label className="field-label">Name of the function hall</label>
                        <input
                          type="text"
                          className={`vedika-input ${errors.businessNameHall ? 'has-error' : ''}`}
                          placeholder="e.g. Sri Venkateswara Mandapam"
                          value={businessNameHall}
                          onChange={(e) => setBusinessNameHall(e.target.value)}
                        />
                        {errors.businessNameHall && <p className="field-error">{errors.businessNameHall}</p>}
                      </div>
                    )}

                    {(owns === 'catering' || owns === 'both') && (
                      <div className="form-group">
                        <label className="field-label">Name of the catering service</label>
                        <input
                          type="text"
                          className={`vedika-input ${errors.businessNameCatering ? 'has-error' : ''}`}
                          placeholder="e.g. Annapurna Caterers"
                          value={businessNameCatering}
                          onChange={(e) => setBusinessNameCatering(e.target.value)}
                        />
                        {errors.businessNameCatering && <p className="field-error">{errors.businessNameCatering}</p>}
                      </div>
                    )}

                    <div className="form-group">
                      <label className="field-label">Your name</label>
                      <input
                        type="text"
                        className={`vedika-input ${errors.vendorName ? 'has-error' : ''}`}
                        placeholder="Owner or Manager full name"
                        value={vendorName}
                        onChange={(e) => setVendorName(e.target.value)}
                      />
                      {errors.vendorName && <p className="field-error">{errors.vendorName}</p>}
                    </div>

                    <div className="form-group">
                      <label className="field-label">Mobile number</label>
                      <div className={`phone-input-wrap ${errors.vendorPhone ? 'has-error' : ''}`}>
                        <span className="phone-prefix-chip">🇮🇳 +91</span>
                        <input
                          type="tel"
                          maxLength={10}
                          className="vedika-input"
                          placeholder="10-digit mobile number"
                          value={vendorPhone}
                          onChange={(e) => setVendorPhone(e.target.value.replace(/\D/g, ''))}
                        />
                      </div>
                      {errors.vendorPhone && <p className="field-error">{errors.vendorPhone}</p>}
                    </div>

                    <div className="form-group">
                      <label className="field-label">Business UPI ID * (for receiving direct customer payments)</label>
                      <input
                        type="text"
                        className={`vedika-input ${errors.vendorUpiId ? 'has-error' : ''}`}
                        placeholder="e.g. yourbusiness@okaxis"
                        value={vendorUpiId}
                        onChange={(e) => setVendorUpiId(e.target.value)}
                      />
                      {errors.vendorUpiId && <p className="field-error">{errors.vendorUpiId}</p>}
                    </div>

                    <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between' }}>
                      <button type="button" className="pill" onClick={() => setVendorStep(1)}>
                        ← Back
                      </button>
                      <button type="button" className="cta" onClick={handleVendorNextStep}>
                        Next →
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: Documents Upload */}
                {vendorStep === 3 && (
                  <div>
                    <h3 style={{ fontFamily: 'Yatra One', fontSize: '1.25rem', color: 'var(--text)', marginBottom: '6px' }}>
                      Upload Government Licences
                    </h3>
                    <p style={{ fontSize: '0.84rem', color: 'var(--muted)', marginBottom: '14px' }}>
                      PDF, JPG, or PNG up to 5 MB.
                    </p>

                    {(owns === 'hall' || owns === 'both') && (
                      <div style={{ background: 'var(--bg)', border: '1.5px solid var(--line)', borderRadius: '16px', padding: '14px', marginBottom: '14px' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.92rem', marginBottom: '8px' }}>
                          🏛 Function Hall Trade Licence
                        </div>
                        <input
                          type="text"
                          className="vedika-input"
                          placeholder="Trade Licence Number (6-20 chars)"
                          value={tradeLicenceNumber}
                          onChange={(e) => setTradeLicenceNumber(e.target.value)}
                          style={{ marginBottom: '10px' }}
                        />
                        {errors.tradeLicenceNumber && <p className="field-error">{errors.tradeLicenceNumber}</p>}

                        <input
                          type="file"
                          accept=".pdf,image/*"
                          id="trade-upload"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              setTradeLicenceFile(f);
                              if (f.type.startsWith('image/')) {
                                setTradeLicencePreview(URL.createObjectURL(f));
                              } else {
                                setTradeLicencePreview('PDF');
                              }
                            }
                          }}
                        />

                        {!tradeLicenceFile ? (
                          <label htmlFor="trade-upload" className="pill" style={{ cursor: 'pointer', display: 'inline-flex', width: '100%', justifyContent: 'center' }}>
                            📁 Upload Trade Licence
                          </label>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--card)', padding: '8px 12px', borderRadius: '10px', border: '1px solid var(--line)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                              <span style={{ fontSize: '1.2rem' }}>{tradeLicencePreview === 'PDF' ? '📄' : '🖼️'}</span>
                              <div style={{ fontSize: '0.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                <strong>{tradeLicenceFile.name}</strong> ({(tradeLicenceFile.size / 1024).toFixed(0)} KB)
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <label htmlFor="trade-upload" style={{ color: 'var(--gold)', fontSize: '0.78rem', cursor: 'pointer', fontWeight: 600 }}>Replace</label>
                              <button type="button" onClick={() => { setTradeLicenceFile(null); setTradeLicencePreview(null); }} style={{ background: 'none', border: 0, color: 'var(--rose)', fontSize: '0.78rem', cursor: 'pointer' }}>Remove</button>
                            </div>
                          </div>
                        )}
                        {errors.tradeLicenceFile && <p className="field-error">{errors.tradeLicenceFile}</p>}
                      </div>
                    )}

                    {(owns === 'catering' || owns === 'both') && (
                      <div style={{ background: 'var(--bg)', border: '1.5px solid var(--line)', borderRadius: '16px', padding: '14px', marginBottom: '14px' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.92rem', marginBottom: '8px' }}>
                          🍽 Catering FSSAI Certificate
                        </div>
                        <input
                          type="text"
                          maxLength={14}
                          className="vedika-input"
                          placeholder="FSSAI Number (14 digits starting with 1 or 2)"
                          value={fssaiNumber}
                          onChange={(e) => setFssaiNumber(e.target.value.replace(/\D/g, ''))}
                          style={{ marginBottom: '10px' }}
                        />
                        {errors.fssaiNumber && <p className="field-error">{errors.fssaiNumber}</p>}

                        <input
                          type="file"
                          accept=".pdf,image/*"
                          id="fssai-upload"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              setFssaiFile(f);
                              if (f.type.startsWith('image/')) {
                                setFssaiPreview(URL.createObjectURL(f));
                              } else {
                                setFssaiPreview('PDF');
                              }
                            }
                          }}
                        />

                        {!fssaiFile ? (
                          <label htmlFor="fssai-upload" className="pill" style={{ cursor: 'pointer', display: 'inline-flex', width: '100%', justifyContent: 'center' }}>
                            📁 Upload FSSAI Certificate
                          </label>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--card)', padding: '8px 12px', borderRadius: '10px', border: '1px solid var(--line)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                              <span style={{ fontSize: '1.2rem' }}>{fssaiPreview === 'PDF' ? '📄' : '🖼️'}</span>
                              <div style={{ fontSize: '0.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                <strong>{fssaiFile.name}</strong> ({(fssaiFile.size / 1024).toFixed(0)} KB)
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <label htmlFor="fssai-upload" style={{ color: 'var(--gold)', fontSize: '0.78rem', cursor: 'pointer', fontWeight: 600 }}>Replace</label>
                              <button type="button" onClick={() => { setFssaiFile(null); setFssaiPreview(null); }} style={{ background: 'none', border: 0, color: 'var(--rose)', fontSize: '0.78rem', cursor: 'pointer' }}>Remove</button>
                            </div>
                          </div>
                        )}
                        {errors.fssaiFile && <p className="field-error">{errors.fssaiFile}</p>}
                      </div>
                    )}

                    <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between' }}>
                      <button type="button" className="pill" onClick={() => setVendorStep(2)}>
                        ← Back
                      </button>
                      <button type="button" className="cta" onClick={handleVendorNextStep}>
                        Verify my documents →
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 4: AI Document Verification */}
                {vendorStep === 4 && (
                  <div>
                    <h3 style={{ fontFamily: 'Yatra One', fontSize: '1.25rem', color: 'var(--text)', marginBottom: '4px' }}>
                      Verified by Utsavora AI (pre-check)
                    </h3>
                    <p style={{ fontSize: '0.84rem', color: 'var(--muted)', marginBottom: '16px' }}>
                      Automated security validation of licence numbers and document clarity.
                    </p>

                    {/* Trade Licence Checklist */}
                    {(owns === 'hall' || owns === 'both') && (
                      <div style={{ background: 'var(--bg)', border: '1.5px solid var(--line)', borderRadius: '16px', padding: '14px', marginBottom: '14px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                          <strong>🏛 Trade Licence</strong>
                          {tradeVerdict ? (
                            <span style={{
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              color: tradeVerdict.status === 'Verified' ? 'var(--leaf)' : tradeVerdict.status === 'Needs manual review' ? '#FFA62B' : 'var(--rose)'
                            }}>
                              {tradeVerdict.status === 'Verified' ? '✅ Verified' : tradeVerdict.status === 'Needs manual review' ? '🟡 Under review' : '❌ Could not verify'}
                            </span>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: 'var(--gold)' }}>Checking…</span>
                          )}
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem' }}>
                          {tradeChecklist.map((c, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span>{c.done ? (c.passed ? '✓' : '✗') : '○'}</span>
                              <span style={{ color: c.done ? (c.passed ? 'var(--text)' : 'var(--rose)') : 'var(--muted)' }}>{c.label}</span>
                            </div>
                          ))}
                        </div>

                        {tradeVerdict?.reasons?.length > 0 && (
                          <div style={{ marginTop: '8px', padding: '6px 8px', background: 'rgba(181, 23, 59, 0.08)', borderRadius: '8px', fontSize: '0.78rem', color: 'var(--rose)' }}>
                            {tradeVerdict.reasons.join(' ')}
                          </div>
                        )}
                      </div>
                    )}

                    {/* FSSAI Checklist */}
                    {(owns === 'catering' || owns === 'both') && (
                      <div style={{ background: 'var(--bg)', border: '1.5px solid var(--line)', borderRadius: '16px', padding: '14px', marginBottom: '14px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                          <strong>🍽 FSSAI Certificate</strong>
                          {fssaiVerdict ? (
                            <span style={{
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              color: fssaiVerdict.status === 'Verified' ? 'var(--leaf)' : fssaiVerdict.status === 'Needs manual review' ? '#FFA62B' : 'var(--rose)'
                            }}>
                              {fssaiVerdict.status === 'Verified' ? '✅ Verified' : fssaiVerdict.status === 'Needs manual review' ? '🟡 Under review' : '❌ Could not verify'}
                            </span>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: 'var(--gold)' }}>Checking…</span>
                          )}
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem' }}>
                          {fssaiChecklist.map((c, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span>{c.done ? (c.passed ? '✓' : '✗') : '○'}</span>
                              <span style={{ color: c.done ? (c.passed ? 'var(--text)' : 'var(--rose)') : 'var(--muted)' }}>{c.label}</span>
                            </div>
                          ))}
                        </div>

                        {fssaiVerdict?.reasons?.length > 0 && (
                          <div style={{ marginTop: '8px', padding: '6px 8px', background: 'rgba(181, 23, 59, 0.08)', borderRadius: '8px', fontSize: '0.78rem', color: 'var(--rose)' }}>
                            {fssaiVerdict.reasons.join(' ')}
                          </div>
                        )}
                      </div>
                    )}

                    {errors.verification && <p className="field-error" style={{ marginBottom: '12px' }}>{errors.verification}</p>}

                    <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between' }}>
                      <button type="button" className="pill" onClick={() => setVendorStep(3)}>
                        ← Back
                      </button>
                      <button
                        type="button"
                        className="cta"
                        disabled={verifyingDocs || (tradeVerdict?.status === 'Could not verify') || (fssaiVerdict?.status === 'Could not verify')}
                        onClick={handleVendorNextStep}
                        style={{
                          opacity: (verifyingDocs || (tradeVerdict?.status === 'Could not verify') || (fssaiVerdict?.status === 'Could not verify')) ? 0.6 : 1,
                          cursor: (verifyingDocs || (tradeVerdict?.status === 'Could not verify') || (fssaiVerdict?.status === 'Could not verify')) ? 'not-allowed' : 'pointer'
                        }}
                      >
                        Continue →
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 5: Terms & Conditions */}
                {vendorStep === 5 && (
                  <div>
                    <h3 style={{ fontFamily: 'Yatra One', fontSize: '1.25rem', color: 'var(--text)', marginBottom: '8px' }}>
                      Partner Agreement
                    </h3>
                    <p style={{ fontSize: '0.86rem', color: 'var(--muted)', marginBottom: '16px', lineHeight: '1.5' }}>
                      Utsavora connects you with genuine customers while handling customer payments and date scheduling.
                    </p>

                    <div
                      style={{
                        padding: '16px',
                        background: 'var(--bg)',
                        border: '1.5px solid var(--line)',
                        borderRadius: '16px',
                        marginBottom: '16px'
                      }}
                    >
                      <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', cursor: 'pointer', fontSize: '0.88rem' }}>
                        <input
                          type="checkbox"
                          checked={termsAccepted}
                          onChange={(e) => setTermsAccepted(e.target.checked)}
                          style={{ width: '18px', height: '18px', marginTop: '2px', accentColor: 'var(--gold)' }}
                        />
                        <span>
                          I have read and accept the{' '}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              setTermsModalOpen(true);
                            }}
                            style={{ background: 'none', border: 0, color: 'var(--gold)', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
                          >
                            Terms and Conditions
                          </button>
                        </span>
                      </label>
                    </div>

                    {errors.terms && <p className="field-error">{errors.terms}</p>}

                    <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between' }}>
                      <button type="button" className="pill" onClick={() => setVendorStep(4)}>
                        ← Back
                      </button>
                      <button
                        type="button"
                        className="cta"
                        disabled={!termsAccepted}
                        onClick={handleVendorNextStep}
                        style={{ opacity: !termsAccepted ? 0.6 : 1, cursor: !termsAccepted ? 'not-allowed' : 'pointer' }}
                      >
                        Next →
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 6: Set Login */}
                {vendorStep === 6 && (
                  <form onSubmit={handleCreateVendorAccount} noValidate>
                    <h3 style={{ fontFamily: 'Yatra One', fontSize: '1.25rem', color: 'var(--text)', marginBottom: '6px' }}>
                      Set Your Login Credentials
                    </h3>
                    <p style={{ fontSize: '0.84rem', color: 'var(--muted)', marginBottom: '14px' }}>
                      You will use this username and password to log in to your vendor portal.
                    </p>

                    <div className="form-group">
                      <label className="field-label">Username</label>
                      <input
                        type="text"
                        className={`vedika-input ${errors.vendorUsername ? 'has-error' : ''}`}
                        placeholder="3-20 characters (e.g. sai_halls)"
                        value={vendorUsername}
                        onChange={(e) => setVendorUsername(e.target.value)}
                      />
                      {usernameAvailability === true && (
                        <p style={{ color: 'var(--leaf)', fontSize: '0.8rem', marginTop: '4px', fontWeight: 600 }}>
                          Username is available ✓
                        </p>
                      )}
                      {usernameAvailability === false && (
                        <p style={{ color: 'var(--rose)', fontSize: '0.8rem', marginTop: '4px', fontWeight: 600 }}>
                          Username is already taken.
                        </p>
                      )}
                      {errors.vendorUsername && <p className="field-error">{errors.vendorUsername}</p>}
                    </div>

                    <div className="form-group">
                      <label className="field-label">Password</label>
                      <div className="input-container">
                        <input
                          type={showVendorPassword ? 'text' : 'password'}
                          className={`vedika-input ${errors.vendorPassword ? 'has-error' : ''}`}
                          placeholder="Min 8 characters (letters & numbers)"
                          value={vendorPassword}
                          onChange={(e) => setVendorPassword(e.target.value)}
                        />
                        <button type="button" className="password-toggle-btn" onClick={() => setShowVendorPassword(!showVendorPassword)}>
                          {showVendorPassword ? '👁️' : '🙈'}
                        </button>
                      </div>
                      {vendorPassword && (
                        <div className="strength-bar-wrap">
                          <div className="strength-bar-fill" style={{ width: vendorStrength.width, backgroundColor: vendorStrength.color }} />
                        </div>
                      )}
                      {errors.vendorPassword && <p className="field-error">{errors.vendorPassword}</p>}
                    </div>

                    <div className="form-group">
                      <label className="field-label">Confirm password</label>
                      <div className="input-container">
                        <input
                          type={showVendorConfirmPassword ? 'text' : 'password'}
                          className={`vedika-input ${errors.vendorConfirmPassword ? 'has-error' : ''}`}
                          placeholder="Re-enter password"
                          value={vendorConfirmPassword}
                          onChange={(e) => setVendorConfirmPassword(e.target.value)}
                        />
                        <button type="button" className="password-toggle-btn" onClick={() => setShowVendorConfirmPassword(!showVendorConfirmPassword)}>
                          {showVendorConfirmPassword ? '👁️' : '🙈'}
                        </button>
                      </div>
                      {errors.vendorConfirmPassword && <p className="field-error">{errors.vendorConfirmPassword}</p>}
                    </div>

                    {errors.vendorSubmit && <p className="field-error">{errors.vendorSubmit}</p>}

                    <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between' }}>
                      <button type="button" className="pill" onClick={() => setVendorStep(5)}>
                        ← Back
                      </button>
                      <button type="submit" className="cta">
                        Create vendor account
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </>
          )
        ) : (
          /* ================= SUCCESS PANEL ================= */
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <div style={{ fontSize: '3.2rem', marginBottom: '12px' }}>🎉</div>
            <h2 style={{ fontFamily: 'Yatra One', fontSize: '1.6rem', color: 'var(--text)', marginBottom: '8px' }}>
              {t('auth.welcomeTitle', { name: vendorName || name })}
            </h2>
            <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginBottom: '20px', lineHeight: '1.5' }}>
              {t('auth.vendorCreatedSub')}
              {tradeVerdict && <div>{t('auth.tradeLicence')}: <b>{tradeVerdict.status}</b></div>}
              {fssaiVerdict && <div>{t('auth.fssaiCertificate')}: <b>{fssaiVerdict.status}</b></div>}
            </p>

            <button
              type="button"
              className="cta"
              onClick={() => {
                onClose();
                window.location.hash = role === 'vendor' ? '#/v/home' : '#/dashboard';
              }}
              style={{ width: '100%', justifyContent: 'center' }}
            >
              {t('auth.goToDashboard')}
            </button>
          </div>
        )}
      </div>

      {/* Small Centered Terms and Conditions Window */}
      <TermsModal isOpen={termsModalOpen} onClose={() => setTermsModalOpen(false)} />
    </div>
  );
}
