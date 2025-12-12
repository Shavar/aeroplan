import React, { useEffect, useRef, useCallback } from "react";

interface GoogleSignInButtonProps {
  onSignIn: (credential: string) => void;
  size?: "small" | "medium" | "large";
  text?: "signin_with" | "signup_with" | "continue_with" | "signin";
}

interface GoogleSignInConfig {
  client_id: string;
  callback: (response: { credential: string }) => void;
}

interface GoogleButtonConfig {
  theme?: string;
  size?: string;
  text?: string;
  width?: number;
}

declare global {
  interface Window {
    google: {
      accounts: {
        id: {
          initialize: (config: GoogleSignInConfig) => void;
          renderButton: (element: HTMLElement, config: GoogleButtonConfig) => void;
        };
      };
    };
  }
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onSignIn,
  size = "small",
  text = "signin_with",
}) => {
  const buttonRef = useRef<HTMLDivElement>(null);

  const initializeGoogleSignIn = useCallback(() => {
    if (window.google && buttonRef.current) {
      window.google.accounts.id.initialize({
        client_id:
          import.meta.env.VITE_GOOGLE_CLIENT_ID ||
          `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.apps.googleusercontent.com`,
        callback: (response: { credential: string }) => {
          onSignIn(response.credential);
        },
      });

      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: "outline",
        size: size,
        text: text,
        width: size === "small" ? 200 : 250,
      });
    }
  }, [onSignIn, size, text]);

  useEffect(() => {
    if (window.google) {
      initializeGoogleSignIn();
    } else {
      const checkGoogle = setInterval(() => {
        if (window.google) {
          clearInterval(checkGoogle);
          initializeGoogleSignIn();
        }
      }, 100);

      return () => clearInterval(checkGoogle);
    }
  }, [initializeGoogleSignIn]);

  return <div ref={buttonRef}></div>;
};
