import React from "react";
import { Link } from "react-router-dom";

const PrivacyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link to="/" className="text-blue-600 hover:text-blue-800 underline mb-4 inline-block">
          ← Back to App
        </Link>

        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold mb-4">Privacy Policy</h1>
          <p className="text-gray-600 mb-6">
            <em>Last Updated: January 20, 2026</em>
          </p>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">1. Introduction</h2>
            <p className="text-gray-700">
              This Privacy Policy describes how your personal information is collected, used, and shared when you use
              this Aeroplan Elite Status Trip Planner (the "Application"). We are committed to protecting your privacy
              and ensuring you have a positive experience while using our Application.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">2. No Affiliation</h2>
            <p className="text-gray-700">
              <strong>
                This Application is NOT affiliated with, endorsed by, or connected to Air Canada, Aeroplan, or any of
                their subsidiaries or affiliates.
              </strong>{" "}
              This is an independent, personal project created to assist with trip planning.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">3. Information We Collect</h2>

            <h3 className="text-xl font-semibold mt-4 mb-2">3.1 Information You Provide</h3>
            <p className="text-gray-700">When you use the Application, we may collect:</p>
            <ul className="list-disc ml-6 mt-2 text-gray-700">
              <li>Account information (name, email address) when you sign in with Google</li>
              <li>Trip details (destinations, dates, flight information)</li>
              <li>Status tracking data (milestones, progress, goals)</li>
              <li>Preferences and settings</li>
            </ul>

            <h3 className="text-xl font-semibold mt-4 mb-2">3.2 Automatically Collected Information</h3>
            <p className="text-gray-700">We may automatically collect:</p>
            <ul className="list-disc ml-6 mt-2 text-gray-700">
              <li>Device information (browser type, operating system)</li>
              <li>Usage data (features accessed, time spent in the Application)</li>
              <li>Authentication tokens from Google Sign-In</li>
              <li>Session information</li>
            </ul>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">4. How We Use Your Information</h2>
            <p className="text-gray-700">
              <strong>
                Your information is used solely to provide and improve your experience with the Application.
              </strong>{" "}
              We use the information we collect to:
            </p>
            <ul className="list-disc ml-6 mt-2 text-gray-700">
              <li>Authenticate and manage your account</li>
              <li>Store and sync your trip planning data</li>
              <li>Track your progress toward Aeroplan Elite status goals</li>
              <li>Provide personalized features and recommendations</li>
              <li>Improve the Application's functionality and user experience</li>
              <li>Maintain and troubleshoot the Application</li>
            </ul>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">5. Data Storage and Security</h2>
            <p className="text-gray-700">
              Your data is stored securely using Firebase, Google's cloud platform. We implement appropriate technical
              and organizational measures to protect your personal information against unauthorized access, alteration,
              disclosure, or destruction.
            </p>
            <p className="text-gray-700 mt-2">
              However, please note that no method of transmission over the Internet or electronic storage is 100%
              secure, and we cannot guarantee absolute security.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">6. We Do NOT Sell or Share Your Data</h2>
            <p className="text-gray-700">
              <strong>
                We do NOT sell, trade, rent, or share your personal information with third parties for their marketing
                purposes.
              </strong>{" "}
              Your data is private and belongs to you.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">7. Third-Party Services</h2>
            <p className="text-gray-700">The Application uses the following third-party services:</p>

            <h3 className="text-xl font-semibold mt-4 mb-2">7.1 Google Sign-In</h3>
            <p className="text-gray-700">
              We use Google Sign-In for authentication. When you sign in with Google, we receive basic profile
              information (name, email, profile picture). Google's use of information is governed by their Privacy
              Policy.
            </p>

            <h3 className="text-xl font-semibold mt-4 mb-2">7.2 Firebase</h3>
            <p className="text-gray-700">
              We use Firebase (a Google service) for authentication and data storage. Firebase's data practices are
              governed by Google's Privacy Policy and Firebase's terms.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">8. Data Retention</h2>
            <p className="text-gray-700">
              We retain your personal information for as long as your account is active or as needed to provide you with
              the Application. You may request deletion of your account and associated data at any time through the
              Application's settings.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">9. Your Rights and Choices</h2>
            <p className="text-gray-700">You have the right to:</p>
            <ul className="list-disc ml-6 mt-2 text-gray-700">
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

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">10. Children's Privacy</h2>
            <p className="text-gray-700">
              This Application is not intended for use by children under the age of 13. We do not knowingly collect
              personal information from children under 13. If you are a parent or guardian and believe your child has
              provided us with personal information, please contact us.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">11. Cookies and Tracking Technologies</h2>
            <p className="text-gray-700">
              The Application may use cookies and similar tracking technologies to maintain your session, remember your
              preferences, and analyze usage patterns. You can control cookie settings through your browser, but
              disabling cookies may affect the Application's functionality.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">12. International Data Transfers</h2>
            <p className="text-gray-700">
              Your information may be transferred to and stored on servers located outside of your country of residence,
              where data protection laws may differ. By using the Application, you consent to such transfers.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">13. Changes to This Privacy Policy</h2>
            <p className="text-gray-700">
              We may update this Privacy Policy from time to time to reflect changes in our practices or for other
              operational, legal, or regulatory reasons. We will notify you of any material changes by posting the new
              Privacy Policy on this page and updating the "Last Updated" date.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">14. Analytics and Performance Monitoring</h2>
            <p className="text-gray-700">
              We may use analytics tools to understand how users interact with the Application. This helps us identify
              issues, improve features, and enhance the overall user experience. Analytics data is aggregated and
              anonymized where possible.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">15. Data Breach Notification</h2>
            <p className="text-gray-700">
              In the event of a data breach that affects your personal information, we will notify affected users in
              accordance with applicable laws and take appropriate steps to mitigate any harm.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">16. Contact Us</h2>
            <p className="text-gray-700">
              If you have any questions about this Privacy Policy, your personal information, or how we handle data,
              please contact us through the Application's support channels.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">17. Your Consent</h2>
            <p className="text-gray-700">
              By using the Application, you consent to this Privacy Policy and agree to its terms.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPage;
