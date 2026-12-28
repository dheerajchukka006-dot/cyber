import { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../lib/firebase.ts';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<'admissions' | 'curriculum' | 'enterprise' | 'certification' | 'general'>('admissions');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const apiRes = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
        }),
      });
      const data = await apiRes.json();
      if (!apiRes.ok) {
        setStatus({ ok: false, text: data.error || 'Please review all required fields.' });
        return;
      }

      try {
        await addDoc(collection(db, 'contactMessages'), {
          name: name.trim().slice(0, 100),
          email: email.trim().slice(0, 160),
          topic,
          message: message.trim().slice(0, 1500),
          status: 'open',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'contactMessages');
      }

      setStatus({
        ok: true,
        text: `Inquiry received (${data.referenceId}). Our team will follow up via email.`,
      });
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setStatus({ ok: false, text: 'Could not submit inquiry. Please retry shortly.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-28 pb-24 bg-[#101010] text-[#F2EBDD]">
      <div className="mx-auto max-w-[1160px] px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-4">Contact</p>
            <h1 className="font-display text-[clamp(2.5rem,4.5vw,3.8rem)] font-medium leading-[1.06]">
              Speak with the institution.
            </h1>
            <p className="mt-5 text-[15px] leading-relaxed text-[#B8B0A3]">
              Direct inquiries regarding curriculum structure, enterprise cohorts, certification verification, or academic partnerships.
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="lg:col-span-7 surface-panel p-8 lg:p-10 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="contact-name" className="block text-xs text-[#B8B0A3] mb-2">Full Name</label>
                <input
                  id="contact-name"
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-4 py-3 text-sm text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-xs text-[#B8B0A3] mb-2">Email Address</label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-4 py-3 text-sm text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-topic" className="block text-xs text-[#B8B0A3] mb-2">Inquiry Topic</label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value as typeof topic)}
                className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-4 py-3 text-sm text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none"
              >
                <option value="admissions">Admissions & Learning Paths</option>
                <option value="curriculum">Curriculum & Courses</option>
                <option value="certification">Certifications & Verification</option>
                <option value="enterprise">Enterprise Programs</option>
                <option value="general">General Inquiry</option>
              </select>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs text-[#B8B0A3] mb-2">Message</label>
              <textarea
                id="contact-message"
                required
                minLength={10}
                maxLength={1500}
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-[#101010] border border-[#F2EBDD]/15 px-4 py-3 text-sm text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none resize-y"
              />
            </div>

            {status ? (
              <p className={`text-xs ${status.ok ? 'text-[#C7A875]' : 'text-[#F2EBDD]'}`}>
                {status.text}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="btn-champagne px-7 py-3 text-xs font-semibold tracking-wider disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Inquiry'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
