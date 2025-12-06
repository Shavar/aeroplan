// --- Icon Components (using inline SVG for simplicity) ---
export const PlaneIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4.5 21 3c-1.5-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 5.2 5.2c.4.4 1 .5 1.3.3l.5-.3c.4-.3.6-.7.5-1.2z" />
  </svg>
);

export const EditIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

export const TrashIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3 6h18" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

export const PlusIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </svg>
);

export const XIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

export const AlertTriangleIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-6 w-6 text-red-600"
  >
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

export const InfoIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="16" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12.01" y2="8" />
  </svg>
);

export const GoogleIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M17.64 9.20455C17.64 8.56818 17.58 7.95 17.475 7.36364H9V10.8409H13.8409C13.6364 12.0455 13.0091 13.05 11.9727 13.7273V15.8182H14.7C16.4864 14.1364 17.64 11.8864 17.64 9.20455Z"
      fill="#4285F4"
    />
    <path
      d="M9 18C11.4318 18 13.4727 17.1818 14.7 15.8182L11.9727 13.7273C11.1545 14.2818 10.1636 14.6364 9 14.6364C6.9 14.6364 5.11364 13.2273 4.4 11.3636H1.52727V13.4545C2.78182 16.0909 5.64545 18 9 18Z"
      fill="#34A853"
    />
    <path
      d="M4.4 11.3636C4.18182 10.7273 4.06364 10.0455 4.06364 9.34091C4.06364 8.63636 4.18182 7.95455 4.4 7.31818V5.22727H1.52727C0.536364 7.14545 0 9.77273 0 12.5C0 15.2273 0.536364 17.8545 1.52727 19.7727L4.4 17.6818C4.18182 17.0455 4.06364 16.3636 4.06364 15.6591C4.06364 14.9545 4.18182 14.2727 4.4 13.6364V11.3636Z"
      fill="#FBBC05"
    />
    <path
      d="M9 3.36364C10.2545 3.36364 11.3364 3.81818 12.2182 4.65909L14.7545 2.12273C13.4727 0.868182 11.4318 0 9 0C5.64545 0 2.78182 1.90909 1.52727 4.54545L4.4 6.63636C5.11364 4.77273 6.9 3.36364 9 3.36364Z"
      fill="#EA4335"
    />
  </svg>
);

export const AppleIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M14.605 11.16C14.66 10.01 15.12 8.95 15.86 8.2C15.13 7.42 14.07 7.03 12.9 7.06C11.74 7.03 10.63 7.5 9.92 8.28C9.22 9.04 8.79 10.14 8.84 11.28C8.86 12.45 9.36 13.56 10.1 14.28C10.82 14.98 11.83 15.34 12.99 15.3C13.09 15.3 13.19 15.3 13.29 15.29C14.39 15.21 15.3 14.69 15.88 13.82C15.22 13.39 14.7 12.72 14.605 11.16V11.16ZM12.3 5.48C12.98 4.7 13.43 3.63 13.28 2.5C12.11 2.59 10.99 3.19 10.3 4.02C9.62 4.79 9.1 5.86 9.28 6.96C10.45 6.9 11.57 6.3 12.3 5.48Z"
      fill="currentColor"
    />
  </svg>
);
