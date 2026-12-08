import React, { useState } from 'react';
import {
  Activity,
  Download,
  Globe,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../data/languages';

export default function Header({
  t,
  selectedLang,
  onLanguageChange,
  activeView,
  onNavigate,
  canInstallPwa,
  onInstallPwa,
  onShowInstallGuide,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { id: 'home', label: t.navHome },
    { id: 'about', label: t.navAbout },
    { id: 'services', label: t.navServices },
    { id: 'departments', label: t.navDepartments },
    { id: 'doctors', label: t.navDoctors },
    { id: 'chat', label: t.navChat },
    { id: 'appointment', label: t.navAppointment },
    { id: 'emergency', label: t.navEmergency },
    { id: 'faqs', label: t.navFaqs },
    { id: 'contact', label: t.navContact },
  ];

  const handleNavClick = (sectionId) => {
    setMenuOpen(false);
    onNavigate(sectionId);
  };

  return (
    <header className="site-header">
      <div className="demo-top-bar">
        <span>{t.demoBanner}</span>
      </div>

      <div className="header-inner container">
        <button
          type="button"
          className="brand-button"
          onClick={() => handleNavClick('home')}
        >
          <span className="brand-icon" aria-hidden="true">
            <Activity size={24} />
          </span>
          <span className="brand-text">
            <strong>SmartCare</strong>
            <small>{t.brandSubtitle}</small>
          </span>
        </button>

        <nav className="desktop-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${item.id === 'emergency' ? 'nav-emergency' : ''}`}
              onClick={() => handleNavClick(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="header-actions">
          <label className="lang-select-wrap" title="Select Language (23 Languages)">
            <Globe size={16} aria-hidden="true" />
            <select
              aria-label="Select language"
              value={selectedLang.code}
              onChange={(e) => onLanguageChange(e.target.value)}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ({lang.nativeName})
                </option>
              ))}
            </select>
          </label>

          {canInstallPwa ? (
            <button type="button" className="btn-outline btn-sm" onClick={onInstallPwa}>
              <Download size={15} />
              <span>Install App</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn-outline btn-sm"
              onClick={onShowInstallGuide}
              title="PWA Install Guide"
            >
              <Download size={15} />
              <span className="hide-sm">PWA</span>
            </button>
          )}

          <button
            type="button"
            className={`btn-admin btn-sm ${activeView === 'admin' ? 'active' : ''}`}
            onClick={() => handleNavClick('admin')}
          >
            <ShieldCheck size={15} />
            <span>{t.navAdmin}</span>
          </button>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-drawer">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-link ${item.id === 'emergency' ? 'nav-emergency' : ''}`}
              onClick={() => handleNavClick(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
