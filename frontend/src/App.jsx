import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  Clock,
  HeartPulse,
  HelpCircle,
  Hospital,
  Languages,
  MapPin,
  MessageSquare,
  Phone,
  PhoneCall,
  ShieldAlert,
  Smartphone,
  Stethoscope,
  UserCheck,
  X,
} from 'lucide-react';
import Header from './components/Header';
import ChatAssistant from './components/ChatAssistant';
import AppointmentForm from './components/AppointmentForm';
import AdminDashboard from './components/AdminDashboard';
import { SUPPORTED_LANGUAGES, getLanguageByCode } from './data/languages';
import { getTranslations } from './data/translations';
import { api } from './services/api';

const HOSPITAL_SERVICES = [
  {
    title: '24/7 Emergency & Trauma',
    desc: 'Round-the-clock triage, ambulance coordination, and acute stabilization in our Ground Floor Red Zone (Demo).',
    icon: ShieldAlert,
  },
  {
    title: 'Outpatient (OPD) Clinics',
    desc: 'Scheduled specialist consultations across 8 core departments with clear floor navigation.',
    icon: Stethoscope,
  },
  {
    title: 'Diagnostic Laboratory',
    desc: 'Blood tests, routine pathology, and preventive screening panels in Block A, Ground Floor (Demo).',
    icon: HeartPulse,
  },
  {
    title: 'Radiology & Imaging',
    desc: 'Digital X-Ray, Ultrasound, ECG, and 2D Echo services in Block B, Ground Floor (Demo).',
    icon: Building2,
  },
  {
    title: '24/7 In-House Pharmacy',
    desc: 'Essential medicines and prescription dispensing located near the Main Lobby (Demo).',
    icon: Hospital,
  },
  {
    title: 'Multilingual Patient Helpdesk',
    desc: 'AI-assisted and human staff guidance supporting 22 Indian Eighth Schedule languages + English.',
    icon: Languages,
  },
];

