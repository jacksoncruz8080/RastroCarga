
import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { 
  Plus, Package, MapPin, User, ChevronRight, Clock, X, 
  Save, Trash2, ShieldCheck, Search, Loader2, Target
} from 'lucide-react';
import * as api from '../src/api';

interface Delivery {
  id: number;
  code?: string;
  customer?: string;
  driver_id: number | null;
  driver_name?: string;
  status: 'PENDENTE' | 'EM_ROTA' | 'CHEGOU' | 'ENTREGUE' | 'CANCELADO' | 'DESVIO';
  eta?: string;
  origin?: string;
  origin_address?: string;
  dest?: string;
  dest_address?: string;
  dest_lat: number | null;
  dest_lng: number | null;
  share_token?: string;
  created_at?: string;
}

// Ícone personalizado para o destino no mini-mapa
const destIcon = L.divIcon({
  html: `<div class="bg-red-500 p-2 rounded-full border-2 border-white shadow-lg text-white"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>`,
  className: '',
  iconSize: [32, 32],
  iconAnchor: [16, 32]
});

// Componente para atualizar o centro do mapa programaticamente
const MapUpdater: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 15);
  }, [center, map]);
  return null;
};

// Componente para capturar cliques no mapa
const MapEvents: React.FC<{ onLocationSelect: (lat: number, lng: number) => void }> = ({ onLocationSelect }) => {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

const Deliveries: React.FC = () => {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState<Partial<Delivery> | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Estados para busca de endereço
  const [addressQuery, setAddressQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimeout = useRef<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [deliveriesData, usersData] = await Promise.all([
        api.getDeliveries(),
        api.getUsers()
      ]);
      setDeliveries(deliveriesData);
      setDrivers(usersData.filter((u: any) => u.role === 'MOTORISTA'));
    } catch (err) {
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Função para buscar endereços via Nominatim API
  const searchAddress = async (query: string) => {
    if (query.length < 3) return;
    setIsSearching(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=br&limit=5`);
      const data = await response.json();
      setSuggestions(data);
    } catch (error) {
      console.error('Erro ao buscar endereço:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddressInputChange = (val: string) => {
    setAddressQuery(val);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => searchAddress(val), 600);
  };

  const selectSuggestion = (s: any) => {
    setSelectedDelivery({
      ...selectedDelivery,
      dest: s.display_name,
      dest_lat: parseFloat(s.lat),
      dest_lng: parseFloat(s.lon)
    });
    setAddressQuery(s.display_name);
    setSuggestions([]);
  };

  const handleMapSelect = async (lat: number, lng: number) => {
    setSelectedDelivery({ ...selectedDelivery, dest_lat: lat, dest_lng: lng });
    
    // Geocodificação reversa para preencher o nome do endereço
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      const data = await response.json();
      if (data.display_name) {
        setAddressQuery(data.display_name);
        setSelectedDelivery(prev => ({ ...prev, dest: data.display_name, dest_lat: lat, dest_lng: lng }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenNew = () => {
    setAddressQuery('');
    setSelectedDelivery({
      id: 0,
      status: 'PENDENTE',
      driver_id: null,
      origin: '',
      dest: '',
      dest_lat: -23.5505,
      dest_lng: -46.6333
    });
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (delivery: Delivery) => {
    setAddressQuery(delivery.dest_address || delivery.dest || '');
    setSelectedDelivery({ ...delivery });
    setIsDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDelivery) return;

    const driver = drivers.find(d => d.id.toString() === selectedDelivery.driver_id?.toString());
    const deliveryToSave = {
      ...selectedDelivery,
      dest: addressQuery,
      driver_name: driver ? driver.name : 'Não atribuído'
    };

    try {
      if (selectedDelivery.id) {
        await api.updateDeliveryStatus(Number(selectedDelivery.id), selectedDelivery.status || 'PENDENTE');
      } else {
        const token = Math.random().toString(36).substring(2, 10);
        await api.createDelivery({
          origin_address: selectedDelivery.origin || '',
          dest_address: selectedDelivery.dest || addressQuery,
          dest_lat: selectedDelivery.dest_lat,
          dest_lng: selectedDelivery.dest_lng,
          status: selectedDelivery.status || 'PENDENTE',
          share_token: token,
        });
      }
      await loadData();
    } catch (err) {
      console.error('Error saving delivery:', err);
    }
    setIsDrawerOpen(false);
  };

  const handleDelete = async (id: string | number) => {
    if (!window.confirm('Excluir esta entrega?')) return;
    try {
      setDeliveries(prev => prev.filter(d => d.id !== id));
    } catch (err) {
      console.error('Error deleting:', err);
    }
  };

  return (
    <div className="p-8 relative min-h-full">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Operações de Entrega</h1>
          <p className="text-slate-500">Monitoramento e despacho em tempo real</p>
        </div>
        <button onClick={handleOpenNew} className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-blue-700 shadow-lg transition-all active:scale-95">
          <Plus size={20} />
          <span>Nova Entrega</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          <div className="text-center py-8 text-slate-500">Carregando...</div>
        ) : deliveries.length === 0 ? (
          <div className="text-center py-8 text-slate-500">Nenhuma entrega encontrada</div>
        ) : (
          deliveries.map(d => (
            <div key={d.id} onClick={() => handleOpenEdit(d)} className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-md transition-all cursor-pointer group">
              <div className="flex flex-col md:flex-row justify-between gap-6">
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center text-blue-600">
                    <Package size={24} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg font-bold text-slate-900">#{d.id}</span>
                      <StatusBadge status={d.status} />
                    </div>
                    <p className="text-slate-500 font-medium">{d.dest_address || d.dest || 'Sem endereço'}</p>
                  </div>
                </div>

                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <InfoRow icon={<User size={14}/>} label="Motorista" value={d.driver_name || 'Não atribuído'} color="blue" />
                  <InfoRow icon={<MapPin size={14}/>} label="Destino" value={d.dest_address || d.dest || '-'} color="red" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Coordenadas GPS</span>
                    <div className="flex items-center gap-1.5 text-xs font-mono text-slate-500">
                      {d.dest_lat?.toFixed(4)}, {d.dest_lng?.toFixed(4)}
                    </div>
                  </div>
                </div>
                <ChevronRight className="text-slate-300 group-hover:text-blue-500 transition-all self-center" />
              </div>
            </div>
          ))
        )}
      </div>

      {/* Drawer com Busca de Endereço e Mapa */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-[2000] flex justify-end">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsDrawerOpen(false)} />
          <div className="relative w-full max-w-xl bg-white h-full shadow-2xl flex flex-col p-8 overflow-y-auto space-y-6 animate-slide-in">
            <div className="flex justify-between items-center border-b pb-4">
              <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">Configurar Remessa</h2>
              <button onClick={() => setIsDrawerOpen(false)} className="p-2 hover:bg-slate-100 rounded-full"><X size={20}/></button>
            </div>
            
            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">ID</label>
                  <input type="text" value={selectedDelivery?.id || 'Novo'} disabled className="w-full p-3 bg-slate-50 border rounded-xl font-bold" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Status Operacional</label>
                  <select value={selectedDelivery?.status} onChange={e => setSelectedDelivery({...selectedDelivery, status: e.target.value as any})} className="w-full p-3 bg-slate-50 border rounded-xl font-bold">
                    <option value="PENDENTE">PENDENTE</option>
                    <option value="EM_ROTA">EM ROTA</option>
                    <option value="CHEGOU">CHEGOU</option>
                    <option value="ENTREGUE">ENTREGUE</option>
                    <option value="CANCELADO">CANCELADO</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Endereço de Origem</label>
                <input type="text" value={selectedDelivery?.origin_address || ''} onChange={e => setSelectedDelivery({...selectedDelivery, origin_address: e.target.value})} placeholder="Endereço de retirada" className="w-full p-3 bg-slate-50 border rounded-xl" />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Responsável pelo Transporte</label>
                <select 
                  value={selectedDelivery?.driver_id || ''} 
                  onChange={e => setSelectedDelivery({...selectedDelivery, driver_id: e.target.value ? Number(e.target.value) : null})}
                  className="w-full p-3 bg-slate-50 border rounded-xl font-medium"
                >
                  <option value="">Selecione um motorista...</option>
                  {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>

              {/* BUSCA DE ENDEREÇO AVANÇADA */}
              <div className="relative">
                <label className="text-xs font-bold text-slate-500 uppercase mb-1 block flex justify-between">
                  <span>Local de Entrega (GPS)</span>
                  <span className="text-blue-600 lowercase font-medium">Busque ou clique no mapa</span>
                </label>
                <div className="relative">
                  <Search className={`absolute left-3 top-1/2 -translate-y-1/2 ${isSearching ? 'text-blue-500' : 'text-slate-400'}`} size={18} />
                  <input 
                    type="text" 
                    value={addressQuery}
                    onChange={e => handleAddressInputChange(e.target.value)}
                    placeholder="Digite o nome da loja, rua ou estabelecimento..."
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all shadow-sm"
                  />
                  {isSearching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-blue-500" size={18} />}
                </div>

                {/* Lista de Sugestões */}
                {suggestions.length > 0 && (
                  <div className="absolute z-[3000] w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto">
                    {suggestions.map((s, i) => (
                      <div 
                        key={i} 
                        onClick={() => selectSuggestion(s)}
                        className="p-3 hover:bg-blue-50 cursor-pointer text-sm border-b last:border-0 border-slate-100 flex items-start gap-3 transition-colors"
                      >
                        <MapPin size={16} className="text-blue-500 shrink-0 mt-0.5" />
                        <span className="text-slate-700 leading-tight">{s.display_name}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* MINI MAPA PARA SELEÇÃO VISUAL */}
              <div className="h-64 rounded-2xl overflow-hidden border-2 border-slate-200 shadow-inner relative group">
                <MapContainer center={[selectedDelivery?.dest_lat || -23.5505, selectedDelivery?.dest_lng || -46.6333]} zoom={15} zoomControl={false} className="h-full w-full">
                  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  {selectedDelivery?.dest_lat && (
                    <>
                      <Marker position={[selectedDelivery.dest_lat, selectedDelivery.dest_lng]} icon={destIcon} />
                      <MapUpdater center={[selectedDelivery.dest_lat, selectedDelivery.dest_lng]} />
                    </>
                  )}
                  <MapEvents onLocationSelect={handleMapSelect} />
                </MapContainer>
                <div className="absolute top-3 left-3 z-[1000] bg-white/90 backdrop-blur px-2 py-1 rounded-lg text-[10px] font-bold text-slate-500 shadow-sm border pointer-events-none">
                  CLIQUE NO MAPA PARA AJUSTAR O PONTO EXATO
                </div>
                <div className="absolute bottom-3 right-3 z-[1000]">
                  <div className="bg-blue-600 text-white p-2 rounded-full shadow-lg"><Target size={16}/></div>
                </div>
              </div>

              <div className="flex gap-3 pt-6 border-t">
                <button type="button" onClick={() => setIsDrawerOpen(false)} className="flex-1 p-4 border border-slate-200 rounded-xl font-bold hover:bg-slate-50 transition-colors">Cancelar</button>
                <button onClick={handleSave} className="flex-1 p-4 bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 active:scale-95 transition-all flex items-center justify-center gap-2">
                  <Save size={18} />
                  <span>Finalizar Cadastro</span>
                </button>
              </div>
            </form>
            
            {selectedDelivery?.id && (
              <button onClick={() => handleDelete(selectedDelivery.id!)} className="text-red-500 text-sm font-bold flex items-center justify-center gap-2 hover:bg-red-50 p-2 rounded-lg transition-colors">
                <Trash2 size={16}/> 
                Excluir Registro
              </button>
            )}
          </div>
        </div>
      )}
      
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        .animate-slide-in { animation: slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
      `}</style>
    </div>
  );
};

const StatusBadge = ({ status }: { status: string }) => {
  const styles: any = { EM_ROTA: 'bg-blue-100 text-blue-700', PENDENTE: 'bg-slate-100 text-slate-700', ENTREGUE: 'bg-teal-100 text-teal-700' };
  return <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${styles[status] || 'bg-slate-100'}`}>{status}</span>;
};

const InfoRow = ({ icon, label, value, color }: { icon: any, label: string, value: string, color: string }) => (
  <div className="flex flex-col min-w-0">
    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">{label}</span>
    <div className={`flex items-center gap-1.5 text-sm font-semibold text-slate-700 truncate`}>
      <span className={`text-${color}-500 shrink-0`}>{icon}</span>
      <span className="truncate">{value || 'Não definido'}</span>
    </div>
  </div>
);

export default Deliveries;
