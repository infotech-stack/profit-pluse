'use client';

import { FcGoogle } from 'react-icons/fc';
import { FaGithub } from 'react-icons/fa';
import { Button } from '../ui/button';

interface SocialAuthProps {
  onGoogleLogin: () => void;
  onGithubLogin: () => void;
  loading: boolean;
  activeProvider: 'google' | 'github' | null;
  isPurchaseReferral?: boolean;
}

export function SocialAuth({ 
  onGoogleLogin, 
  onGithubLogin, 
  loading = false, 
  activeProvider 
}: SocialAuthProps) {
  return (
    <>
    
      <div className="flex gap-3">
        <Button
          variant="secondary"
          onClick={onGoogleLogin}
          loading={loading && activeProvider === 'google'}
          disabled={loading}
          className="flex-1" // Make buttons take equal space
        >
          <div className="flex items-center justify-center gap-2">
            <FcGoogle className="text-lg" />
            <span className="hidden sm:inline">Google</span>
          </div>
        </Button>
        
        <Button
          variant="secondary"
          onClick={onGithubLogin}
          loading={loading && activeProvider === 'github'}
          disabled={loading}
          className="flex-1" // Make buttons take equal space
        >
          <div className="flex items-center justify-center gap-2">
            <FaGithub className="text-lg" />
            <span className="hidden sm:inline">GitHub</span>
          </div>
        </Button>
      </div>
      
      <Divider />
    </>
  );
}

function Divider() {
  return (
    <div className="flex items-center my-4">
      <div className="flex-1 border-t border-slate-300"></div>
      <span className="px-4 text-slate-500 text-sm font-medium">OR</span>
      <div className="flex-1 border-t border-slate-300"></div>
    </div>
  );
}