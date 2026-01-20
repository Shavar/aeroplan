import React from "react";
import { MODAL_OVERLAY_CLASS } from "@/constants";

interface PrivacyPolicyModalProps {
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({ onClose }) => {
  return (
    <div className={MODAL_OVERLAY_CLASS}>
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="p-6 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-2xl font-bold">Privacy Policy</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl font-bold" aria-label="Close">
            ×
          </button>
        </div>
        <div className="overflow-y-auto p-6">
          <p>
            <em>Last Updated: January 20, 2026</em>
          </p>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">1. Introduction</h3>
            <p>
              This Privacy Policy describes how your personal information is collected, used, and shared when you use
              this Aeroplan Elite Status Trip Planner (the "Application"). We are committed to protecting your privacy
              and ensuring you have a positive experience while using our Application.
            </p>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">2. No Affiliation</h3>
            <p>
              <strong>
                This Application is NOT affiliated with, endorsed by, or connected to Air Canada, Aeroplan, or any of
                their subsidiaries or affiliates.
              </strong>{" "}
              This is an independent, personal project created to assist with trip planning.
            </p>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">3. Information We Collect</h3>

            <h4 className="text-lg font-semibold mt-4 mb-2">3.1 Information You Provide</h4>
            <p>When you use the Application, we may collect:</p>
            <ul className="list-disc ml-6 mt-2">
              <li>Account information (name, email address) when you sign in with Google</li>
              <li>Trip details (destinations, dates, flight information)</li>
              <li>Status tracking data (milestones, progress, goals)</li>
              <li>Preferences and settings</li>
            </ul>

            <h4 className="text-lg font-semibold mt-4 mb-2">3.2 Automatically Collected Information</h4>
            <p>We may automatically collect:</p>
            <ul className="list-disc ml-6 mt-2">
              <li>Device information (browser type, operating system)</li>
              <li>Usage data (features accessed, time spent in the Application)</li>
              <li>Authentication tokens from Google Sign-In</li>
              <li>Session information</li>
            </ul>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">4. How We Use Your Information</h3>
            <p>
              <strong>
                Your information is used solely to provide and improve your experience with the Application.
              </strong>{" "}
              We use the information we collect to:
            </p>
            <ul className="list-disc ml-6 mt-2">
              <li>Authenticate and manage your account</li>
              <li>Store and sync your trip planning data</li>
              <li>Track your progress toward Aeroplan Elite status goals</li>
              <li>Provide personalized features and recommendations</li>
              <li>Improve the Application's functionality and user experience</li>
              <li>Maintain and troubleshoot the Application</li>
            </ul>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">5. Data Storage and Security</h3>
            <p>
              Your data is stored securely using Firebase, Google's cloud platform. We implement appropriate technical
              and organizational measures to protect your personal information against unauthorized access, alteration,
              disclosure, or destruction.
            </p>
            <p className="mt-2">
              However, please note that no method of transmission over the Internet or electronic storage is 100%
              secure, and we cannot guarantee absolute security.
            </p>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">6. We Do NOT Sell or Share Your Data</h3>
            <p>
              <strong>
                We do NOT sell, trade, rent, or share your personal information with third parties for their marketing
                purposes.
              </strong>{" "}
              Your data is private and belongs to you.
            </p>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">7. Third-Party Services</h3>
            <p>The Application uses the following third-party services:</p>

            <h4 className="text-lg font-semibold mt-4 mb-2">7.1 Google Sign-In</h4>
            <p>
              We use Google Sign-In for authentication. When you sign in with Google, we receive basic profile
              information (name, email, profile picture). Google's use of information is governed by their Privacy
              Policy.
            </p>

            <h4 className="text-lg font-semibold mt-4 mb-2">7.2 Firebase</h4>
            <p>
              We use Firebase (a Google service) for authentication and data storage. Firebase's data practices are
              governed by Google's Privacy Policy and Firebase's terms.
            </p>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">8. Data Retention</h3>
            <p>
              We retain your personal information for as long as your account is active or as needed to provide you with
              the Application. You may request deletion of your account and associated data at any time through the
              Application's settings.
            </p>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">9. Your Rights and Choices</h3>
            <p>You have the right to:</p>
            <ul className="list-disc ml-6 mt-2">
              <li>
                <strong>Access:</strong> Request a copy of the personal information we hold about you
              </li>
              <li>
                <strong>Correction:</strong> Update or correct your personal information
              </li>
              <li>
                <strong>Deletion:</strong> Request deletion of your account and associated data
              </li>
              <li>
                <strong>Export:</strong> Export your trip and status data
              </li>
              <li>
                <strong>Opt-out:</strong> Stop using the Application at any time
              </li>
            </ul>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">10. Children's Privacy</h3>
            <p>
              This Application is not intended for use by children under the age of 13. We do not knowingly collect
              personal information from children under 13. If you are a parent or guardian and believe your child has
              provided us with personal information, please contact us.
            </p>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">11. Cookies and Tracking Technologies</h3>
            <p>
              The Application may use cookies and similar tracking technologies to maintain your session, remember your
              preferences, and analyze usage patterns. You can control cookie settings through your browser, but
              disabling cookies may affect the Application's functionality.
            </p>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">12. International Data Transfers</h3>
            <p>
              Your information may be transferred to and stored on servers located outside of your country of residence,
              where data protection laws may differ. By using the Application, you consent to such transfers.
            </p>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">13. Changes to This Privacy Policy</h3>
            <p>
              We may update this Privacy Policy from time to time to reflect changes in our practices or for other
              operational, legal, or regulatory reasons. We will notify you of any material changes by posting the new
              Privacy Policy on this page and updating the "Last Updated" date.
            </p>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">14. Analytics and Performance Monitoring</h3>
            <p>
              We may use analytics tools to understand how users interact with the Application. This helps us identify
              issues, improve features, and enhance the overall user experience. Analytics data is aggregated and
              anonymized where possible.
            </p>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">15. Data Breach Notification</h3>
            <p>
              In the event of a data breach that affects your personal information, we will notify affected users in
              accordance with applicable laws and take appropriate steps to mitigate any harm.
            </p>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">16. Contact Us</h3>
            <p>
              If you have any questions about this Privacy Policy, your personal information, or how we handle data,
              please contact us through the Application's support channels.
            </p>
          </section>

          <section className="mt-6">
            <h3 className="text-xl font-semibold mb-2">17. Your Consent</h3>
            <p>By using the Application, you consent to this Privacy Policy and agree to its terms.</p>
          </section>
        </div>
      </div>
    </div>
  );
};
