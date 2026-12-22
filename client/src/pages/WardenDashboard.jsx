
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Settings,
  Monitor,
  Building2,
  UserRound,
  ShieldCheck,
  ArrowRight,
  Users,
  Clock,
  Zap,
  MessageCircle
} from 'lucide-react';

import './WardenDashboard.css';

const departments = [
  {
    name: 'SR_KULKARNI',
    department: 'MECH & INSTU',
    description:
      'Manage student outpass applications, verify requests and monitor department movement.',
    color: 'orange',
    icon: Settings,
  },
  {
    name: 'SS_SUPENKAR',
    department: 'COMP & ENTC',
    description:
      'Review outpass applications, manage approvals and track student entry and exit.',
    color: 'blue',
    icon: Monitor,
  },
  {
    name: 'Shital_Bijwe',
    department: 'AUTO & CIVIL',
    description:
      'Manage department requests, check student details and monitor movement records.',
    color: 'green',
    icon: Building2,
  },
];

export default function WardenDashboard() {
  return (
    <div className="warden-portal">

      {/* Header */}
      <header className="portal-header">
        <div className="college-brand">
          <GraduationCap size={38} color="#F59E0B" />
          <div>
            <h3>
              GOVERNMENT COLLEGE OF ENGINEERING & RESEARCH, AVASARI
            </h3>
            <p>Affiliated to Savitribai Phule Pune University</p>
          </div>
        </div>

        <div className="admin-badge">
          <ShieldCheck size={18} />
          ADMIN PORTAL
        </div>
      </header>

      {/* Main Content */}
      <main className="portal-content">

        <div className="portal-heading">
          <div className="portal-tag">
            <ShieldCheck size={16} />
            CAMPUS GATE PASS CONTROL
            <span>• AI ASSISTED MOVEMENT</span>
          </div>

          <h1>
            Department <span>Administration Portal</span>
          </h1>

          <p>
            Choose your authorized department role to manage student
            movement authorizations, track approvals, and log real-time entries.
          </p>
        </div>

        {/* Department Cards */}
        <div className="department-grid">

          {departments.map((item, index) => {
            const Icon = item.icon;

            return (
              <div
                className={`department-card ${item.color}`}
                key={item.name}
              >
                <div className="department-icon">
                  <Icon size={34} />
                </div>

                <div className="department-content">

                  <span className="department-label">
                    {item.department}
                  </span>

                  <h2>{item.name}</h2>

                  <div className="department-admin">
                    <UserRound size={17} />
                    Department Administration
                  </div>

                  <div className="department-divider"></div>

                  <p>{item.description}</p>

                  <Link
                    to={`/warden/department/${index + 1}`}
                    className="department-button"
                  >
                    OPEN DASHBOARD
                    <ArrowRight size={19} />
                  </Link>

                </div>
              </div>
            );
          })}

        </div>

        {/* Statistics */}
        <div className="portal-stats">
          <div className="stat-item">
            <Users size={27} />
            <div>
              <h3>216+</h3>
              <p>Students Monitored</p>
            </div>
          </div>

          <div className="stat-item">
            <ShieldCheck size={27} />
            <div>
              <h3>98.4%</h3>
              <p>Security Success</p>
            </div>
          </div>

          <div className="stat-item">
            <Clock size={27} />
            <div>
              <h3>&lt; 15 sec</h3>
              <p>Response Time</p>
            </div>
          </div>

          <div className="stat-item">
            <MessageCircle size={27} />
            <div>
              <h3>24×7</h3>
              <p>Support Available</p>
            </div>
          </div>
        </div>

      </main>

      <footer className="portal-footer">
        © Government College of Engineering & Research, Avasari
      </footer>

    </div>
  );
}
