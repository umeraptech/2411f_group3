import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Building2, FileText, Plus, Trash2, Upload } from 'lucide-react';
import { apiRequest, uploadFile } from '../../services/api';
import { Exhibitor } from '../../types';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../context/AuthContext';

export function ExhibitorProfile() {
  const { refreshProfile } = useAuth();
  const [profile, setProfile] = useState<Exhibitor | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [industryCategory, setIndustryCategory] = useState('Technology & AI');
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [productsServices, setProductsServices] = useState<string[]>([]);
  const [newProduct, setNewProduct] = useState('');
  const [documents, setDocuments] = useState<{ name: string; url: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest<{ profile: Exhibitor }>('/api/exhibitors/me');
        if (!active) return;
        const p = res.profile;
        setProfile(p);
        setCompanyName(p.companyName);
        setCompanyEmail(p.companyEmail);
        setContactNumber(p.contactNumber);
        setCompanyAddress(p.companyAddress);
        setIndustryCategory(p.industryCategory);
        setDescription(p.description);
        setLogoUrl(p.logoUrl || '');
        setProductsServices(p.productsServices || []);
        setDocuments(p.documents || []);
      } catch (err: any) {
        toast.error(err?.message || 'Unable to load exhibitor profile.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadFile(file);
      setLogoUrl(uploaded.url);
      toast.success('Company logo uploaded.');
    } catch (err: any) {
      toast.error(err?.message || 'Logo upload failed.');
    }
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadFile(file);
      setDocuments((prev) => [...prev, { name: uploaded.name, url: uploaded.url }]);
      toast.success('Document attached. Click Save Profile to store.');
    } catch (err: any) {
      toast.error(err?.message || 'Document upload failed.');
    }
  };

  const addProduct = () => {
    const trimmed = newProduct.trim();
    if (!trimmed) return;
    if (!productsServices.includes(trimmed)) {
      setProductsServices([...productsServices, trimmed]);
    }
    setNewProduct('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest<{ profile: Exhibitor }>('/api/exhibitors/me', {
        method: 'PUT',
        body: JSON.stringify({
          companyName,
          companyEmail,
          contactNumber,
          companyAddress,
          industryCategory,
          description,
          logoUrl,
          productsServices,
          documents,
        }),
      });
      setProfile(res.profile);
      await refreshProfile();
      toast.success('Exhibitor company profile saved.');
    } catch (err: any) {
      toast.error(err?.message || 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B1933]">Exhibitor Company Profile</h1>
          <p className="mt-1 text-sm text-slate-600">
            Keep your company details, products showcase, brand logo, and compliance documents up to date.
          </p>
        </div>
        {profile && <StatusText status={profile.verified ? 'approved' : 'pending'} />}
      </div>

      <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Company Name</label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Industry Category</label>
              <select
                value={industryCategory}
                onChange={(e) => setIndustryCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              >
                <option>Robotics & AI</option>
                <option>Technology & AI</option>
                <option>Clean Energy</option>
                <option>MedTech & Biotech</option>
                <option>FinTech & Commerce</option>
                <option>Industrial Manufacturing</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Company Email</label>
              <input
                type="email"
                required
                value={companyEmail}
                onChange={(e) => setCompanyEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Contact Number</label>
              <input
                type="text"
                required
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Company Address</label>
              <input
                type="text"
                required
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Company Description</label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <label className="block text-xs font-medium text-slate-700">Products & Services</label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={newProduct}
                onChange={(e) => setNewProduct(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addProduct();
                  }
                }}
                placeholder="Add product or service..."
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={addProduct}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>
            <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
              {productsServices.length === 0 ? (
                <div className="px-3 py-3 text-xs text-slate-500">No products added yet.</div>
              ) : (
                productsServices.map((item) => (
                  <div key={item} className="flex items-center justify-between px-3 py-2 text-sm text-slate-800">
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() => setProductsServices(productsServices.filter((p) => p !== item))}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-violet-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
            >
              {saving ? 'Saving Profile...' : 'Save Company Profile'}
            </button>
          </div>
        </div>

        {/* Brand Logo & Documents */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-display text-sm font-semibold text-slate-900">Company Logo</h2>
            <div className="mt-4 flex items-center gap-4">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={companyName}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-lg border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                  <Building2 className="h-7 w-7" />
                </div>
              )}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Logo</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900">Compliance Documents</h2>
              <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-800">
                <Upload className="h-3.5 w-3.5" />
                <span>Attach PDF</span>
                <input type="file" accept=".pdf,image/*" onChange={handleDocUpload} className="hidden" />
              </label>
            </div>
            <div className="mt-3 divide-y divide-slate-100">
              {documents.length === 0 ? (
                <p className="py-3 text-xs text-slate-500">No compliance documents uploaded.</p>
              ) : (
                documents.map((doc, idx) => (
                  <div key={`${doc.name}-${idx}`} className="flex items-center justify-between py-2.5 text-xs">
                    <div className="flex items-center gap-2 text-slate-700 truncate">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{doc.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDocuments(documents.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
