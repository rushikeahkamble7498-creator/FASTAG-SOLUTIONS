'use client';

import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import { BUSINESS_INFO, VALIDATION_LIMITS, generateId } from '@/lib/constants';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { MaintenanceGate } from '@/components/MaintenanceGate';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2 || cleanName.length > VALIDATION_LIMITS.fullNameMax) {
      setErrorMsg('Please enter your full name (2 to 100 characters).');
      return;
    }
    if (cleanPhone.length < 7 || cleanPhone.length > VALIDATION_LIMITS.phoneMax) {
      setErrorMsg('Please enter a valid contact phone number.');
      return;
    }
    if (cleanSubject.length < 3 || cleanSubject.length > VALIDATION_LIMITS.subjectMax) {
      setErrorMsg('Please enter a subject (3 to 150 characters).');
      return;
    }
    if (cleanMessage.length < 5 || cleanMessage.length > VALIDATION_LIMITS.messageMax) {
      setErrorMsg('Please enter your inquiry message (5 to 1200 characters).');
      return;
    }

    setSubmitting(true);
    const inquiryId = generateId('inq');
    try {
      await setDoc(doc(db, 'contactInquiries', inquiryId), {
        inquiryId,
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail.slice(0, VALIDATION_LIMITS.emailMax),
        subject: cleanSubject,
        message: cleanMessage,
        status: 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSubmittedRef(inquiryId.toUpperCase());
      setName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `contactInquiries/${inquiryId}`);
      } catch (wrapped) {
        setErrorMsg(
          wrapped instanceof Error
            ? 'Unable to submit your inquiry right now. Please try calling our helpline.'
            : 'Submission failed.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <MaintenanceGate>
      <div className="min-h-screen flex flex-col bg-white text-slate-900">
        <SiteHeader />

        <main className="flex-1">
          <section className="bg-[#0B1F3A] text-white py-14">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <p className="text-xs font-medium text-blue-200 mb-2">
                Customer Support &amp; Inquiries
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
                Contact {BUSINESS_INFO.name}
              </h1>
              <p className="text-base text-slate-200 max-w-2xl mt-3 leading-relaxed">
                Reach our Sillod service desk by phone, email, or submit an online support inquiry
                below.
              </p>
            </div>
          </section>

          <section className="py-14">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
              {/* Contact Details Column */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      {BUSINESS_INFO.name}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      {BUSINESS_INFO.founderTitle}: {BUSINESS_INFO.founder}
                    </p>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div className="flex items-start gap-3">
                      <MapPin className="w-5 h-5 text-[#0B1F3A] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-slate-900">Office Address</p>
                        <p className="text-slate-600 mt-0.5 leading-relaxed">
                          {BUSINESS_INFO.address}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Phone className="w-5 h-5 text-[#0B1F3A] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-slate-900">Helpline Numbers</p>
                        <div className="mt-1 space-y-1 font-mono-tabular">
                          {BUSINESS_INFO.phones.map((ph) => (
                            <div key={ph}>
                              <a
                                href={`tel:+91${ph}`}
                                className="text-[#1E40AF] hover:underline font-medium"
                              >
                                +91 {ph}
                              </a>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Mail className="w-5 h-5 text-[#0B1F3A] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-slate-900">Official Email</p>
                        <a
                          href={`mailto:${BUSINESS_INFO.email}`}
                          className="text-[#1E40AF] hover:underline break-all"
                        >
                          {BUSINESS_INFO.email}
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Real Database Inquiry Form */}
              <div className="lg:col-span-7">
                <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
                  <h2 className="font-display text-xl font-bold text-slate-900 mb-2">
                    Send an Online Inquiry
                  </h2>
                  <p className="text-sm text-slate-600 mb-6">
                    Inquiries are stored directly in our service queue for review by our support
                    staff.
                  </p>

                  {submittedRef && (
                    <div className="mb-6 bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                      <div className="text-sm">
                        <p className="font-semibold text-emerald-900">
                          Inquiry Recorded Successfully
                        </p>
                        <p className="text-emerald-800 mt-0.5">
                          Reference ID:{' '}
                          <span className="font-mono-tabular font-semibold">{submittedRef}</span>.
                          Our team will follow up via phone or email.
                        </p>
                      </div>
                    </div>
                  )}

                  {errorMsg && (
                    <div className="mb-6 bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800">
                      {errorMsg}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Full Name *
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          required
                          maxLength={VALIDATION_LIMITS.fullNameMax}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Enter your full name"
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="contact-phone"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Mobile Number *
                        </label>
                        <input
                          id="contact-phone"
                          type="tel"
                          required
                          maxLength={VALIDATION_LIMITS.phoneMax}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="10-digit mobile number"
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="contact-email"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Email Address (Optional)
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          maxLength={VALIDATION_LIMITS.emailMax}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="contact-subject"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Subject / Vehicle No. *
                        </label>
                        <input
                          id="contact-subject"
                          type="text"
                          required
                          maxLength={VALIDATION_LIMITS.subjectMax}
                          value={subject}
                          onChange={(e) => setSubject(e.target.value)}
                          placeholder="e.g., Hotlist removal for MH20..."
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-message"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Message *
                      </label>
                      <textarea
                        id="contact-message"
                        rows={4}
                        required
                        maxLength={VALIDATION_LIMITS.messageMax}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Describe your FASTag requirement, issuer bank, or toll issue..."
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg hover:bg-[#132E53] disabled:opacity-60 transition-colors min-h-[44px]"
                    >
                      <Send className="w-4 h-4" />
                      {submitting ? 'Submitting Inquiry...' : 'Submit Inquiry'}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </section>
        </main>

        <SiteFooter />
      </div>
    </MaintenanceGate>
  );
}
