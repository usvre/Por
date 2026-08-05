import React, { useState, useEffect } from 'react';
import { ChecklistItem, EmergencyContact } from '../types';
import {
  Package,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  PhoneCall,
  UserPlus,
  ShieldAlert,
  Award
} from 'lucide-react';

const INITIAL_CHECKLIST: ChecklistItem[] = [
  { id: '1', label: 'Botellas de agua potable (3L por persona mínimo)', category: 'agua_alimentos', completed: true },
  { id: '2', label: 'Alimentos no perecederos (enlatados, barras energéticas)', category: 'agua_alimentos', completed: true },
  { id: '3', label: 'Botiquín de primeros auxilios (gasas, alcohol, vendajes, antisépticos)', category: 'primeros_auxilios', completed: false },
  { id: '4', label: 'Medicamentos recetados de uso continuo (dosis para 7 días)', category: 'primeros_auxilios', completed: false },
  { id: '5', label: 'Copia de documentos clave (Identificación, escrituras, pólizas en bolsa hermética)', category: 'documentos', completed: true },
  { id: '6', label: 'Linterna LED de mano y pilas de repuesto', category: 'herramientas', completed: false },
  { id: '7', label: 'Radio portátil AM/FM de pilas o dinamo', category: 'herramientas', completed: false },
  { id: '8', label: 'Silbato de emergencia (para señalización de rescate)', category: 'herramientas', completed: true },
  { id: '9', label: 'Batería externa cargada (Power Bank) y cables', category: 'herramientas', completed: false },
  { id: '10', label: 'Navaja multiusos o cinta de aislar', category: 'herramientas', completed: false },
  { id: '11', label: 'Gel antibacterial, papel higiénico y toallitas húmedas', category: 'higiene', completed: false },
  { id: '12', label: 'Manta térmica de emergencia o cobija ligera', category: 'higiene', completed: false },
];

const INITIAL_CONTACTS: EmergencyContact[] = [
  { id: '1', name: 'Emergencias Nacionales', phone: '911', relation: 'Servicio Público' },
  { id: '2', name: 'Cruz Roja', phone: '065', relation: 'Atención Médica' },
  { id: '3', name: 'Protección Civil', phone: '55 5683 2222', relation: 'Prevención Desastres' },
];

export const EmergencyKitChecklist: React.FC = () => {
  const [items, setItems] = useState<ChecklistItem[]>(() => {
    const saved = localStorage.getItem('seismic_checklist');
    return saved ? JSON.parse(saved) : INITIAL_CHECKLIST;
  });

  const [contacts, setContacts] = useState<EmergencyContact[]>(() => {
    const saved = localStorage.getItem('seismic_contacts');
    return saved ? JSON.parse(saved) : INITIAL_CONTACTS;
  });

  const [newItemLabel, setNewItemLabel] = useState('');
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');

  useEffect(() => {
    localStorage.setItem('seismic_checklist', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem('seismic_contacts', JSON.stringify(contacts));
  }, [contacts]);

  const toggleItem = (id: string) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, completed: !it.completed } : it))
    );
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemLabel.trim()) return;
    const newItem: ChecklistItem = {
      id: Date.now().toString(),
      label: newItemLabel,
      category: 'herramientas',
      completed: false,
    };
    setItems((prev) => [...prev, newItem]);
    setNewItemLabel('');
  };

  const deleteItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const addContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName.trim() || !newContactPhone.trim()) return;
    const newC: EmergencyContact = {
      id: Date.now().toString(),
      name: newContactName,
      phone: newContactPhone,
      relation: 'Familiar / Personal',
    };
    setContacts((prev) => [...prev, newC]);
    setNewContactName('');
    setNewContactPhone('');
  };

  const deleteContact = (id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const completedCount = items.filter((i) => i.completed).length;
  const progressPercent = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-white">
      
      {/* Main Checklist Column */}
      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-400">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight text-white">
                Mochila de Emergencia (72 Horas)
              </h2>
              <p className="text-xs text-slate-400">
                Checklist interactivo de supervivencia. Guarda tu avance automáticamente.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400">Progreso:</span>
            <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              {progressPercent}% Preparado ({completedCount}/{items.length})
            </span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Add Item Form */}
        <form onSubmit={addItem} className="flex gap-2">
          <input
            type="text"
            placeholder="Agregar nuevo artículo a la mochila..."
            value={newItemLabel}
            onChange={(e) => setNewItemLabel(e.target.value)}
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar</span>
          </button>
        </form>

        {/* Checklist items list */}
        <div className="space-y-2 max-h-[420px] overflow-y-auto no-scrollbar pt-1">
          {items.map((it) => (
            <div
              key={it.id}
              onClick={() => toggleItem(it.id)}
              className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                it.completed
                  ? 'bg-emerald-950/20 border-emerald-500/30 text-slate-300'
                  : 'bg-slate-950/60 border-slate-800 text-white hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-3">
                {it.completed ? (
                  <CheckSquare className="w-5 h-5 text-emerald-400 shrink-0" />
                ) : (
                  <Square className="w-5 h-5 text-slate-500 shrink-0" />
                )}
                <span className={`text-xs font-medium ${it.completed ? 'line-through text-slate-400' : ''}`}>
                  {it.label}
                </span>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteItem(it.id);
                }}
                className="text-slate-500 hover:text-red-400 p-1"
                title="Eliminar artículo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

      </div>

      {/* Emergency Contacts Manager Column */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
        
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <div className="p-2.5 bg-red-500/20 border border-red-500/40 rounded-xl text-red-400">
            <PhoneCall className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black tracking-tight text-white">
              Contactos de Emergencia
            </h2>
            <p className="text-xs text-slate-400">
              Números clave a la mano durante el evento.
            </p>
          </div>
        </div>

        {/* Add Contact Form */}
        <form onSubmit={addContact} className="space-y-2 text-xs">
          <input
            type="text"
            placeholder="Nombre (ej. Mamá, Cruz Roja)"
            value={newContactName}
            onChange={(e) => setNewContactName(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-red-500"
          />
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Teléfono"
              value={newContactPhone}
              onChange={(e) => setNewContactPhone(e.target.value)}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-red-500"
            />
            <button
              type="submit"
              className="bg-red-600 hover:bg-red-500 text-white px-3 py-2 rounded-xl font-bold flex items-center gap-1 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>Guardar</span>
            </button>
          </div>
        </form>

        {/* Contacts List */}
        <div className="space-y-2 max-h-[340px] overflow-y-auto no-scrollbar">
          {contacts.map((c) => (
            <div
              key={c.id}
              className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between gap-2"
            >
              <div>
                <span className="font-extrabold text-xs text-white block">{c.name}</span>
                <span className="text-xs font-black text-amber-400 tracking-wider block">{c.phone}</span>
                <span className="text-[10px] text-slate-500">{c.relation}</span>
              </div>

              <div className="flex items-center gap-1">
                <a
                  href={`tel:${c.phone}`}
                  className="p-2 bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white rounded-lg transition-colors"
                  title="Llamar directo"
                >
                  <PhoneCall className="w-4 h-4" />
                </a>
                <button
                  onClick={() => deleteContact(c.id)}
                  className="p-2 text-slate-500 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

      </div>

    </div>
  );
};
