import React, { useEffect } from 'react';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { UserProvider, useUser } from './src/context/UserContext';
import AppNavigator from './src/navigation/AppNavigator';

// Inner component that loads profile once user is authenticated
const AppInner = () => {
  const { user } = useAuth();
  const { loadProfile } = useUser();

  useEffect(() => {
    if (user?.uid) {
      loadProfile(user.uid);
    }
  }, [user?.uid]);

  return <AppNavigator />;
};

export default function App() {
  return (
    <AuthProvider>
      <UserProvider>
        <AppInner />
      </UserProvider>
    </AuthProvider>
  );
}
