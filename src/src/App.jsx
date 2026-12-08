import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Truck, Users, Fuel, Wrench, AlertTriangle, CheckCircle2,
  Plus, ArrowRightLeft, Download, Search, RefreshCw, X, Pencil, Trash2, Lock, Unlock, KeyRound
} from 'lucide-react';

const SUPABASE_URL = 'https://dpatvvodumcqqthmlajo.supabase.co';
const SUPABASE_KEY = 'sb_publishable_KIYoGgy7H_tcogaLD5nGCg_90ctmtFC';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [vozila, setVozila] = useState([]);
  const [radnici, setRadnici] = useState([]);
  const [zaduzenja, setZaduzenja] = useState([]);
  const [gorivo, setGorivo] = useState([]);
  const [servisi, setServisi] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [isAdmin, setIsAdmin] = useState(false);
  const [adminPin, setAdminPin] = useState(() => localStorage.getItem('kombiflota_pin') || '1234');
  const [pinInput, setPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [modal, setModal] = useState(null);

  const [formPrimopredaja, setFormPrimopredaja] = useState({ vozilo_id: '', radnik_id: '', km: '', napomena: '' });
  const [formGorivo, setFormGorivo] = useState({ vozilo_id: '', radnik_id: '', datum: new Date().toISOString().split('T')[0], litara: '', iznos_eur: '', kilometraza: '' });
  const [formUrediGorivo, setFormUrediGorivo] = useState({ id: '', vozilo_id: '', radnik_id: '', datum: '', litara: '', iznos_eur: '', kilometraza: '' });
  const [formServis, setFormServis] = useState({ vozilo_id: '', datum: new Date().toISOString().split('T')[0], tip_servisa: 'Mali servis', opis: '', trosak_eur: '', kilometraza: '', novi_iduci_servis_km: '', novi_istek_reg: '' });
  const [formVozilo, setFormVozilo] = useState({ registracija: '', model: '', trenutni_km: '', istek_registracije: '', iduci_servis_km: '' });
  const [formUrediVozilo, setFormUrediVozilo] = useState({ id: '', registracija: '', model: '', trenutni_km: '', istek_registracije: '', iduci_servis_km: '' });
  const [formRadnik, setFormRadnik] = useState({ ime_prezime: '', mobitel: '', kategorija: 'B' });
  const [formUrediRadnik, setFormUrediRadnik] = useState({ id: '', ime_prezime: '', mobitel: '', kategorija: 'B' });

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [vRes, rRes, zRes, gRes, sRes] = await Promise.all([
        supabase.from('vozila').select('*').order('registracija'),
        supabase.from('radnici').select('*').order('ime_prezime'),
        supabase.from('zaduzenja').select('*').order('datum_preuzimanja', { ascending: false }),
        supabase.from('gorivo').select('*').order('datum', { ascending: false }),
        supabase.from('servisi').select('*').order('datum', { ascending: false })
      ]);
      if (vRes.data) setVozila(vRes.data);
      if (rRes.data) setRadnici(rRes.data);
      if (zRes.data) setZaduzenja(zRes.data);
      if (gRes.data) setGorivo(gRes.data);
      if (sRes.data) setServisi(sRes.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => { fetchAllData(); }, []);

  const getRadnikName = (id) => radnici.find(r => r.id === id)?.ime_prezime || 'Slobodno vozilo';
  const getVoziloReg = (id) => vozila.find(v => v.id === id)?.registracija || 'Nepoznato';

  const getStatusUpozorenja = (v) => {
    const danas = new Date();
    const danaDoReg = Math.ceil((new Date(v.istek_registracije) - danas) / (1000 * 60 * 60 * 24));
    const kmDoServisa = v.iduci_servis_km - v.trenutni_km;
    if (danaDoReg < 0 || kmDoServisa <= 0) {
      return { level: 'crveno', tekst: danaDoReg < 0 ? 'Istekla registracija!' : 'Prekoračen servis!' };
    }
    if (danaDoReg <= 30 || kmDoServisa <= 1500) {
      return { level: 'zuto', tekst: danaDoReg <= 30 ? `Reg. za ${danaDoReg} dana` : `Servis za ${kmDoServisa} km` };
    }
    return { level: 'zeleno', tekst: 'Ispravno' };
  };

  const izracunPotrosnje = useMemo(() => {
    const map = {};
    vozila.forEach(v => {
      const tocenja = gorivo.filter(g => g.vozilo_id === v.id).sort((a, b) => a.kilometraza - b.kilometraza);
      if (tocenja.length >= 2) {
        const razlikaKm = tocenja[tocenja.length - 1].kilometraza - tocenja[0].kilometraza;
        const ukupnoLitara = tocenja.slice(1).reduce((sum, item) => sum + Number(item.litara), 0);
        map[v.id] = razlikaKm > 0 ? ((ukupnoLitara / razlikaKm) * 100).toFixed(1) : null;
      } else {
        map[v.id] = null;
      }
    });
    return map;
  }, [vozila, gorivo]);

  const handlePinSubmit = (e) => {
    e.preventDefault();
    if (pinInput === adminPin) {
      setIsAdmin(true);
      setPinInput('');
      setModal(null);
    } else {
      alert('Netočan PIN!');
      setPinInput('');
    }
  };

  const handleChangePin = (e) => {
    e.preventDefault();
    if (newPinInput.length < 4) return alert('PIN mora imati najmanje 4 znamenke.');
    localStorage.setItem('kombiflota_pin', newPinInput);
    setAdminPin(newPinInput);
    setNewPinInput('');
    setModal(null);
    alert('Novi PIN je spremljen!');
  };

  const openPrimopredaja = (v = null) => {
    const targetV = v || vozila[0];
    setFormPrimopredaja({ vozilo_id: targetV?.id || '', radnik_id: '', km: targetV?.trenutni_km || '', napomena: '' });
    setModal('primopredaja');
  };

  const openGorivo = (v = null) => {
    const targetV = v || vozila[0];
    setFormGorivo({ vozilo_id: targetV?.id || '', radnik_id: targetV?.trenutni_vozac_id || '', datum: new Date().toISOString().split('T')[0], litara: '', iznos_eur: '', kilometraza: targetV?.trenutni_km || '' });
    setModal('gorivo');
  };

  const openUrediGorivo = (g) => {
    setFormUrediGorivo({
      id: g.id,
      vozilo_id: g.vozilo_id,
      radnik_id: g.radnik_id || '',
      datum: g.datum ? g.datum.split('T')[0] : new Date().toISOString().split('T')[0],
      litara: g.litara,
      iznos_eur: g.iznos_eur,
      kilometraza: g.kilometraza
    });
    setModal('urediGorivo');
  };

  const openServis = (v = null) => {
    const targetV = v || vozila[0];
    setFormServis({ vozilo_id: targetV?.id || '', datum: new Date().toISOString().split('T')[0], tip_servisa: 'Mali servis', opis: '', trosak_eur: '', kilometraza: targetV?.trenutni_km || '', novi_iduci_servis_km: targetV ? Number(targetV.trenutni_km) + 15000 : '', novi_istek_reg: '' });
    setModal('servis');
  };

  const openUrediVozilo = (v) => {
    setFormUrediVozilo({ id: v.id, registracija: v.registracija, model: v.model, trenutni_km: v.trenutni_km, istek_registracije: v.istek_registracije, iduci_servis_km: v.iduci_servis_km });
    setModal('urediVozilo');
  };

  const openUrediRadnika = (r) => {
    setFormUrediRadnik({ id: r.id, ime_prezime: r.ime_prezime, mobitel: r.mobitel || '', kategorija: r.kategorija || 'B' });
    setModal('urediRadnika');
  };

  const handleSavePrimopredaja = async (e) => {
    e.preventDefault();
    const vozilo = vozila.find(v => v.id === formPrimopredaja.vozilo_id);
    if (!vozilo) return;
    const noviKm = Number(formPrimopredaja.km);
    if (noviKm < vozilo.trenutni_km) return alert(`Novi kilometri (${noviKm}) ne mogu biti manji od trenutnih (${vozilo.trenutni_km} km)!`);
    const aktivno = zaduzenja.find(z => z.vozilo_id === vozilo.id && !z.datum_vracanja);
    if (aktivno) {
      await supabase.from('zaduzenja').update({ datum_vracanja: new Date().toISOString(), zavrsni_km: noviKm }).eq('id', aktivno.id);
    }
    if (formPrimopredaja.radnik_id) {
      await supabase.from('zaduzenja').insert([{ vozilo_id: vozilo.id, radnik_id: formPrimopredaja.radnik_id, pocetni_km: noviKm, napomena: formPrimopredaja.napomena }]);
    }
    await supabase.from('vozila').update({ trenutni_km: noviKm, trenutni_vozac_id: formPrimopredaja.radnik_id || null }).eq('id', vozilo.id);
    setModal(null);
    fetchAllData();
  };

  const handleSaveGorivo = async (e) => {
    e.preventDefault();
    const vozilo = vozila.find(v => v.id === formGorivo.vozilo_id);
    const km = Number(formGorivo.kilometraza);
    if (vozilo && km < vozilo.trenutni_km) return alert(`Kilometraža (${km}) ne može biti manja od trenutne (${vozilo.trenutni_km} km)!`);
    await supabase.from('gorivo').insert([{ vozilo_id: formGorivo.vozilo_id, radnik_id: formGorivo.radnik_id || null, datum: formGorivo.datum, litara: Number(formGorivo.litara), iznos_eur: Number(formGorivo.iznos_eur), kilometraza: km }]);
    if (vozilo && km > vozilo.trenutni_km) await supabase.from('vozila').update({ trenutni_km: km }).eq('id', vozilo.id);
    setModal(null);
    fetchAllData();
  };

  const handleUpdateGorivo = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('gorivo').update({
      vozilo_id: formUrediGorivo.vozilo_id,
      radnik_id: formUrediGorivo.radnik_id || null,
      datum: formUrediGorivo.datum,
      litara: Number(formUrediGorivo.litara),
      iznos_eur: Number(formUrediGorivo.iznos_eur),
      kilometraza: Number(formUrediGorivo.kilometraza)
    }).eq('id', formUrediGorivo.id);
    if (error) return alert('Greška: ' + error.message);
    setModal(null);
    fetchAllData();
  };

  const handleDeleteGorivo = async () => {
    if (!window.confirm('Trajno obrisati ovaj unos goriva?')) return;
    await supabase.from('gorivo').delete().eq('id', formUrediGorivo.id);
    setModal(null);
    fetchAllData();
  };
  const handleSaveServis = async (e) => {
    e.preventDefault();
    const vozilo = vozila.find(v => v.id === formServis.vozilo_id);
    const km = Number(formServis.kilometraza);
    await supabase.from('servisi').insert([{ vozilo_id: formServis.vozilo_id, datum: formServis.datum, tip_servisa: formServis.tip_servisa, opis: formServis.opis, trosak_eur: Number(formServis.trosak_eur), kilometraza: km }]);
    const updates = {};
    if (vozilo && km > vozilo.trenutni_km) updates.trenutni_km = km;
    if (formServis.novi_iduci_servis_km) updates.iduci_servis_km = Number(formServis.novi_iduci_servis_km);
    if (formServis.novi_istek_reg) updates.istek_registracije = formServis.novi_istek_reg;
    if (Object.keys(updates).length > 0) await supabase.from('vozila').update(updates).eq('id', formServis.vozilo_id);
    setModal(null);
    fetchAllData();
  };

  const handleSaveVozilo = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('vozila').insert([{ registracija: formVozilo.registracija.toUpperCase(), model: formVozilo.model, trenutni_km: Number(formVozilo.trenutni_km), istek_registracije: formVozilo.istek_registracije, iduci_servis_km: Number(formVozilo.iduci_servis_km) }]);
    if (error) return alert('Greška: ' + error.message);
    setFormVozilo({ registracija: '', model: '', trenutni_km: '', istek_registracije: '', iduci_servis_km: '' });
    setModal(null);
    fetchAllData();
  };

  const handleUpdateVozilo = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('vozila').update({ registracija: formUrediVozilo.registracija.toUpperCase(), model: formUrediVozilo.model, trenutni_km: Number(formUrediVozilo.trenutni_km), istek_registracije: formUrediVozilo.istek_registracije, iduci_servis_km: Number(formUrediVozilo.iduci_servis_km) }).eq('id', formUrediVozilo.id);
    if (error) return alert('Greška: ' + error.message);
    setModal(null);
    fetchAllData();
  };

  const handleDeleteVozilo = async () => {
    if (!window.confirm(`Trajno obrisati kombi ${formUrediVozilo.registracija}?`)) return;
    await supabase.from('vozila').delete().eq('id', formUrediVozilo.id);
    setModal(null);
    fetchAllData();
  };

  const handleSaveRadnik = async (e) => {
    e.preventDefault();
    await supabase.from('radnici').insert([{ ime_prezime: formRadnik.ime_prezime, mobitel: formRadnik.mobitel, kategorija: formRadnik.kategorija }]);
    setFormRadnik({ ime_prezime: '', mobitel: '', kategorija: 'B' });
    setModal(null);
    fetchAllData();
  };

  const handleUpdateRadnik = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('radnici').update({
      ime_prezime: formUrediRadnik.ime_prezime,
      mobitel: formUrediRadnik.mobitel,
      kategorija: formUrediRadnik.kategorija
    }).eq('id', formUrediRadnik.id);
    if (error) return alert('Greška: ' + error.message);
    setModal(null);
    fetchAllData();
  };

  const handleDeleteRadnik = async () => {
    if (!window.confirm(`Trajno obrisati radnika ${formUrediRadnik.ime_prezime}?`)) return;
    await supabase.from('vozila').update({ trenutni_vozac_id: null }).eq('trenutni_vozac_id', formUrediRadnik.id);
    await supabase.from('radnici').delete().eq('id', formUrediRadnik.id);
    setModal(null);
    fetchAllData();
  };

  const exportCSV = () => {
    const headers = ['Registracija', 'Model', 'Vozač', 'KM', 'Istek Reg', 'Servis KM', 'Gorivo EUR', 'Servisi EUR', 'Potrošnja'];
    const rows = vozila.map(v => {
      const gEur = gorivo.filter(g => g.vozilo_id === v.id).reduce((s, g) => s + Number(g.iznos_eur), 0);
      const sEur = servisi.filter(s => s.vozilo_id === v.id).reduce((s, x) => s + Number(x.trosak_eur), 0);
      return [v.registracija, v.model, getRadnikName(v.trenutni_vozac_id), v.trenutni_km, v.istek_registracije, v.iduci_servis_km, gEur.toFixed(2), sEur.toFixed(2), izracunPotrosnje[v.id] || 'N/A'].join(';');
    });
    const link = document.createElement('a');
    link.href = encodeURI('data:text/csv;charset=utf-8,\uFEFF' + [headers.join(';'), ...rows].join('\n'));
    link.download = `KombiFlota_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  const upozorenjaCount = vozila.filter(v => getStatusUpozorenja(v).level !== 'zeleno').length;
  const ukupnoGorivoEur = gorivo.reduce((s, g) => s + Number(g.iznos_eur), 0);
  const ukupnoServisiEur = servisi.reduce((s, x) => s + Number(x.trosak_eur), 0);
  const filtriranaVozila = vozila.filter(v =>
    v.registracija.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
    getRadnikName(v.trenutni_vozac_id).toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-slate-900 text-white shadow-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg"><Truck className="w-6 h-6 text-white" /></div>
            <div>
              <h1 className="font-bold text-lg leading-tight">KombiFlota Pro</h1>
              <p className="text-xs text-slate-400">{isAdmin ? 'Voditelj (Otključano)' : `Vozač • ${vozila.length} vozila`}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={() => openPrimopredaja()} className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5">
              <ArrowRightLeft className="w-4 h-4" /> Primopredaja
            </button>
            <button onClick={() => openGorivo()} className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5">
              <Fuel className="w-4 h-4" /> Upiši gorivo
            </button>
            {!isAdmin ? (
              <button onClick={() => { setPinInput(''); setModal('pin'); }} className="bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5">
                <Lock className="w-4 h-4" /> Voditelj
              </button>
            ) : (
              <>
                <button onClick={() => { setNewPinInput(''); setModal('promjenaPin'); }} title="Promijeni PIN" className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-2 rounded-lg">
                  <KeyRound className="w-4 h-4" />
                </button>
                <button onClick={() => { setIsAdmin(false); setActiveTab('dashboard'); }} className="bg-amber-600 hover:bg-amber-500 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5">
                  <Unlock className="w-4 h-4" /> Zaključaj
                </button>
              </>
            )}
            <button onClick={fetchAllData} className="bg-slate-800 hover:bg-slate-700 p-2 rounded-lg text-slate-300">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {isAdmin && (
          <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto border-t border-slate-800">
            {[
              { id: 'dashboard', label: 'Pregled flote', icon: Truck },
              { id: 'primopredaje', label: 'Povijest vozača', icon: ArrowRightLeft },
              { id: 'gorivo', label: 'Gorivo', icon: Fuel },
              { id: 'servisi', label: 'Servisi i tehnički', icon: Wrench },
              { id: 'radnici', label: 'Radnici', icon: Users },
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap ${activeTab === tab.id ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
                  <Icon className="w-4 h-4" /> {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {isAdmin && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-slate-500 text-xs uppercase">Aktivna vozila</div>
                  <div className="text-2xl font-bold mt-1">{vozila.length}</div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-slate-500 text-xs uppercase">Upozorenja</div>
                  <div className={`text-2xl font-bold mt-1 ${upozorenjaCount > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{upozorenjaCount}</div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-slate-500 text-xs uppercase">Gorivo ukupno</div>
                  <div className="text-2xl font-bold mt-1">{ukupnoGorivoEur.toFixed(2)} €</div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-slate-500 text-xs uppercase">Servisi ukupno</div>
                  <div className="text-2xl font-bold mt-1">{ukupnoServisiEur.toFixed(2)} €</div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[240px] max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input type="text" placeholder="Pretraži registraciju, model ili vozača..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm" />
              </div>
              {isAdmin && (
                <div className="flex gap-2">
                  <button onClick={() => setModal('novoVozilo')} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5">
                    <Plus className="w-4 h-4" /> Dodaj kombi
                  </button>
                  <button onClick={exportCSV} className="bg-white text-slate-700 border border-slate-300 px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5">
                    <Download className="w-4 h-4" /> Izvoz CSV
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtriranaVozila.map(v => {
                const status = getStatusUpozorenja(v);
                return (
                  <div key={v.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
                    <div className="p-5">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="bg-slate-900 text-white font-mono font-bold text-sm px-2.5 py-1 rounded">{v.registracija}</span>
                            {isAdmin && (
                              <button onClick={() => openUrediVozilo(v)} className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg">
                                <Pencil className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                          <h3 className="font-bold text-slate-800 mt-2">{v.model}</h3>
                        </div>
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 ${status.level === 'crveno' ? 'bg-red-100 text-red-700' : status.level === 'zuto' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                          {status.level === 'zeleno' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                          {status.tekst}
                        </span>
                      </div>
                      <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-sm">
                        <div className="flex justify-between"><span className="text-slate-500">Vozač:</span><span className="font-semibold text-blue-700">{getRadnikName(v.trenutni_vozac_id)}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Kilometri:</span><span className="font-mono font-semibold">{v.trenutni_km.toLocaleString('hr-HR')} km</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Registracija do:</span><span>{new Date(v.istek_registracije).toLocaleDateString('hr-HR')}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">Idući servis:</span><span>{v.iduci_servis_km.toLocaleString('hr-HR')} km</span></div>
                        {isAdmin && <div className="flex justify-between"><span className="text-slate-500">Potrošnja:</span><span className="font-semibold">{izracunPotrosnje[v.id] ? `${izracunPotrosnje[v.id]} L/100km` : '-'}</span></div>}
                      </div>
                    </div>
                    <div className={`bg-slate-50 px-4 py-3 border-t border-slate-100 grid ${isAdmin ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
                      <button onClick={() => openPrimopredaja(v)} className="text-xs font-medium bg-white text-blue-700 border border-slate-200 py-2 rounded">Vozač</button>
                      <button onClick={() => openGorivo(v)} className="text-xs font-medium bg-white text-emerald-700 border border-slate-200 py-2 rounded">+ Gorivo</button>
                      {isAdmin && <button onClick={() => openServis(v)} className="text-xs font-medium bg-white text-amber-700 border border-slate-200 py-2 rounded">+ Servis</button>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {isAdmin && activeTab === 'primopredaje' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b"><tr><th className="p-3">Kombi</th><th className="p-3">Vozač</th><th className="p-3">Preuzeto</th><th className="p-3">Početni KM</th><th className="p-3">Završni KM</th><th className="p-3">Napomena</th></tr></thead>
              <tbody className="divide-y">
                {zaduzenja.map(z => (
                  <tr key={z.id}><td className="p-3 font-mono font-bold">{getVoziloReg(z.vozilo_id)}</td><td className="p-3 text-blue-700">{getRadnikName(z.radnik_id)}</td><td className="p-3">{new Date(z.datum_preuzimanja).toLocaleDateString('hr-HR')}</td><td className="p-3">{z.pocetni_km}</td><td className="p-3">{z.zavrsni_km || 'U vožnji'}</td><td className="p-3">{z.napomena || '-'}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {isAdmin && activeTab === 'gorivo' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <div className="p-3 border-b flex justify-between items-center">
              <span className="font-bold text-slate-700 text-sm">Točenja goriva ({gorivo.length})</span>
              <button onClick={() => openGorivo()} className="bg-emerald-600 text-white px-3 py-1.5 rounded text-sm">+ Upiši gorivo</button>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b">
                <tr><th className="p-3">Datum</th><th className="p-3">Kombi</th><th className="p-3">Vozač</th><th className="p-3">KM</th><th className="p-3">Litara</th><th className="p-3">Iznos</th><th className="p-3 text-right">Uredi</th></tr>
              </thead>
              <tbody className="divide-y">
                {gorivo.map(g => (
                  <tr key={g.id}>
                    <td className="p-3">{new Date(g.datum).toLocaleDateString('hr-HR')}</td>
                    <td className="p-3 font-mono font-bold">{getVoziloReg(g.vozilo_id)}</td>
                    <td className="p-3">{getRadnikName(g.radnik_id)}</td>
                    <td className="p-3 font-mono">{g.kilometraza}</td>
                    <td className="p-3">{Number(g.litara).toFixed(2)} L</td>
                    <td className="p-3 font-bold">{Number(g.iznos_eur).toFixed(2)} €</td>
                    <td className="p-3 text-right">
                      <button onClick={() => openUrediGorivo(g)} title="Uredi gorivo" className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg">
                        <Pencil className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {isAdmin && activeTab === 'servisi' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <div className="p-3 border-b flex justify-end"><button onClick={() => openServis()} className="bg-amber-600 text-white px-3 py-1.5 rounded text-sm">+ Novi servis</button></div>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b"><tr><th className="p-3">Datum</th><th className="p-3">Kombi</th><th className="p-3">Vrsta</th><th className="p-3">KM</th><th className="p-3">Opis</th><th className="p-3">Trošak</th></tr></thead>
              <tbody className="divide-y">
                {servisi.map(s => (
                  <tr key={s.id}><td className="p-3">{new Date(s.datum).toLocaleDateString('hr-HR')}</td><td className="p-3 font-mono font-bold">{getVoziloReg(s.vozilo_id)}</td><td className="p-3">{s.tip_servisa}</td><td className="p-3">{s.kilometraza}</td><td className="p-3">{s.opis}</td><td className="p-3 font-bold">{Number(s.trosak_eur).toFixed(2)} €</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {isAdmin && activeTab === 'radnici' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <div className="p-3 border-b flex justify-between items-center">
              <span className="font-bold text-slate-700 text-sm">Popis vozača ({radnici.length})</span>
              <button onClick={() => setModal('noviRadnik')} className="bg-slate-900 text-white px-3 py-1.5 rounded text-sm">+ Dodaj radnika</button>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b">
                <tr><th className="p-3">Ime i prezime</th><th className="p-3">Mobitel</th><th className="p-3">Kategorija</th><th className="p-3 text-right">Uredi</th></tr>
              </thead>
              <tbody className="divide-y">
                {radnici.map(r => (
                  <tr key={r.id}>
                    <td className="p-3 font-bold">{r.ime_prezime}</td>
                    <td className="p-3">{r.mobitel || '-'}</td>
                    <td className="p-3">{r.kategorija}</td>
                    <td className="p-3 text-right">
                      <button onClick={() => openUrediRadnika(r)} title="Uredi radnika" className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg">
                        <Pencil className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg">
                {modal === 'pin' && 'Prijava voditelja (PIN)'}
                {modal === 'promjenaPin' && 'Promjena PIN-a'}
                {modal === 'primopredaja' && 'Primopredaja kombija'}
                {modal === 'gorivo' && 'Unos goriva'}
                {modal === 'urediGorivo' && 'Uredi unos goriva'}
                {modal === 'servis' && 'Unos servisa'}
                {modal === 'novoVozilo' && 'Dodaj novi kombi'}
                {modal === 'urediVozilo' && 'Uredi kombi'}
                {modal === 'noviRadnik' && 'Dodaj radnika'}
                {modal === 'urediRadnika' && 'Uredi podatke radnika'}
              </h3>
              <button onClick={() => setModal(null)}><X className="w-5 h-5" /></button>
            </div>

            {modal === 'pin' && (
              <form onSubmit={handlePinSubmit} className="space-y-4">
                <input type="password" inputMode="numeric" autoFocus required placeholder="Unesi PIN (1234)" value={pinInput} onChange={e => setPinInput(e.target.value)} className="w-full border rounded-lg p-3 text-center text-2xl font-mono" />
                <button type="submit" className="w-full bg-slate-900 text-white py-2.5 rounded-lg font-semibold">Otključaj</button>
              </form>
            )}

            {modal === 'promjenaPin' && (
              <form onSubmit={handleChangePin} className="space-y-4">
                <input type="password" inputMode="numeric" autoFocus required placeholder="Novi PIN (min. 4 znamenke)" value={newPinInput} onChange={e => setNewPinInput(e.target.value)} className="w-full border rounded-lg p-3 text-center text-2xl font-mono" />
                <button type="submit" className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-semibold">Spremi novi PIN</button>
              </form>
            )}

            {modal === 'primopredaja' && (
              <form onSubmit={handleSavePrimopredaja} className="space-y-3">
                <select required value={formPrimopredaja.vozilo_id} onChange={e => { const v = vozila.find(x => x.id === e.target.value); setFormPrimopredaja({ ...formPrimopredaja, vozilo_id: e.target.value, km: v ? v.trenutni_km : '' }); }} className="w-full border rounded-lg p-2.5 text-sm">
                  {vozila.map(v => <option key={v.id} value={v.id}>{v.registracija} - {v.model}</option>)}
                </select>
                <select value={formPrimopredaja.radnik_id} onChange={e => setFormPrimopredaja({ ...formPrimopredaja, radnik_id: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm">
                  <option value="">-- Vrati vozilo (Slobodno) --</option>
                  {radnici.map(r => <option key={r.id} value={r.id}>{r.ime_prezime}</option>)}
                </select>
                <input type="number" required placeholder="Trenutni KM" value={formPrimopredaja.km} onChange={e => setFormPrimopredaja({ ...formPrimopredaja, km: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm font-mono" />
                <input type="text" placeholder="Napomena" value={formPrimopredaja.napomena} onChange={e => setFormPrimopredaja({ ...formPrimopredaja, napomena: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                <button type="submit" className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-semibold text-sm">Spremi primopredaju</button>
              </form>
            )}

            {modal === 'gorivo' && (
              <form onSubmit={handleSaveGorivo} className="space-y-3">
                <select required value={formGorivo.vozilo_id} onChange={e => { const v = vozila.find(x => x.id === e.target.value); setFormGorivo({ ...formGorivo, vozilo_id: e.target.value, kilometraza: v ? v.trenutni_km : '', radnik_id: v?.trenutni_vozac_id || '' }); }} className="w-full border rounded-lg p-2.5 text-sm">
                  {vozila.map(v => <option key={v.id} value={v.id}>{v.registracija} - {v.model}</option>)}
                </select>
                <select value={formGorivo.radnik_id} onChange={e => setFormGorivo({ ...formGorivo, radnik_id: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm">
                  <option value="">Odaberi vozača</option>
                  {radnici.map(r => <option key={r.id} value={r.id}>{r.ime_prezime}</option>)}
                </select>
                <input type="number" required placeholder="Kilometraža" value={formGorivo.kilometraza} onChange={e => setFormGorivo({ ...formGorivo, kilometraza: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm font-mono" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="0.01" required placeholder="Litara (L)" value={formGorivo.litara} onChange={e => setFormGorivo({ ...formGorivo, litara: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                  <input type="number" step="0.01" required placeholder="Iznos (EUR)" value={formGorivo.iznos_eur} onChange={e => setFormGorivo({ ...formGorivo, iznos_eur: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                </div>
                <button type="submit" className="w-full bg-emerald-600 text-white py-2.5 rounded-lg font-semibold text-sm">Spremi gorivo</button>
              </form>
            )}

            {modal === 'urediGorivo' && (
              <form onSubmit={handleUpdateGorivo} className="space-y-3">
                <select required value={formUrediGorivo.vozilo_id} onChange={e => setFormUrediGorivo({ ...formUrediGorivo, vozilo_id: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm">
                  {vozila.map(v => <option key={v.id} value={v.id}>{v.registracija} - {v.model}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" required value={formUrediGorivo.datum} onChange={e => setFormUrediGorivo({ ...formUrediGorivo, datum: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                  <select value={formUrediGorivo.radnik_id} onChange={e => setFormUrediGorivo({ ...formUrediGorivo, radnik_id: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm">
                    <option value="">Bez vozača</option>
                    {radnici.map(r => <option key={r.id} value={r.id}>{r.ime_prezime}</option>)}
                  </select>
                </div>
                <input type="number" required placeholder="Kilometraža" value={formUrediGorivo.kilometraza} onChange={e => setFormUrediGorivo({ ...formUrediGorivo, kilometraza: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm font-mono" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="0.01" required placeholder="Litara (L)" value={formUrediGorivo.litara} onChange={e => setFormUrediGorivo({ ...formUrediGorivo, litara: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                  <input type="number" step="0.01" required placeholder="Iznos (EUR)" value={formUrediGorivo.iznos_eur} onChange={e => setFormUrediGorivo({ ...formUrediGorivo, iznos_eur: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="submit" className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg font-semibold text-sm">Spremi promjene</button>
                  <button type="button" onClick={handleDeleteGorivo} title="Obriši unos" className="bg-red-50 text-red-600 border border-red-200 px-3.5 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                </div>
              </form>
            )}

            {modal === 'servis' && (
              <form onSubmit={handleSaveServis} className="space-y-3">
                <select required value={formServis.vozilo_id} onChange={e => setFormServis({ ...formServis, vozilo_id: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm">
                  {vozila.map(v => <option key={v.id} value={v.id}>{v.registracija} - {v.model}</option>)}
                </select>
                <select value={formServis.tip_servisa} onChange={e => setFormServis({ ...formServis, tip_servisa: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm">
                  <option>Mali servis</option><option>Veliki servis</option><option>Tehnički i registracija</option><option>Gume</option><option>Kvar</option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" required placeholder="Kilometraža" value={formServis.kilometraza} onChange={e => setFormServis({ ...formServis, kilometraza: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                  <input type="number" step="0.01" required placeholder="Trošak (EUR)" value={formServis.trosak_eur} onChange={e => setFormServis({ ...formServis, trosak_eur: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                </div>
                <input type="text" placeholder="Opis radova" value={formServis.opis} onChange={e => setFormServis({ ...formServis, opis: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" placeholder="Novi servis (KM)" value={formServis.novi_iduci_servis_km} onChange={e => setFormServis({ ...formServis, novi_iduci_servis_km: e.target.value })} className="w-full border rounded-lg p-2 text-xs" />
                  <input type="date" value={formServis.novi_istek_reg} onChange={e => setFormServis({ ...formServis, novi_istek_reg: e.target.value })} className="w-full border rounded-lg p-2 text-xs" />
                </div>
<button type="submit" className="w-full bg-amber-600 text-white py-2.5 rounded-lg font-semibold text-sm">Spremi servis</button>
              </form>
            )}

            {modal === 'novoVozilo' && (
              <form onSubmit={handleSaveVozilo} className="space-y-3">
                <input type="text" required placeholder="Registracija (npr. KC-915-GS)" value={formVozilo.registracija} onChange={e => setFormVozilo({ ...formVozilo, registracija: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm font-mono uppercase" />
                <input type="text" required placeholder="Marka i model" value={formVozilo.model} onChange={e => setFormVozilo({ ...formVozilo, model: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" required placeholder="Trenutni KM" value={formVozilo.trenutni_km} onChange={e => setFormVozilo({ ...formVozilo, trenutni_km: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                  <input type="number" required placeholder="Idući servis KM" value={formVozilo.iduci_servis_km} onChange={e => setFormVozilo({ ...formVozilo, iduci_servis_km: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                </div>
                <input type="date" required value={formVozilo.istek_registracije} onChange={e => setFormVozilo({ ...formVozilo, istek_registracije: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                <button type="submit" className="w-full bg-slate-900 text-white py-2.5 rounded-lg font-semibold text-sm">Dodaj kombi</button>
              </form>
            )}

            {modal === 'urediVozilo' && (
              <form onSubmit={handleUpdateVozilo} className="space-y-3">
                <input type="text" required value={formUrediVozilo.registracija} onChange={e => setFormUrediVozilo({ ...formUrediVozilo, registracija: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm font-mono uppercase" />
                <input type="text" required value={formUrediVozilo.model} onChange={e => setFormUrediVozilo({ ...formUrediVozilo, model: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" required value={formUrediVozilo.trenutni_km} onChange={e => setFormUrediVozilo({ ...formUrediVozilo, trenutni_km: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                  <input type="number" required value={formUrediVozilo.iduci_servis_km} onChange={e => setFormUrediVozilo({ ...formUrediVozilo, iduci_servis_km: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                </div>
                <input type="date" required value={formUrediVozilo.istek_registracije} onChange={e => setFormUrediVozilo({ ...formUrediVozilo, istek_registracije: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                <div className="flex gap-2 pt-2">
                  <button type="submit" className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg font-semibold text-sm">Spremi promjene</button>
                  <button type="button" onClick={handleDeleteVozilo} className="bg-red-50 text-red-600 border border-red-200 px-3.5 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                </div>
              </form>
            )}

            {modal === 'noviRadnik' && (
              <form onSubmit={handleSaveRadnik} className="space-y-3">
                <input type="text" required placeholder="Ime i prezime" value={formRadnik.ime_prezime} onChange={e => setFormRadnik({ ...formRadnik, ime_prezime: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                <input type="text" placeholder="Mobitel" value={formRadnik.mobitel} onChange={e => setFormRadnik({ ...formRadnik, mobitel: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                <select value={formRadnik.kategorija} onChange={e => setFormRadnik({ ...formRadnik, kategorija: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm">
                  <option>B</option><option>B + E</option><option>C1</option><option>C</option>
                </select>
                <button type="submit" className="w-full bg-slate-900 text-white py-2.5 rounded-lg font-semibold text-sm">Spremi radnika</button>
              </form>
            )}

            {modal === 'urediRadnika' && (
              <form onSubmit={handleUpdateRadnik} className="space-y-3">
                <input type="text" required placeholder="Ime i prezime" value={formUrediRadnik.ime_prezime} onChange={e => setFormUrediRadnik({ ...formUrediRadnik, ime_prezime: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                <input type="text" placeholder="Mobitel" value={formUrediRadnik.mobitel} onChange={e => setFormUrediRadnik({ ...formUrediRadnik, mobitel: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm" />
                <select value={formUrediRadnik.kategorija} onChange={e => setFormUrediRadnik({ ...formUrediRadnik, kategorija: e.target.value })} className="w-full border rounded-lg p-2.5 text-sm">
                  <option>B</option><option>B + E</option><option>C1</option><option>C</option>
                </select>
                <div className="flex gap-2 pt-2">
                  <button type="submit" className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg font-semibold text-sm">Spremi promjene</button>
                  <button type="button" onClick={handleDeleteRadnik} title="Obriši radnika" className="bg-red-50 text-red-600 border border-red-200 px-3.5 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
