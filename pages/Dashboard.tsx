
import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { Search, Filter, AlertTriangle, Clock, Truck, User, Navigation } from 'lucide-react';
import * as api from '../src/api';

const createDriverIcon = (name: string) => {
  return L.divIcon({
    html: `
      <div class="relative group">
        <div class="w-10 h-10 rounded-full bg-blue-600 text-white border-4 border-white shadow-xl flex items-center justify-center transform group-hover:scale-110 transition-transform">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17h4V5H2v12h3m15 0h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>
        </div>
        <div class="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] font-bold px-2 py-1 rounded whitespace-nowrap shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">
          ${name}
        </div>
        <div class="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full animate-pulse"></div>
      </div>
    `,
    className: '',
    iconSize: [40, 40],
    iconAnchor: [20, 20]
  });
};

const Dashboard: React.FC = () => {
  const [livePings, setLivePings] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const deliveriesData = await api.getDeliveries();
        setDeliveries(deliveriesData);
      } catch (err) {
        console.error('Error loading deliveries:', err);
      }
    };

    loadData();

    const updateData = () => {
      const pingsMap = JSON.parse(localStorage.getItem('live_pings') || '{}');
      const pingsArray = Object.values(pingsMap);
      setLivePings(pingsArray);
    };

    updateData();
    const interval = setInterval(() => {
      updateData();
      loadData();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-full flex flex-col lg:flex-row">
      <div className="w-full lg:w-80 bg-white border-r border-slate-200 flex flex-col shrink-0">
        <div className="p-4 border-b">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input type="text" placeholder="Filtrar motorista..." className="w-full pl-9 pr-4 py-2 bg-slate-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
            <span>Motoristas Online</span>
            <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full">{livePings.length}</span>
          </div>
        </div>

        <div className="flex-1 overflow-auto divide-y">
          {livePings.map((ping: any, idx) => {
            const activeDelivery = deliveries.find((d: any) => d.driver_name === ping.name && d.status === 'EM_ROTA');
            return (
              <div key={idx} className="p-4 hover:bg-slate-50 transition-colors border-l-4 border-blue-600">
                <div className="flex justify-between items-start mb-1">
                  <span className="font-bold text-slate-800">{ping.name}</span>
                  <span className="text-[10px] text-green-600 font-bold flex items-center gap-1"><Navigation size={10} /> AO VIVO</span>
                </div>
                {activeDelivery ? (
                  <p className="text-xs text-blue-600 font-bold mb-2 flex items-center gap-1"><Truck size={12}/> #{activeDelivery.id} - {activeDelivery.dest_address}</p>
                ) : (
                  <p className="text-xs text-slate-400 italic mb-2">Sem entrega ativa em rota</p>
                )}
                <div className="flex items-center gap-4 text-[10px] text-slate-400">
                  <span className="flex items-center gap-1"><Clock size={10}/> {new Date(ping.timestamp).toLocaleTimeString()}</span>
                  <span className="flex items-center gap-1 font-bold text-slate-600">{Math.round(ping.speed * 3.6)} km/h</span>
                </div>
              </div>
            );
          })}
          {livePings.length === 0 && (
            <div className="p-8 text-center text-slate-400">
              <User size={32} className="mx-auto mb-2 opacity-20" />
              <p className="text-sm">Nenhum motorista compartilhando GPS no momento.</p>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 relative">
        <MapContainer center={[-23.5505, -46.6333]} zoom={13} zoomControl={false} className="z-10">
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {livePings.map((ping: any, idx) => (
            <Marker key={idx} position={[ping.lat, ping.lng]} icon={createDriverIcon(ping.name)}>
              <Popup>
                <div className="p-1">
                  <p className="font-bold text-blue-600">{ping.name}</p>
                  <p className="text-[10px] text-slate-500">Última atualização: {new Date(ping.timestamp).toLocaleTimeString()}</p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};

export default Dashboard;
