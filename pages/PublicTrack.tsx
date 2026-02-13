
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Package, Truck, MapPin, Clock, Loader2 } from 'lucide-react';
import * as api from '../src/api';

const PublicTrack: React.FC = () => {
  const { token } = useParams();
  const [delivery, setDelivery] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [currentLat, setCurrentLat] = useState(-23.5505);
  const [currentLng, setCurrentLng] = useState(-46.6333);

  useEffect(() => {
    const loadDelivery = async () => {
      if (!token) return;
      try {
        const data = await api.getDeliveryByToken(token);
        setDelivery(data);
        if (data.dest_lat && data.dest_lng) {
          setCurrentLat(data.dest_lat);
          setCurrentLng(data.dest_lng);
        }
      } catch (err) {
        setError('Entrega não encontrada');
      } finally {
        setLoading(false);
      }
    };
    loadDelivery();
  }, [token]);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin text-blue-600" size={40} />
      </div>
    );
  }

  if (error || !delivery) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <p className="text-red-500 font-bold text-xl">{error || 'Entrega não encontrada'}</p>
          <p className="text-slate-400 mt-2">Verifique o link de rastreamento</p>
        </div>
      </div>
    );
  }

  const getStatusLabel = (status: string) => {
    const labels: any = {
      PENDENTE: 'PENDENTE',
      EM_ROTA: 'EM ROTA',
      CHEGOU: 'CHEGOU',
      ENTREGUE: 'ENTREGUE',
      CANCELADO: 'CANCELADO'
    };
    return labels[status] || status;
  };

  return (
    <div className="h-screen flex flex-col">
      <header className="bg-white border-b p-4 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-2 rounded text-white"><Truck size={20}/></div>
          <div>
            <h1 className="font-bold text-slate-800">RastroCarga Acompanhamento</h1>
            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Acesso Seguro por Token</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">ID da Entrega</p>
          <p className="font-bold text-slate-800">#{delivery.id}</p>
        </div>
      </header>

      <div className="flex-1 relative">
        <MapContainer center={[currentLat, currentLng]} zoom={15} style={{ height: '100%', width: '100%' }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <Marker position={[currentLat, currentLng]}>
            <Popup>Destino da entrega</Popup>
          </Marker>
        </MapContainer>

        {/* Floating Info Card */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-[90%] max-w-md bg-white rounded-2xl shadow-2xl z-[1000] p-6 overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-blue-600"></div>
          
          <div className="flex justify-between items-start mb-6">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400">Status Atual</span>
              <h2 className="text-2xl font-black text-blue-600">{getStatusLabel(delivery.status)}</h2>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                <MapPin size={20} />
              </div>
              <div>
                <p className="text-xs text-slate-400 font-bold uppercase">Endereço de Entrega</p>
                <p className="text-sm font-bold text-slate-800">{delivery.dest_address || 'Não definido'}</p>
              </div>
            </div>
          </div>

          <p className="mt-6 text-center text-[10px] text-slate-400 font-medium italic">
            Token: {delivery.share_token}
          </p>
        </div>
      </div>
    </div>
  );
};

export default PublicTrack;
