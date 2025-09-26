import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

const ProfileRedirect = () => {
  const { user, profile } = useAuth();

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (!profile?.username) {
    return <Navigate to="/" replace />;
  }

  return <Navigate to={`/profile/${profile.username}`} replace />;
};

export default ProfileRedirect;