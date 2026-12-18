import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo.jsx';

const Shell = ({ title, updated, children }) => (
  <div className="min-h-screen bg-mist"><header className="bg-white border-b border-line pt-safe"><div className="max-w-3xl mx-auto px-5 h-16 flex items-center justify-between"><Link to="/"><Logo size={36} /></Link><Link to="/login" className="text-sm font-semibold text-sky">Sign in</Link></div></header>
    <main className="max-w-3xl mx-auto px-5 py-10"><h1 className="text-3xl font-extrabold text-navy">{title}</h1><p className="text-xs text-ink-faint mt-1">Last updated {updated}</p>
      <div className="card p-6 sm:p-8 mt-6 space-y-5 text-sm leading-relaxed text-ink [&_h2]:font-bold [&_h2]:text-navy [&_h2]:text-base [&_h2]:mb-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1">{children}</div>
      <p className="text-xs text-ink-faint mt-5">This is a plain-language template. Have it reviewed by a qualified lawyer and add your legal entity name and contact details before launching publicly.</p></main></div>
);

export function Privacy() {
  return (
    <Shell title="Privacy policy" updated="18 December 2026">
      <section><h2>Who we are</h2><p>Mottadams Lock is an independent personal document-storage service. It is not affiliated with DigiLocker or any government body and does not verify documents.</p></section>
      <section><h2>What we store</h2><ul><li>Account data: name, email address, optional mobile number, optional profile picture.</li><li>Your documents and the details you enter about them (title, category, dates, reference numbers).</li><li>Security logs: sign-in events, sharing activity, IP address and browser type, used to protect accounts.</li></ul></section>
      <section><h2>How documents are protected</h2><p>Files are kept in private storage and opened only through short-lived signed links after you sign in. Each account has a separate locker enforced by database Row Level Security and server checks. Administrators can see account status and usage totals but cannot open your documents. Documents are encrypted in transit and encrypted at rest by our storage provider. They are not end-to-end encrypted, which means the service can technically process stored files.</p></section>
      <section><h2>Sharing</h2><p>Nothing is shared unless you choose to share it. Family sharing and secure links can be revoked at any time. Secure links expire automatically.</p></section>
      <section><h2>Service providers</h2><p>We use Supabase for authentication, database and file storage, and a hosting provider for the website and API. If e-mail reminders are enabled, an e-mail provider delivers them.</p></section>
      <section><h2>Your choices</h2><p>You can edit your details, delete documents permanently, and sign out of all devices at any time. To delete your account and all data, contact the service operator.</p></section>
    </Shell>
  );
}

export function Terms() {
  return (
    <Shell title="Terms and conditions" updated="18 December 2026">
      <section><h2>Using the service</h2><p>You must provide accurate details, keep your password secret, and use Mottadams Lock only for lawful purposes. You are responsible for the documents you upload and for having the right to store and share them.</p></section>
      <section><h2>Not an official service</h2><p>Mottadams Lock is an independent storage service. Documents stored here are not issued, verified or authenticated by any government. They are copies you uploaded.</p></section>
      <section><h2>Storage limits and availability</h2><p>Storage space and file size are limited. We work to keep the service available but do not guarantee uninterrupted access. Keep original documents and your own backups of anything critical.</p></section>
      <section><h2>Acceptable use</h2><p>Do not upload unlawful content, malware, or documents belonging to others without permission. We may suspend accounts that abuse the service or are reported for abuse.</p></section>
      <section><h2>Reminders</h2><p>Expiry reminders are a convenience. Check important dates yourself. In-app reminders always work; e-mail reminders work only when e-mail delivery is configured for the service.</p></section>
      <section><h2>Liability</h2><p>To the extent allowed by law, the service is provided “as is”, and we are not liable for indirect loss arising from its use.</p></section>
    </Shell>
  );
}
