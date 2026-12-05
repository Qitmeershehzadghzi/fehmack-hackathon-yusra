import { useState } from 'react';
import { Save, KeyRound, ShieldCheck } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { Input, Textarea } from '../components/ui/Field';
import { formatDate, initials } from '../lib/format';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    bio: user?.bio || '',
    avatar: user?.avatar || '',
  });
  const [profileError, setProfileError] = useState('');
  const [saving, setSaving] = useState(false);

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [passwordError, setPasswordError] = useState('');
  const [changing, setChanging] = useState(false);

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileError('');

    if (profile.name.trim().length < 2) {
      setProfileError('Name must be at least 2 characters');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        name: profile.name.trim(),
        email: profile.email.trim(),
        bio: profile.bio.trim(),
        avatar: profile.avatar.trim(),
      });
      toast.success('Profile updated');
    } catch (err) {
      setProfileError(err.details?.[0]?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');

    if (passwords.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters');
      return;
    }
    if (passwords.newPassword !== passwords.confirm) {
      setPasswordError('Passwords do not match');
      return;
    }

    setChanging(true);
    try {
      await api.patch('/auth/password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success('Password updated');
      setPasswords({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setPasswordError(err.message);
    } finally {
      setChanging(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">Profile</h2>
        <p className="text-sm text-slate-500">Manage your account details and password.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Identity card */}
        <div className="card-base h-fit p-6">
          <div className="flex flex-col items-center text-center">
            {profile.avatar ? (
              <img
                src={profile.avatar}
                alt={user?.name}
                className="h-20 w-20 rounded-full object-cover ring-4 ring-slate-100"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-violet-600 text-2xl font-bold text-white">
                {initials(user?.name)}
              </div>
            )}
            <h3 className="mt-4 text-base font-bold text-slate-900">{user?.name}</h3>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <div className="mt-3 flex items-center gap-2">
              <Badge tone={user?.role}>{user?.role}</Badge>
              <Badge tone={user?.isActive ? 'active' : 'archived'}>
                {user?.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <p className="mt-4 text-xs text-slate-400">
              Member since {formatDate(user?.createdAt)}
            </p>
          </div>
        </div>

        {/* Forms */}
        <div className="space-y-6 lg:col-span-2">
          <form onSubmit={saveProfile} className="card-base space-y-4 p-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Account details</h3>
              <p className="text-xs text-slate-500">Your name and email are used across the app.</p>
            </div>

            {profileError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
                {profileError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="name"
                label="Full name"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              />
              <Input
                id="email"
                label="Email address"
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              />
            </div>

            <Input
              id="avatar"
              label="Avatar URL"
              placeholder="https://..."
              value={profile.avatar}
              onChange={(e) => setProfile({ ...profile, avatar: e.target.value })}
              hint="Paste a direct image link"
            />

            <Textarea
              id="bio"
              label="Bio"
              rows={3}
              maxLength={300}
              placeholder="A short introduction..."
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            />

            <div className="flex justify-end border-t border-slate-200 pt-4">
              <Button type="submit" loading={saving}>
                {!saving && <Save className="h-4 w-4" />} Save changes
              </Button>
            </div>
          </form>

          <form onSubmit={changePassword} className="card-base space-y-4 p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Change password</h3>
                <p className="text-xs text-slate-500">Use at least 6 characters.</p>
              </div>
            </div>

            {passwordError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
                {passwordError}
              </div>
            )}

            <Input
              id="currentPassword"
              label="Current password"
              type="password"
              autoComplete="current-password"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="newPassword"
                label="New password"
                type="password"
                autoComplete="new-password"
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              />
              <Input
                id="confirmPassword"
                label="Confirm new password"
                type="password"
                autoComplete="new-password"
                value={passwords.confirm}
                onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
              <p className="flex items-center gap-1.5 text-xs text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5" /> Passwords are hashed with bcrypt.
              </p>
              <Button type="submit" variant="secondary" loading={changing}>
                Update password
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