export default function App() {
  const [langCode, setLangCode] = useState('en');
  const [activeView, setActiveView] = useState('public'); // 'public' | 'admin'
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [preselectedDept, setPreselectedDept] = useState('');
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPwaModal, setShowPwaModal] = useState(false);

  const selectedLang = getLanguageByCode(langCode);
  const t = getTranslations(langCode);

  useEffect(() => {
    document.documentElement.dir = selectedLang.dir;
    document.documentElement.lang = selectedLang.code;
  }, [selectedLang]);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    let mounted = true;
    async function loadDirectory() {
      setLoadingData(true);
      setLoadError('');
      try {
        const [deptRes, docRes, faqRes] = await Promise.all([
          api.getDepartments(),
          api.getDoctors(),
          api.getFaqs(),
        ]);
        if (!mounted) return;
        setDepartments(deptRes);
        setDoctors(docRes);
        setFaqs(faqRes);
      } catch (err) {
        if (!mounted) return;
        setLoadError(err.message || 'Unable to connect to SmartCare backend API.');
      } finally {
        if (mounted) setLoadingData(false);
      }
    }
    loadDirectory();
    return () => {
      mounted = false;
    };
  }, []);

  const handleNavigate = (target) => {
    if (target === 'admin') {
      setActiveView('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setActiveView('public');
    setTimeout(() => {
      const el = document.getElementById(target);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 40);
  };

  const handleInstallPwa = async () => {
    if (!deferredPrompt) {
      setShowPwaModal(true);
      return;
    }
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const visibleDoctors = deptFilter
    ? doctors.filter((doc) => doc.department_name === deptFilter)
    : doctors;

  return (
    <div className="app-root" dir={selectedLang.dir}>
      <Header
        t={t}
        selectedLang={selectedLang}
        onLanguageChange={setLangCode}
        activeView={activeView}
        onNavigate={handleNavigate}
        canInstallPwa={Boolean(deferredPrompt)}
        onInstallPwa={handleInstallPwa}
        onShowInstallGuide={() => setShowPwaModal(true)}
      />

      {activeView === 'admin' ? (
        <main>
          <AdminDashboard
            departments={departments}
            onBackToPublic={() => handleNavigate('home')}
          />
        </main>
      ) : (
        <main>
          {/* 1. HOME / HERO */}
          <section id="home" className="hero-section">
            <div className="container hero-grid">
              <div className="hero-content">
                <span className="pill-badge">SmartCare Pilot • 23 Languages • Voice Enabled</span>
                <h1>{t.heroTitle}</h1>
                <p className="hero-subtitle">{t.heroSubtitle}</p>

                <div className="hero-actions">
                  <button
                    type="button"
                    className="btn-primary btn-lg"
                    onClick={() => handleNavigate('chat')}
                  >
                    <MessageSquare size={18} />
                    <span>{t.ctaChat}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-lg"
                    onClick={() => handleNavigate('appointment')}
                  >
                    <Calendar size={18} />
                    <span>{t.ctaAppointment}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-danger btn-lg"
                    onClick={() => handleNavigate('emergency')}
                  >
                    <PhoneCall size={18} />
                    <span>{t.ctaEmergency}</span>
                  </button>
                </div>

                <div className="hero-stats">
                  <div className="stat-item">
                    <strong>8</strong>
                    <span>Core Departments (Demo)</span>
                  </div>
                  <div className="stat-item">
                    <strong>23</strong>
                    <span>Indian Languages + English</span>
                  </div>
                  <div className="stat-item">
                    <strong>24/7</strong>
                    <span>Emergency Guidance</span>
                  </div>
                </div>
              </div>

              <div className="hero-panel">
                <div className="hero-card">
                  <h3>Quick Patient Guide (Demo)</h3>
                  <ul className="checklist">
                    <li>
                      <MapPin size={18} />
                      <span>Main Lobby & 24/7 Pharmacy: Ground Floor</span>
                    </li>
                    <li>
                      <ShieldAlert size={18} />
                      <span>Emergency Red Zone: Main Entrance, Ground Floor</span>
                    </li>
                    <li>
                      <Clock size={18} />
                      <span>General OPD: Mon - Sat, 8:00 AM - 8:00 PM</span>
                    </li>
                    <li>
                      <UserCheck size={18} />
                      <span>Online Appointments: Staff-Confirmed Requests</span>
                    </li>
                  </ul>
                  <div className="hero-card-disclaimer">
                    <AlertCircle size={16} />
                    <span>{t.medicalDisclaimer}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {loadError && (
            <div className="container">
              <div className="inline-alert error">
                Backend connection notice: {loadError}. Make sure the FastAPI server is running on port 8000.
              </div>
            </div>
          )}

          {/* 2. ABOUT SMARTCARE */}
          <section id="about" className="section container">
            <div className="section-head">
              <h2>About SmartCare</h2>
              <p>
                Built as an affordable, scalable digital front-desk pilot for hospitals without legacy
                hospital management software.
              </p>
            </div>
            <div className="grid-3">
              <div className="info-card">
                <h3>Patient-First Access</h3>
                <p>
                  Helps patients and visitors quickly locate departments, understand OPD hours, and
                  submit appointment requests without long reception queues.
                </p>
              </div>
              <div className="info-card">
                <h3>Strict Clinical Safety</h3>
                <p>
                  SmartCare AI never diagnoses illnesses or prescribes medicines. Urgent symptoms are
                  immediately directed to emergency services and human staff.
                </p>
              </div>
              <div className="info-card">
                <h3>Pilot Demo Transparency</h3>
                <p>
                  All departments, doctors, extensions, and schedules shown in this pilot are
                  fictional sample data ready to be replaced with hospital-approved records.
                </p>
              </div>
            </div>
          </section>

          {/* 3. HOSPITAL SERVICES */}
          <section id="services" className="section section-tinted">
            <div className="container">
              <div className="section-head">
                <h2>Hospital Services (Demo)</h2>
                <p>Essential outpatient, diagnostic, emergency, and digital support services.</p>
              </div>
              <div className="grid-3">
                {HOSPITAL_SERVICES.map((srv) => {
                  const Icon = srv.icon;
                  return (
                    <div key={srv.title} className="service-card">
                      <div className="service-icon">
                        <Icon size={22} />
                      </div>
                      <h3>{srv.title}</h3>
                      <p>{srv.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 4. DEPARTMENTS */}
          <section id="departments" className="section container">
            <div className="section-head">
              <h2>Hospital Departments (Sample Data)</h2>
              <p>Explore our 8 sample departments, floor locations, and OPD timings.</p>
            </div>
            {loadingData ? (
              <p className="muted-text">Loading departments...</p>
            ) : (
              <div className="grid-4">
                {departments.map((dept) => (
                  <article
                    key={dept.id}
                    className={`dept-card ${dept.is_emergency ? 'dept-emergency' : ''}`}
                  >
                    <div className="dept-card-top">
                      <h3>{dept.name}</h3>
                      {dept.is_demo && <span className="demo-tag">Demo</span>}
                    </div>
                    <p className="dept-desc">{dept.description}</p>
                    <div className="dept-meta">
                      <div>
                        <MapPin size={14} /> <span>{dept.floor_location}</span>
                      </div>
                      <div>
                        <Clock size={14} /> <span>{dept.opd_hours}</span>
                      </div>
                      <div>
                        <Phone size={14} /> <span>{dept.phone_extension}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-outline btn-sm full-width"
                      onClick={() => {
                        setPreselectedDept(dept.name);
                        handleNavigate('appointment');
                      }}
                    >
                      Request Appointment
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* 5. DOCTORS */}
          <section id="doctors" className="section section-tinted">
            <div className="container">
              <div className="section-head row-between">
                <div>
                  <h2>Sample Doctors Directory (Demo)</h2>
                  <p>Fictional sample doctors for pilot demonstration. Schedules are subject to staff confirmation.</p>
                </div>
                <select
                  aria-label="Filter doctors by department"
                  className="filter-select"
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                >
                  <option value="">All Departments</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid-3">
                {visibleDoctors.map((doc) => (
                  <article key={doc.id} className="doctor-card">
                    <div className="doctor-head">
                      <div>
                        <h3>{doc.name}</h3>
                        <span className="doctor-qual">{doc.qualification}</span>
                      </div>
                      <span className="dept-pill">{doc.department_name}</span>
                    </div>
                    <p className="doctor-spec">{doc.specialty}</p>
                    <div className="doctor-meta">
                      <div>Experience: {doc.experience_years} yrs (Demo)</div>
                      <div>Languages: {doc.languages_spoken}</div>
                      <div>
                        OPD: {doc.consultation_days} • {doc.consultation_hours}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-primary btn-sm full-width"
                      onClick={() => {
                        setPreselectedDept(doc.department_name);
                        handleNavigate('appointment');
                      }}
                    >
                      Request Slot
                    </button>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* 6. AI CHAT ASSISTANT */}
          <section id="chat" className="section container">
            <div className="section-head">
              <h2>SmartCare AI & Voice Assistant</h2>
              <p>
                Ask questions by text or voice in your preferred language. Uses hospital-approved
                information only.
              </p>
            </div>
            <ChatAssistant t={t} selectedLang={selectedLang} onNavigate={handleNavigate} />
          </section>

          {/* 7. APPOINTMENT REQUEST */}
          <section id="appointment" className="section section-tinted">
            <div className="container">
              <div className="section-head">
                <h2>{t.apptTitle}</h2>
                <p>
                  Submit your preferred department and time window. Authorised hospital staff will
                  review and confirm your final appointment.
                </p>
              </div>
              <AppointmentForm
                t={t}
                departments={departments}
                doctors={doctors}
                preselectedDepartment={preselectedDept}
              />
            </div>
          </section>

          {/* 8. EMERGENCY INFORMATION */}
          <section id="emergency" className="section container">
            <div className="emergency-panel">
              <div className="emergency-icon">
                <ShieldAlert size={36} />
              </div>
              <div className="emergency-body">
                <h2>{t.emergencyTitle}</h2>
                <p>{t.emergencyText}</p>
                <div className="emergency-numbers">
                  <div className="emerg-box">
                    <strong>National Emergency</strong>
                    <span>112</span>
                  </div>
                  <div className="emerg-box">
                    <strong>Ambulance Helpline</strong>
                    <span>108</span>
                  </div>
                  <div className="emerg-box">
                    <strong>Hospital Emergency Desk (Demo)</strong>
                    <span>Ext. 108 (24/7)</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 10. LANGUAGE SELECTION OVERVIEW */}
          <section id="languages" className="section section-tinted">
            <div className="container">
              <div className="section-head">
                <h2>23-Language Support (8th Schedule + English)</h2>
                <p>
                  Select any language below to update the interface and SmartCare AI responses. Urdu,
                  Kashmiri, and Sindhi automatically enable Right-to-Left (RTL) layout. Voice input/output
                  availability depends on your browser and device voices.
                </p>
              </div>
              <div className="lang-grid">
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    className={`lang-pill ${lang.code === selectedLang.code ? 'active' : ''}`}
                    onClick={() => setLangCode(lang.code)}
                  >
                    <strong>{lang.nativeName}</strong>
                    <span>{lang.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 11. PATIENT HELP & FAQS */}
          <section id="faqs" className="section container">
            <div className="section-head">
              <h2>Patient Help & Frequently Asked Questions</h2>
              <p>Quick answers on visiting hours, appointment requests, navigation, and privacy.</p>
            </div>
            <div className="faq-grid">
              {faqs.map((faq) => (
                <details key={faq.id} className="faq-item">
                  <summary>
                    <HelpCircle size={18} />
                    <span>{faq.question}</span>
                  </summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>

          {/* 9. CONTACT INFORMATION */}
          <section id="contact" className="section section-tinted">
            <div className="container">
              <div className="section-head">
                <h2>Contact & Hospital Location (Demo)</h2>
                <p>Reach our human front-desk team for assistance, billing tariffs, or staff escalation.</p>
              </div>
              <div className="grid-3">
                <div className="info-card">
                  <h3>Address (Demo)</h3>
                  <p>SmartCare Multispecialty Hospital, Health City Campus, Main Road (Pilot Demo Location)</p>
                </div>
                <div className="info-card">
                  <h3>Helpdesk & Reception (Demo)</h3>
                  <p>Phone: +91-800-000-0100 (Demo)</p>
                  <p>Email: helpdesk@smartcare-demo.example</p>
                </div>
                <div className="info-card">
                  <h3>OPD & Visiting Hours (Demo)</h3>
                  <p>OPD: Mon - Sat, 8:00 AM - 8:00 PM</p>
                  <p>Ward Visiting: Daily, 4:00 PM - 7:00 PM</p>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <strong>SmartCare Hospital Assistant (Pilot Demo)</strong>
            <p>{t.medicalDisclaimer}</p>
            <small>
              Before real hospital deployment, clinical approval, security testing, privacy review,
              and hospital management sign-off are required.
            </small>
          </div>
          <button
            type="button"
            className="btn-outline btn-sm"
            onClick={() => setShowPwaModal(true)}
          >
            <Smartphone size={15} />
            <span>Install Mobile App (PWA)</span>
          </button>
        </div>
      </footer>

      {showPwaModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Install SmartCare App">
          <div className="modal-card">
            <div className="modal-head">
              <h3>Install SmartCare on Your Device</h3>
              <button type="button" className="btn-icon" onClick={() => setShowPwaModal(false)}>
                <X size={18} />
              </button>
            </div>
            <p>SmartCare is a Progressive Web App (PWA) that can be installed on mobile or desktop:</p>
            <ul>
              <li>
                <strong>Android (Chrome / Edge):</strong> Tap the browser menu (⋮) and choose{' '}
                <em>Install app</em> or <em>Add to Home screen</em>.
              </li>
              <li>
                <strong>iPhone / iPad (Safari):</strong> Tap the Share button and choose{' '}
                <em>Add to Home Screen</em>.
              </li>
              <li>
                <strong>Desktop (Chrome / Edge):</strong> Click the install icon in the address bar.
              </li>
            </ul>
            <p className="muted-text">
              Note: Patient and appointment data are never cached offline for privacy and security.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
