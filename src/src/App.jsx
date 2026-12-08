import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Truck, Users, Fuel, Wrench, AlertTriangle, CheckCircle2,
  Plus, ArrowRightLeft, Download, Search, RefreshCw, X, Pencil, Trash2, Lock, Unlock, KeyRound
} from 'lucide-react';

// POVEZIVANJE NA TVOJU SUPABASE BAZU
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

  // PIN zaštita za voditelja (zadani PIN je 1234)
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminPin, setAdminPin] = useState(() => localStorage.getItem('kombiflota_pin') || '1234');
  const [pinInput, setPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');

  // Modali
  const [modal, setModal] = useState(null);

  // Forme
  const [formPrimopredaja, setFormPrimopredaja] = useState({ vozilo_id: '', radnik_id: '', km: '', napomena: '' });
  const [formGorivo, setFormGorivo] = useState({ vozilo_id: '', radnik_id: '', datum: new Date().toISOString().split('T')[0], litara: '', iznos_eur: '', kilometraza: '' });
  const [formServis, setFormServis] = useState({ vozilo_id: '', datum: new Date().toISOString().split('T')[0], tip_servisa: 'Mali servis', opis: '', trosak_eur: '', kilometraza: '', novi_iduci_servis_km: '', novi_istek_reg: '' });
  const [formVozilo, setFormVozilo] = useState({ registracija: '', model: '', trenutni_km: '', istek_registracije: '', iduci_servis_km: '' });
  const [formUrediVozilo, setFormUrediVozilo] = useState({ id: '', registracija: '', model: '', trenutni_km: '', istek_registracije: '', iduci_servis_km: '' });
  const [formRadnik, setFormRadnik] = useState({ ime_prezime: '', mobitel: '', kategorija: 'B' });

  // Učitavanje svih podataka iz Supabase baze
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
      console.error('Greška pri dohvaćanju podataka:', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Pomoćne funkcije
  const getRadnikName = (id) => radnici.find(r => r.id === id)?.ime_prezime || 'Slobodno vozilo';
  const getVoziloReg = (id) => vozila.find(v => v.id === id)?.registracija || 'Nepoznato';

  const getStatusUpozorenja = (v) => {
    const danas = new Date();
    const regDate = new Date(v.istek_registracije);
    const danaDoReg = Math.ceil((regDate - danas) / (1000 * 60 * 60 * 24));
    const kmDoServisa = v.iduci_servis_km - v.trenutni_km;

    if (danaDoReg < 0 || kmDoServisa <= 0) {
      return { level: 'crveno', tekst: danaDoReg < 0 ? 'Istekla registracija!' : 'Prekoračen servis!', danaDoReg, kmDoServisa };
    }
    if (danaDoReg <= 30 || kmDoServisa <= 1500) {
      return { level: 'zuto', tekst: danaDoReg <= 30 ? `Reg. za ${danaDoReg} dana` : `Servis za ${kmDoServisa} km`, danaDoReg, kmDoServisa };
    }
    return { level: 'zeleno', tekst: 'Ispravno', danaDoReg, kmDoServisa };
  };

  // Izračun potrošnje po vozilu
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

  // PIN provjera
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
    if (newPinInput.length < 4) {
      alert('PIN mora imati najmanje 4 znamenke.');
      return;
    }
    localStorage.setItem('kombiflota_pin', newPinInput);
    setAdminPin(newPinInput);
    setNewPinInput('');
    setModal(null);
    alert('Novi PIN je uspješno spremljen na ovom uređaju!');
  };

  const handleLockAdmin = () => {
    setIsAdmin(false);
    setActiveTab('dashboard');
  };

  // Otvaranje modala s predodabranim vozilom
  const openPrimopredaja = (v = null) => {
    const targetV = v || vozila[0];
    setFormPrimopredaja({
      vozilo_id: targetV?.id || '',
      radnik_id: '',
      km: targetV?.trenutni_km || '',
      napomena: ''
    });
    setModal('primopredaja');
  };

  const openGorivo = (v = null) => {
    const targetV = v || vozila[0];
    setFormGorivo({
      vozilo_id: targetV?.id || '',
      radnik_id: targetV?.trenutni_vozac_id || '',
      datum: new Date().toISOString().split('T')[0],
      litara: '',
      iznos_eur: '',
      kilometraza: targetV?.trenutni_km || ''
    });
    setModal('gorivo');
  };

  const openServis = (v = null) => {
    const targetV = v || vozila[0];
    setFormServis({
      vozilo_id: targetV?.id || '',
      datum: new Date().toISOString().split('T')[0],
      tip_servisa: 'Mali servis',
      opis: '',
      trosak_eur: '',
      kilometraza: targetV?.trenutni_km || '',
      novi_iduci_servis_km: targetV ? Number(targetV.trenutni_km) + 15000 : '',
      novi_istek_reg: ''
    });
    setModal('servis');
  };

  const openUrediVozilo = (v) => {
    setFormUrediVozilo({
      id: v.id,
      registracija: v.registracija,
      model: v.model,
      trenutni_km: v.trenutni_km,
      istek_registracije: v.istek_registracije,
      iduci_servis_km: v.iduci_servis_km
    });
    setModal('urediVozilo');
  };

  // Spremanje primopredaje
  const handleSavePrimopredaja = async (e) => {
    e.preventDefault();
    const vozilo = vozila.find(v => v.id === formPrimopredaja.vozilo_id);
    if (!vozilo) return;
    const noviKm = Number(formPrimopredaja.km);
    if (noviKm < vozilo.trenutni_km) {
      alert(`Greška: Novi kilometri (${noviKm}) ne mogu biti manji od trenutnih (${vozilo.trenutni_km} km)!`);
      return;
    }

    const aktivno = zaduzenja.find(z => z.vozilo_id === vozilo.id && !z.datum_vracanja);
    if (aktivno) {
      await supabase.from('zaduzenja').update({
        datum_vracanja: new Date().toISOString(),
        zavrsni_km: noviKm
      }).eq('id', aktivno.id);
    }

    if (formPrimopredaja.radnik_id) {
      await supabase.from('zaduzenja').insert([{
        vozilo_id: vozilo.id,
        radnik_id: formPrimopredaja.radnik_id,
        pocetni_km: noviKm,
        napomena: formPrimopredaja.napomena
      }]);
    }

    await supabase.from('vozila').update({
      trenutni_km: noviKm,
      trenutni_vozac_id: formPrimopredaja.radnik_id || null
    }).eq('id', vozilo.id);

    setModal(null);
    fetchAllData();
  };

  // Spremanje goriva
  const handleSaveGorivo = async (e) => {
    e.preventDefault();
    const vozilo = vozila.find(v => v.id === formGorivo.vozilo_id);
    const km = Number(formGorivo.kilometraza);
    if (vozilo && km < vozilo.trenutni_km) {
      alert(`Greška: Kilometraža kod točenja (${km}) ne može biti manja od trenutne (${vozilo.trenutni_km} km)!`);
      return;
    }

    await supabase.from('gorivo').insert([{
      vozilo_id: formGorivo.vozilo_id,
      radnik_id: formGorivo.radnik_id || null,
      datum: formGorivo.datum,
      litara: Number(formGorivo.litara),
      iznos_eur: Number(formGorivo.iznos_eur),
      kilometraza: km
    }]);

    if (vozilo && km > vozilo.trenutni_km) {
      await supabase.from('vozila').update({ trenutni_km: km }).eq('id', vozilo.id);
    }

    setModal(null);
    fetchAllData();
  };

  // Spremanje servisa
  const handleSaveServis = async (e) => {
    e.preventDefault();
    const vozilo = vozila.find(v => v.id === formServis.vozilo_id);
    const km = Number(formServis.kilometraza);

    await supabase.from('servisi').insert([{
      vozilo_id: formServis.vozilo_id,
      datum: formServis.datum,
      tip_servisa: formServis.tip_servisa,
      opis: formServis.opis,
      trosak_eur: Number(formServis.trosak_eur),
      kilometraza: km
    }]);

    const updates = {};
    if (vozilo && km > vozilo.trenutni_km) updates.trenutni_km = km;
    if (formServis.novi_iduci_servis_km) updates.iduci_servis_km = Number(formServis.novi_iduci_servis_km);
    if (formServis.novi_istek_reg) updates.istek_registracije = formServis.novi_istek_reg;

    if (Object.keys(updates).length > 0) {
      await supabase.from('vozila').update(updates).eq('id', formServis.vozilo_id);
    }

    setModal(null);
    fetchAllData();
  };

  // Dodavanje novog vozila
  const handleSaveVozilo = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('vozila').insert([{
      registracija: formVozilo.registracija.toUpperCase(),
      model: formVozilo.model,
      trenutni_km: Number(formVozilo.trenutni_km),
      istek_registracije: formVozilo.istek_registracije,
      iduci_servis_km: Number(formVozilo.iduci_servis_km)
    }]);
    if (error) {
      alert('Greška pri spremanju vozila: ' + error.message);
      return;
    }
    setFormVozilo({ registracija: '', model: '', trenutni_km: '', istek_registracije: '', iduci_servis_km: '' });
    setModal(null);
    fetchAllData();
  };

  // Spremanje izmjena postojećeg vozila
  const handleUpdateVozilo = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('vozila').update({
      registracija: formUrediVozilo.registracija.toUpperCase(),
      model: formUrediVozilo.model,
      trenutni_km: Number(formUrediVozilo.trenutni_km),
      istek_registracije: formUrediVozilo.istek_registracije,
      iduci_servis_km: Number(formUrediVozilo.iduci_servis_km)
    }).eq('id', formUrediVozilo.id);

    if (error) {
      alert('Greška pri ažuriranju vozila: ' + error.message);
      return;
    }
    setModal(null);
    fetchAllData();
  };

  // Brisanje vozila
  const handleDeleteVozilo = async () => {
    if (!window.confirm(`Jesi li siguran da želiš trajno obrisati kombi ${formUrediVozilo.registracija} i sve njegove zapise?`)) {
      return;
    }
    const { error } = await supabase.from('vozila').delete().eq('id', formUrediVozilo.id);
    if (error) {
      alert('Greška pri brisanju: ' + error.message);
      return;
    }
    setModal(null);
    fetchAllData();
  };

  // Dodavanje novog radnika
  const handleSaveRadnik = async (e) => {
    e.preventDefault();
    await supabase.from('radnici').insert([{
      ime_prezime: formRadnik.ime_prezime,
      mobitel: formRadnik.mobitel,
      kategorija: formRadnik.kategorija
    }]);
    setFormRadnik({ ime_prezime: '', mobitel: '', kategorija: 'B' });
    setModal(null);
    fetchAllData();
  };

  // Izvoz CSV izvještaja
  const exportCSV = () => {
    const headers = ['Registracija', 'Model', 'Trenutni Vozač', 'Trenutni KM', 'Istek Registracije', 'Idući Servis KM', 'Ukupno Gorivo (EUR)', 'Ukupno Servisi (EUR)', 'Prosječna potrošnja (L/100km)'];
    const rows = vozila.map(v => {
      const trosakGoriva = gorivo.filter(g => g.vozilo_id === v.id).reduce((s, g) => s + Number(g.iznos_eur), 0);
      const trosakServisa = servisi.filter(s => s.vozilo_id === v.id).reduce((s, x) => s + Number(x.trosak_eur), 0);
      return [
        v.registracija,
        v.model,
        getRadnikName(v.trenutni_vozac_id),
        v.trenutni_km,
        v.istek_registracije,
        v.iduci_servis_km,
        trosakGoriva.toFixed(2),
        trosakServisa.toFixed(2),
        izracunPotrosnje[v.id] || 'N/A'
      ].join(';');
    });
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(';'), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `KombiFlota_Izvjestaj_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
            <div className="bg-blue-600 p-2 rounded-lg">
              <Truck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">KombiFlota Pro</h1>
              <p className="text-xs text-slate-400">
                {isAdmin ? 'Način rada: Voditelj (Otključano)' : `Način rada: Vozač • ${vozila.length} vozila`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={() => openPrimopredaja()} className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition">
              <ArrowRightLeft className="w-4 h-4" /> Primopredaja
            </button>
            <button onClick={() => openGorivo()} className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition">
              <Fuel className="w-4 h-4" /> Upiši gorivo
            </button>

            {!isAdmin ? (
              <button
                onClick={() => { setPinInput(''); setModal('pin'); }}
                className="bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition"
              >
                <Lock className="w-4 h-4" /> Voditelj
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => { setNewPinInput(''); setModal('promjenaPin'); }}
                  title="Promijeni PIN"
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-2 rounded-lg transition"
                >
                  <KeyRound className="w-4 h-4" />
                </button>
                <button
                  onClick={handleLockAdmin}
                  className="bg-amber-600 hover:bg-amber-500 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition"
                >
                  <Unlock className="w-4 h-4" /> Zaključaj
                </button>
              </div>
            )}

            <button onClick={fetchAllData} title="Osvježi podatke" className="bg-slate-800 hover:bg-slate-700 p-2 rounded-lg text-slate-300 transition">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Navigacija - samo za Voditelja (Vozač vidi samo pregled flote) */}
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
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition ${
                    activeTab === tab.id ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {loading && vozila.length === 0 ? (
          <div className="text-center py-20 text-slate-500">Spajanje na Supabase bazu podataka...</div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                {/* Financijske i statusne kartice - samo za Voditelja */}
                {isAdmin && (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                      <div className="text-slate-500 text-xs font-medium uppercase">Aktivna vozila</div>
                      <div className="text-2xl font-bold text-slate-900 mt-1">{vozila.length}</div>
                      <div className="text-xs text-slate-500 mt-1">Zaduženo: {vozila.filter(v => v.trenutni_vozac_id).length}</div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                      <div className="text-slate-500 text-xs font-medium uppercase">Upozorenja (Reg/Servis)</div>
                      <div className={`text-2xl font-bold mt-1 ${upozorenjaCount > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{upozorenjaCount}</div>
                      <div className="text-xs text-slate-500 mt-1">Zahtijeva pažnju</div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                      <div className="text-slate-500 text-xs font-medium uppercase">Trošak goriva (ukupno)</div>
                      <div className="text-2xl font-bold text-slate-900 mt-1">{ukupnoGorivoEur.toFixed(2)} €</div>
                      <div className="text-xs text-slate-500 mt-1">{gorivo.length} točenja</div>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                      <div className="text-slate-500 text-xs font-medium uppercase">Trošak servisa</div>
                      <div className="text-2xl font-bold text-slate-900 mt-1">{ukupnoServisiEur.toFixed(2)} €</div>
                      <div className="text-xs text-slate-500 mt-1">{servisi.length} zapisa</div>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[240px] max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      placeholder="Pretraži registraciju, model ili vozača..."
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  {isAdmin && (
                    <div className="flex gap-2">
                      <button onClick={() => setModal('novoVozilo')} className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5">
                        <Plus className="w-4 h-4" /> Dodaj kombi
                      </button>
                      <button onClick={exportCSV} className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5">
                        <Download className="w-4 h-4" /> Izvoz CSV
                      </button>
                    </div>
                  )}
                </div>

                {vozila.length === 0 ? (
                  <div className="bg-white border-2 border-dashed border-slate-300 rounded-xl p-12 text-center">
                    <Truck className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                    <h3 className="text-lg font-bold text-slate-800">Nema unesenih vozila</h3>
                    <p className="text-slate-500 text-sm max-w-md mx-auto mt-1 mb-5">
                      {isAdmin ? 'Klikni na gumb ispod kako bi unio svoje kombije i popis vozača.' : 'Voditelj još nije unio vozila u sustav.'}
                    </p>
                    {isAdmin && (
                      <div className="flex justify-center gap-3">
                        <button onClick={() => setModal('novoVozilo')} className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium">
                          + Dodaj prvi kombi
                        </button>
                        <button onClick={() => setModal('noviRadnik')} className="bg-slate-800 text-white px-5 py-2.5 rounded-lg text-sm font-medium">
                          + Dodaj radnika
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filtriranaVozila.map(v => {
                      const status = getStatusUpozorenja(v);
                      const potrosnja = izracunPotrosnje[v.id];
                      return (
                        <div key={v.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
                          <div className="p-5">
                            <div className="flex justify-between items-start gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="inline-block bg-slate-900 text-white font-mono font-bold text-sm px-2.5 py-1 rounded">
                                    {v.registracija}
                                  </span>
                                  {isAdmin && (
                                    <button
                                      onClick={() => openUrediVozilo(v)}
                                      title="Uredi podatke kombija"
                                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                                <h3 className="font-bold text-slate-800 mt-2">{v.model}</h3>
                              </div>
                              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 ${
                                status.level === 'crveno' ? 'bg-red-100 text-red-700' :
                                status.level === 'zuto' ? 'bg-amber-100 text-amber-800' :
                                'bg-emerald-100 text-emerald-700'
                              }`}>
                                {status.level === 'zeleno' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                                {status.tekst}
                              </span>
                            </div>

                            <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-slate-500">Zaduženi vozač:</span>
                                <span className={`font-semibold ${v.trenutni_vozac_id ? 'text-blue-700' : 'text-slate-400'}`}>
                                  {getRadnikName(v.trenutni_vozac_id)}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-500">Trenutni kilometri:</span>
                                <span className="font-mono font-semibold text-slate-900">{v.trenutni_km.toLocaleString('hr-HR')} km</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-500">Registracija vrijedi do:</span>
                                <span className="font-medium text-slate-700">{new Date(v.istek_registracije).toLocaleDateString('hr-HR')}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-500">Idući servis na:</span>
                                <span className="font-medium text-slate-700">{v.iduci_servis_km.toLocaleString('hr-HR')} km</span>
                              </div>
                              {isAdmin && (
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Prosječna potrošnja:</span>
                                  <span className="font-semibold text-slate-800">{potrosnja ? `${potrosnja} L/100km` : 'Premalo unosa'}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className={`bg-slate-50 px-4 py-3 border-t border-slate-100 grid ${isAdmin ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
                            <button onClick={() => openPrimopredaja(v)} className="text-xs font-medium bg-white hover:bg-blue-50 text-blue-700 border border-slate-200 py-2 rounded text-center">
                              Vozač
                            </button>
                            <button onClick={() => openGorivo(v)} className="text-xs font-medium bg-white hover:bg-emerald-50 text-emerald-700 border border-slate-200 py-2 rounded text-center">
                              + Gorivo
                            </button>
                            {isAdmin && (
                              <button onClick={() => openServis(v)} className="text-xs font-medium bg-white hover:bg-amber-50 text-amber-700 border border-slate-200 py-2 rounded text-center">
                                + Servis
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {isAdmin && activeTab === 'primopredaje' && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex justify-between items-center">
                  <h2 className="font-bold text-slate-800">Evidencija zaduženja i primopredaja</h2>
                  <button onClick={() => openPrimopredaja()} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium">+ Nova primopredaja</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Kombi</th>
                        <th className="py-3 px-4">Vozač</th>
                        <th className="py-3 px-4">Preuzeto</th>
                        <th className="py-3 px-4">Početni KM</th>
                        <th className="py-3 px-4">Vraćeno</th>
                        <th className="py-3 px-4">Završni KM</th>
                        <th className="py-3 px-4">Prijeđeno</th>
                        <th className="py-3 px-4">Napomena</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {zaduzenja.map(z => (
                        <tr key={z.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono font-bold">{getVoziloReg(z.vozilo_id)}</td>
                          <td className="py-3 px-4 font-medium text-blue-700">{getRadnikName(z.radnik_id)}</td>
                          <td className="py-3 px-4 text-slate-600">{new Date(z.datum_preuzimanja).toLocaleString('hr-HR', { dateStyle: 'short', timeStyle: 'short' })}</td>
                          <td className="py-3 px-4 font-mono">{z.pocetni_km.toLocaleString('hr-HR')}</td>
                          <td className="py-3 px-4 text-slate-600">
                            {z.datum_vracanja ? new Date(z.datum_vracanja).toLocaleString('hr-HR', { dateStyle: 'short', timeStyle: 'short' }) : <span className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full font-medium">U vožnji</span>}
                          </td>
                          <td className="py-3 px-4 font-mono">{z.zavrsni_km ? z.zavrsni_km.toLocaleString('hr-HR') : '-'}</td>
                          <td className="py-3 px-4 font-semibold">{z.zavrsni_km ? `${(z.zavrsni_km - z.pocetni_km).toLocaleString('hr-HR')} km` : '-'}</td>
                          <td className="py-3 px-4 text-slate-500">{z.napomena || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {isAdmin && activeTab === 'gorivo' && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex justify-between items-center">
                  <h2 className="font-bold text-slate-800">Evidencija točenja goriva</h2>
                  <button onClick={() => openGorivo()} className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium">+ Upiši gorivo</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Datum</th>
                        <th className="py-3 px-4">Kombi</th>
                        <th className="py-3 px-4">Vozač</th>
                        <th className="py-3 px-4">Kilometraža</th>
                        <th className="py-3 px-4">Litara</th>
                        <th className="py-3 px-4">Iznos (EUR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {gorivo.map(g => (
                        <tr key={g.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4">{new Date(g.datum).toLocaleDateString('hr-HR')}</td>
                          <td className="py-3 px-4 font-mono font-bold">{getVoziloReg(g.vozilo_id)}</td>
                          <td className="py-3 px-4">{getRadnikName(g.radnik_id)}</td>
                          <td className="py-3 px-4 font-mono">{g.kilometraza.toLocaleString('hr-HR')} km</td>
                          <td className="py-3 px-4 font-medium">{Number(g.litara).toFixed(2)} L</td>
                          <td className="py-3 px-4 font-bold text-slate-900">{Number(g.iznos_eur).toFixed(2)} €</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {isAdmin && activeTab === 'servisi' && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex justify-between items-center">
                  <h2 className="font-bold text-slate-800">Servisi, popravci i tehnički pregledi</h2>
                  <button onClick={() => openServis()} className="bg-amber-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium">+ Dodaj servis / tehnički</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Datum</th>
                        <th className="py-3 px-4">Kombi</th>
                        <th className="py-3 px-4">Vrsta</th>
                        <th className="py-3 px-4">Kilometraža</th>
                        <th className="py-3 px-4">Opis radova</th>
                        <th className="py-3 px-4">Trošak (EUR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {servisi.map(s => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4">{new Date(s.datum).toLocaleDateString('hr-HR')}</td>
                          <td className="py-3 px-4 font-mono font-bold">{getVoziloReg(s.vozilo_id)}</td>
                          <td className="py-3 px-4 font-medium text-amber-800">{s.tip_servisa}</td>
                          <td className="py-3 px-4 font-mono">{s.kilometraza.toLocaleString('hr-HR')} km</td>
                          <td className="py-3 px-4 text-slate-600">{s.opis || '-'}</td>
                          <td className="py-3 px-4 font-bold">{Number(s.trosak_eur).toFixed(2)} €</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {isAdmin && activeTab === 'radnici' && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex justify-between items-center">
                  <h2 className="font-bold text-slate-800">Popis vozača ({radnici.length})</h2>
                  <button onClick={() => setModal('noviRadnik')} className="bg-slate-900 text-white px-3 py-1.5 rounded-lg text-sm font-medium">+ Dodaj radnika</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Ime i prezime</th>
                        <th className="py-3 px-4">Mobitel</th>
                        <th className="py-3 px-4">Kategorija</th>
                        <th className="py-3 px-4">Trenutno zaduženi kombi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {radnici.map(r => {
                        const zaduzeniKombi = vozila.find(v => v.trenutni_vozac_id === r.id);
                        return (
                          <tr key={r.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4 font-bold text-slate-800">{r.ime_prezime}</td>
                            <td className="py-3 px-4 text-slate-600">{r.mobitel || '-'}</td>
                            <td className="py-3 px-4">{r.kategorija}</td>
                            <td className="py-3 px-4">
                              {zaduzeniKombi ? (
                                <span className="bg-blue-100 text-blue-800 font-mono font-bold text-xs px-2.5 py-1 rounded">{zaduzeniKombi.registracija}</span>
                              ) : (
                                <span className="text-slate-400">Nema zadužen kombi</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg text-slate-900">
                {modal === 'pin' && 'Prijava voditelja (PIN)'}
                {modal === 'promjenaPin' && 'Promjena PIN-a voditelja'}
                {modal === 'primopredaja' && 'Primopredaja kombija'}
                {modal === 'gorivo' && 'Unos točenja goriva'}
                {modal === 'servis' && 'Unos servisa / tehničkog'}
                {modal === 'novoVozilo' && 'Dodaj novo kombi vozilo'}
                {modal === 'urediVozilo' && 'Uredi podatke kombija'}
                {modal === 'noviRadnik' && 'Dodaj novog radnika'}
              </h3>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            {modal === 'pin' && (
              <form onSubmit={handlePinSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Unesi PIN za otključavanje opcija voditelja</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    autoFocus
                    required
                    placeholder="••••"
                    value={pinInput}
                    onChange={e => setPinInput(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-3 text-center text-2xl tracking-widest font-mono"
                  />
                </div>
                <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-lg text-sm">
                  Otključaj
                </button>
              </form>
            )}

            {modal === 'promjenaPin' && (
              <form onSubmit={handleChangePin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Novi PIN (najmanje 4 znamenke)</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    autoFocus
                    required
                    placeholder="Npr. 5588"
                    value={newPinInput}
                    onChange={e => setNewPinInput(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-3 text-center text-2xl tracking-widest font-mono"
                  />
                </div>
                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm">
                  Spremi novi PIN
                </button>
              </form>
            )}

            {modal === 'primopredaja' && (
              <form onSubmit={handleSavePrimopredaja} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Odaberi kombi</label>
                  <select required value={formPrimopredaja.vozilo_id} onChange={e => {
                    const v = vozila.find(x => x.id === e.target.value);
                    setFormPrimopredaja({ ...formPrimopredaja, vozilo_id: e.target.value, km: v ? v.trenutni_km : '' });
                  }} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm">
                    {vozila.map(v => <option key={v.id} value={v.id}>{v.registracija} - {v.model}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Novi vozač (ostavi prazno ako se kombi vraća na parking)</label>
                  <select value={formPrimopredaja.radnik_id} onChange={e => setFormPrimopredaja({ ...formPrimopredaja, radnik_id: e.target.value })} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm">
                    <option value="">-- Vrati vozilo (Slobodno) --</option>
                    {radnici.map(r => <option key={r.id} value={r.id}>{r.ime_prezime}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Trenutno stanje kilometara</label>
                  <input type="number" required value={formPrimopredaja.km} onChange={e => setFormPrimopredaja({ ...formPrimopredaja, km: e.target.value })} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Napomena (stanje vozila, oštećenja, gorivo)</label>
                  <input type="text" placeholder="Npr. Pun rezervoar, bez oštećenja" value={formPrimopredaja.napomena} onChange={e => setFormPrimopredaja({ ...formPrimopredaja, napomena: e.target.value })} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm" />
                </div>
                <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm">Spremi primopredaju</button>
              </form>
            )}

            {modal === 'gorivo' && (
              <form onSubmit={handleSaveGorivo} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Kombi</label>
                  <select required value={formGorivo.vozilo_id} onChange={e => {
                    const v = vozila.find(x => x.id === e.target.value);
                    setFormGorivo({ ...formGorivo, vozilo_id: e.target.value, kilometraza: v ? v.trenutni_km : '', radnik_id: v?.trenutni_vozac_id || '' });
                  }} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm">
                    {vozila.map(v => <option key={v.id} value={v.id}>{v.registracija} - {v.model}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Datum</label>
                    <input type="date" required value={formGorivo.datum} onChange={e => setFormGorivo({ ...formGorivo, datum: e.target.value })} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Vozač</label>
                    <select value={formGorivo.radnik_id} onChange={e => setFormGorivo({ ...formGorivo, radnik_id: e.target.value })} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm">
                      <option value="">Odaberi vozača</option>
                      {radnici.map(r => <option key={r.id} value={r.id}>{r.ime_prezime}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Kilometraža kod točenja</label>
                  <input type="number" required value={formGorivo.kilometraza} onChange={e => setFormGorivo({ ...formGorivo, kilometraza: e.target.value })} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-mono" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Litara (L)</label>
                    <input type="number" step="0.01" required placeholder="65.50" value={formGorivo.litara} onChange={e => setFormGorivo({ ...formGorivo, litara: e.target.value })} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Iznos (EUR)</label>
                    <input type="number" step="0.01" required placeholder="98.20" value={formGorivo.iznos_eur} onChange={e => setFormGorivo({ ...formGorivo, iznos_eur: e.target.value })} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm" />
                  </div>
                </div>
                <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-lg text-sm">Spremi račun goriva</button>
              </form>
            )}

            {modal === 'servis' && (
              <form onSubmit={handleSaveServis} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Kombi</label>
                  <select required value={formServis.vozilo_id} onChange={e => setFormServis({ ...formServis, vozilo_id: e.target.value })} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm">
                    {vozila.map(v => <option key={v.id} value={v.id}>{v.registracija} - {v.model}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
