import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { apiRequest } from '../../lib/api.ts';

export const ContactPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2 || organization.trim().length < 2 || !email.includes('@') || message.trim().length < 10) {
      setError('Iltimos, barça maydonlarni töğri töldiring (xabar kamida 10 ta belgi).');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<{ ok: boolean; ticketId: string }>('/api/contact', {
        method: 'POST',
        body: { fullName, organization, email, message },
      });
      setTicketId(res.ticketId);
      setFullName('');
      setOrganization('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yuborişda xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-14 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-semibold text-[#2878C7] mb-2">Aloqa</p>
              <h1 className="text-3xl font-bold text-[#123B70] tracking-tight mb-3">
                Muassasaviy hamkorlik va texnik savollar
              </h1>
              <p className="text-sm text-[#4A607A] leading-relaxed">
                Platforma namoyişi, xavfsizlik hujjatlari yoki taşkiliy ulaniş böyiça
                sörov yuborişingiz mumkin.
              </p>
            </div>

            <div className="bg-white border border-[#DCE7F3] rounded-xl p-6 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#2878C7] mt-1 shrink-0" />
                <div>
                  <div className="font-semibold text-[#123B70]">Markaziy ofis (Namuna)</div>
                  <div className="text-[#4A607A]">Toşkent şahri, Amir Temur şoh köçasi, 108-uy</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#2878C7] mt-1 shrink-0" />
                <div>
                  <div className="font-semibold text-[#123B70]">Elektron poçta</div>
                  <div className="text-[#4A607A]">info@qalqon-kids.demo</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#2878C7] mt-1 shrink-0" />
                <div>
                  <div className="font-semibold text-[#123B70]">Qöllab-quvvatlaş liniyasi (Namuna)</div>
                  <div className="text-[#4A607A] font-mono-tabular">+998 71 200 00 00</div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#DCE7F3] rounded-xl p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#123B70] mb-5">Murojaat yuboriş</h2>

            {ticketId && (
              <div className="mb-6 p-4 rounded-lg bg-[#E8F7F2] border border-[#B6E6D6] text-sm text-[#127A5B] flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Murojaatingiz muvaffaqiyatli qabul qilindi</div>
                  <div className="text-xs mt-1">
                    Röyxat raqami: <span className="font-mono-tabular font-semibold">{ticketId}</span>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="mb-5 p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                    F.I.Ş. *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Masalan: Anvar Valiyev"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                    Muassasa nomi *
                  </label>
                  <input
                    type="text"
                    required
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Taşkilot yoki bölim nomi"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                  Elektron poçta *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="xodim@tashkilot.uz"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172B45] mb-1.5">
                  Murojaat mazmuni *
                </label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Savolingiz yoki hamkorlik taklifingizni yozing..."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D5E2F0] rounded-lg focus:outline-none focus:border-[#2878C7]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#123B70] hover:bg-[#0D2C54] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {loading ? 'Yuborilmoqda...' : 'Murojaatni yuboriş'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
