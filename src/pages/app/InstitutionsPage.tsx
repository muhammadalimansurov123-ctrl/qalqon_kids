import React, { useEffect, useState } from 'react';
import { Building2, PlusCircle, Power } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import {
  INSTITUTION_TYPE_LABELS_UZ,
  type Institution,
  type InstitutionType,
} from '../../types.ts';

interface InstitutionsPageProps {
  onSuccessToast: (msg: string) => void;
}

export const InstitutionsPage: React.FC<InstitutionsPageProps> = ({ onSuccessToast }) => {
  const { session } = useAuth();
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState<InstitutionType>('SCHOOL');
  const [region, setRegion] = useState('Toshkent shahri');
  const [address, setAddress] = useState('');
  const [directorName, setDirectorName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadInstitutions = async () => {
    if (!session?.token) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ items: Institution[] }>('/api/institutions', {
        token: session.token,
      });
      setInstitutions(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Muassasalarni yuklashda xatolik.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadInstitutions();
  }, [session?.token]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.token) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest('/api/institutions', {
        method: 'POST',
        token: session.token,
        body: { code, name, type, region, address, directorName },
      });
      onSuccessToast(`${name} demo muassasasi qo‘shildi.`);
      setCode('');
      setName('');
      setAddress('');
      setDirectorName('');
      setShowForm(false);
      await loadInstitutions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Muassasa yaratishda xatolik.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (inst: Institution) => {
    if (!session?.token) return;
    const nextStatus = inst.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await apiRequest(`/api/institutions/${inst.id}`, {
        method: 'PATCH',
        token: session.token,
        body: { status: nextStatus },
      });
      onSuccessToast(`${inst.code} holati ${nextStatus} ga o‘zgartirildi.`);
      await loadInstitutions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Holatni o‘zgartirishda xatolik.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102C50] flex items-center gap-2">
            <Building2 className="w-6 h-6 text-[#2878C7]" />
            Demo muassasalar boshqaruvi
          </h1>
          <p className="text-sm text-[#4A607A] mt-0.5">
            Ta’lim muassasalari, huquq-tartibot bo‘linmalari va nazorat idoralari reyestri.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((p) => !p)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#123B70] hover:bg-[#0D2C54] text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          {showForm ? 'Formani yopish' : 'Yangi muassasa qo‘shish'}
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-[#FDECEC] border border-[#F5C0C0] text-sm text-[#B53232]">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-[#DCE7F3] rounded-xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1">Kod</label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="MAKTAB-055"
              className="w-full px-3 py-2 text-sm font-mono-tabular border border-[#D5E2F0] rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#172B45] mb-1">
              Muassasa nomi (Demo)
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="55-umumiy o‘rta ta’lim maktabi (Demo)"
              className="w-full px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1">Turi</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as InstitutionType)}
              className="w-full px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg bg-white"
            >
              <option value="SCHOOL">Ta’lim muassasasi</option>
              <option value="LAW_ENFORCEMENT">Huquq-tartibot bo‘linmasi</option>
              <option value="OVERSIGHT">Nazorat va audit idorasi</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1">Hudud</label>
            <input
              type="text"
              required
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172B45] mb-1">Rahbar F.I.Sh.</label>
            <input
              type="text"
              required
              value={directorName}
              onChange={(e) => setDirectorName(e.target.value)}
              placeholder="Rahbar (Demo)"
              className="w-full px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#172B45] mb-1">Manzil</label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Namuna manzil..."
              className="w-full px-3 py-2 text-sm border border-[#D5E2F0] rounded-lg"
            />
          </div>
          <div className="flex items-end justify-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-lg bg-[#123B70] text-white text-xs font-semibold cursor-pointer"
            >
              {saving ? 'Saqlanmoqda...' : 'Muassasani qo‘shish'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <div className="col-span-2 text-center py-8 text-sm text-[#4A607A]">Yuklanmoqda...</div>
        ) : (
          institutions.map((inst) => (
            <div
              key={inst.id}
              className="bg-white border border-[#DCE7F3] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-xs font-bold text-[#2878C7]">
                    {inst.code} · {INSTITUTION_TYPE_LABELS_UZ[inst.type]}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      inst.status === 'ACTIVE'
                        ? 'bg-[#E8F7F2] text-[#127A5B]'
                        : 'bg-[#F1F5FA] text-[#4A607A]'
                    }`}
                  >
                    {inst.status}
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#102C50] mt-1.5">{inst.name}</h2>
                <p className="text-xs text-[#4A607A] mt-1">
                  {inst.region} · {inst.address}
                </p>
                <p className="text-xs text-[#6B829E] mt-1">Rahbar: {inst.directorName}</p>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleToggleStatus(inst)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D5E2F0] hover:bg-[#F6F9FD] text-xs font-semibold text-[#123B70] cursor-pointer"
                >
                  <Power className="w-3.5 h-3.5" />
                  {inst.status === 'ACTIVE' ? 'Nofaol qilish' : 'Faollashtirish'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
