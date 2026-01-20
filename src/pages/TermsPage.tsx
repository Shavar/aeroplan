import React from "react";
import { Link } from "react-router-dom";

const TermsPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link to="/" className="text-blue-600 hover:text-blue-800 underline mb-4 inline-block">
          ← Back to App
        </Link>

        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold mb-4">Terms of Service</h1>
          <p className="text-gray-600 mb-6">
            <em>Last Updated: January 20, 2026</em>
          </p>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">1. Acceptance of Terms</h2>
            <p className="text-gray-700">
              By accessing and using this Aeroplan Elite Status Trip Planner (the "Application"), you accept and agree
              to be bound by the terms and provisions of this agreement.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">2. Description of Service</h2>
            <p className="text-gray-700">
              This Application is a personal project designed to assist users in planning trips to earn or maintain
              Aeroplan Elite status. The Application provides tools for tracking flights, milestones, and status
              progress.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">3. No Affiliation</h2>
            <p className="text-gray-700">
              <strong>
                This Application is NOT affiliated with, endorsed by, or connected to Air Canada, Aeroplan, or any of
                their subsidiaries or affiliates.
              </strong>{" "}
              All trademarks, service marks, and company names are the property of their respective owners. This is an
              independent, unofficial tool created for personal use.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">4. Use of Service</h2>
            <p className="text-gray-700">
              You agree to use this Application solely for lawful purposes and in accordance with these Terms. You agree
              not to:
            </p>
            <ul className="list-disc ml-6 mt-2 text-gray-700">
              <li>Use the Application in any way that violates any applicable law or regulation</li>
              <li>Attempt to gain unauthorized access to any portion of the Application</li>
              <li>Use the Application to transmit any harmful code or malware</li>
              <li>Misrepresent your relationship with Aeroplan or Air Canada</li>
            </ul>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">5. User Accounts and Data</h2>
            <p className="text-gray-700">
              You are responsible for maintaining the confidentiality of your account credentials and for all activities
              that occur under your account. You agree to provide accurate and complete information when using the
              Application.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">6. Disclaimer of Warranties</h2>
            <p className="text-gray-700">
              This Application is provided "AS IS" and "AS AVAILABLE" without warranties of any kind, either express or
              implied. We do not warrant that:
            </p>
            <ul className="list-disc ml-6 mt-2 text-gray-700">
              <li>The Application will be uninterrupted, secure, or error-free</li>
              <li>The results obtained from the use of the Application will be accurate or reliable</li>
              <li>Any errors in the Application will be corrected</li>
              <li>The Application's calculations or tracking are endorsed by or verified by Aeroplan</li>
            </ul>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">7. Limitation of Liability</h2>
            <p className="text-gray-700">
              To the fullest extent permitted by law, the creator of this Application shall not be liable for any
              indirect, incidental, special, consequential, or punitive damages, or any loss of profits or revenues,
              whether incurred directly or indirectly, or any loss of data, use, goodwill, or other intangible losses
              resulting from:
            </p>
            <ul className="list-disc ml-6 mt-2 text-gray-700">
              <li>Your use or inability to use the Application</li>
              <li>Any unauthorized access to or use of your data</li>
              <li>Any errors or omissions in the Application's functionality</li>
              <li>Decisions made based on information provided by the Application</li>
            </ul>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">8. Accuracy of Information</h2>
            <p className="text-gray-700">
              While we strive to provide accurate trip planning and status tracking tools, we make no guarantees about
              the accuracy, completeness, or reliability of any information. You should verify all important information
              directly with Aeroplan and Air Canada.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">9. Changes to Terms</h2>
            <p className="text-gray-700">
              We reserve the right to modify these Terms at any time. Changes will be effective immediately upon
              posting. Your continued use of the Application after changes constitutes acceptance of the modified Terms.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">10. Changes to Service</h2>
            <p className="text-gray-700">
              We reserve the right to modify or discontinue, temporarily or permanently, the Application (or any part
              thereof) with or without notice at any time.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">11. Termination</h2>
            <p className="text-gray-700">
              We may terminate or suspend your access to the Application immediately, without prior notice or liability,
              for any reason, including if you breach these Terms.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">12. Governing Law</h2>
            <p className="text-gray-700">
              These Terms shall be governed by and construed in accordance with applicable laws, without regard to its
              conflict of law provisions.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">13. Contact Information</h2>
            <p className="text-gray-700">
              If you have any questions about these Terms, please contact us through the Application's support channels.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-2xl font-semibold mb-3">14. Severability</h2>
            <p className="text-gray-700">
              If any provision of these Terms is found to be unenforceable or invalid, that provision will be limited or
              eliminated to the minimum extent necessary so that these Terms will otherwise remain in full force and
              effect.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default TermsPage;
