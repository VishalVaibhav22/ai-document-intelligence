import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Button from '../components/common/Button';
import ErrorBanner from '../components/common/ErrorBanner';

const inputClasses =
  'w-full h-10 px-3 bg-surface border border-border rounded text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary';

function Register() {
  const [form, setForm] = useState({ organizationName: '', name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  function updateField(field) {
    return (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await register(form);
      navigate('/documents');
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded bg-primary flex items-center justify-center mb-6">
            <FileText size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-semibold text-ink mb-2">Create your workspace</h1>
          <p className="text-sm text-ink-light">Set up your organization's document intelligence.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="organizationName" className="block text-sm font-medium text-ink mb-1.5">
              Organization name
            </label>
            <input
              id="organizationName"
              required
              value={form.organizationName}
              onChange={updateField('organizationName')}
              placeholder="Enter your organization name"
              className={inputClasses}
            />
          </div>
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-ink mb-1.5">
              Your name
            </label>
            <input
              id="name"
              required
              value={form.name}
              onChange={updateField('name')}
              placeholder="Enter your name"
              className={inputClasses}
            />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-ink mb-1.5">
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              value={form.email}
              onChange={updateField('email')}
              placeholder="Enter your email"
              className={inputClasses}
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-ink mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={updateField('password')}
              placeholder="Enter your password"
              className={inputClasses}
            />
          </div>

          {error && <ErrorBanner message={error} />}

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? 'Creating account...' : 'Create account'}
          </Button>
        </form>

        <p className="mt-8 text-center text-sm text-ink-light">
          Already have an account?{' '}
          <Link to="/login" className="text-primary font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
