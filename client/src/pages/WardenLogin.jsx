
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  KeyRound,
  ArrowLeft,
  Eye,
  EyeOff
} from 'lucide-react';

// Change this import if your Supabase client has a different path.


export default function WardenLogin() {
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);


const handleLogin = async (e) => {
  e.preventDefault();
  setError('');

  if (!username.trim() || !password) {
    setError('Please enter both username and password.');
    return;
  }

  try {
    setLoading(true);

    const response = await fetch(
      'http://localhost:5000/api/warden/login',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: username.trim(),
          password
        })
      }
    );

    const result = await response.json();

    console.log('Warden API response:', result);

    if (!response.ok || !result.success) {
      setError(result.message || 'Invalid username or password.');
      return;
    }

    sessionStorage.setItem(
      'warden',
      JSON.stringify(result.warden)
    );

    navigate('/warden/dashboard', { replace: true });

  } catch (err) {
    console.error('Warden login error:', err);
    setError('Cannot connect to server. Please check whether server is running.');
  } finally {
    setLoading(false);
  }
};


  return (
    <div style={styles.page}>
      <div style={styles.card}>

        <KeyRound size={40} color="white" />

        <h1 style={styles.heading}>Warden Login</h1>

        <p style={styles.subtitle}>
          Welcome to the Warden Portal
        </p>

        <form onSubmit={handleLogin} style={styles.form}>

          <input
            type="text"
            placeholder="Enter Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={styles.input}
            autoComplete="username"
          />

          <div style={styles.passwordBox}>

            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.passwordInput}
              autoComplete="current-password"
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={styles.eyeButton}
              aria-label={
                showPassword ? 'Hide password' : 'Show password'
              }
            >
              {showPassword
                ? <EyeOff size={19} />
                : <Eye size={19} />
              }
            </button>

          </div>

          {error && (
            <p style={styles.error}>{error}</p>
          )}

          <button
            type="submit"
            style={{
              ...styles.loginButton,
              opacity: loading ? 0.7 : 1,
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>

        </form>

        <Link to="/" style={styles.backLink}>
          <ArrowLeft size={16} />
          Back to Home
        </Link>

      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    background: '#101827',
    color: 'white',
    padding: '20px',
  },

  card: {
    width: '100%',
    maxWidth: '420px',
    padding: '35px',
    borderRadius: '18px',
    background: '#1e293b',
    textAlign: 'center',
    boxSizing: 'border-box',
  },

  heading: {
    fontSize: '30px',
    margin: '12px 0 4px',
  },

  subtitle: {
    color: '#d1d5db',
    marginBottom: '25px',
  },

  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },

  input: {
    width: '100%',
    padding: '14px',
    borderRadius: '9px',
    border: '1px solid #475569',
    background: '#0f172a',
    color: 'white',
    fontSize: '15px',
    boxSizing: 'border-box',
  },

  passwordBox: {
    display: 'flex',
    alignItems: 'center',
    background: '#0f172a',
    border: '1px solid #475569',
    borderRadius: '9px',
  },

  passwordInput: {
    flex: 1,
    minWidth: 0,
    padding: '14px',
    border: 'none',
    outline: 'none',
    background: 'transparent',
    color: 'white',
    fontSize: '15px',
  },

  eyeButton: {
    border: 'none',
    background: 'transparent',
    color: '#cbd5e1',
    cursor: 'pointer',
    padding: '10px',
  },

  loginButton: {
    padding: '14px',
    border: 'none',
    borderRadius: '9px',
    background: '#3b82f6',
    color: 'white',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },

  error: {
    color: '#fca5a5',
    margin: 0,
    fontSize: '14px',
  },

  backLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    marginTop: '24px',
    color: '#93c5fd',
  },
};
