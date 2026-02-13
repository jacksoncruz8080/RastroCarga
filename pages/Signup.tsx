
import React, { useState, useContext } from 'react';
import { Truck, Mail, Lock, User, Building, ArrowLeft, CheckCircle, Shield } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';

const ROLES = [
  { value: 'CLIENTE', label: 'Cliente', desc: 'Acompanhe suas entregas' },
  { value: 'MOTORISTA', label: 'Motorista', desc: 'Gerencie entregas e rotas' },
];

const Signup: React.FC = () => {
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    org_name: '',
    role: 'CLIENTE'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role,
      });

      setStep(2);
    } catch (err: any) {
      setError(err.message || 'Erro ao criar conta');
    } finally {
      setLoading(false);
    }
  };

  const getRoleIcon = (role: string) => {
    switch(role) {
      case 'MOTORISTA': return <Truck size={20} />;
      default: return <User size={20} />;
    }
  };

  if (step === 2) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 font-sans">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 p-10 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-100 text-green-600 mb-6">
            <CheckCircle size={48} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Conta Criada!</h1>
          <p className="text-slate-500 mb-8">Sua empresa foi registrada com sucesso. Agora você já pode acessar a plataforma.</p>
          <button 
            onClick={() => navigate('/appRastroCarga/login')}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg transition-all"
          >
            Ir para o Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 font-sans">
      <div className="w-full max-w-md">
        <div className="mb-6">
          <Link to="/appRastroCarga/login" className="inline-flex items-center gap-2 text-slate-400 hover:text-blue-600 transition-colors text-sm font-medium">
            <ArrowLeft size={16} /> Voltar para o login
          </Link>
        </div>

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Comece Gratuitamente</h1>
          <p className="text-slate-500">Crie sua conta corporativa em segundos</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-3xl shadow-xl border border-slate-200 p-8 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700 ml-1 text-xs uppercase tracking-wider">Seu Nome</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                required
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                placeholder="Ex: João Silva"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700 ml-1 text-xs uppercase tracking-wider">Empresa / Organização</label>
            <div className="relative">
              <Building className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                required
                value={formData.org_name}
                onChange={e => setFormData({...formData, org_name: e.target.value})}
                placeholder="Ex: Logística Brasil S/A"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700 ml-1 text-xs uppercase tracking-wider">E-mail Profissional</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="email" 
                required
                value={formData.email}
                onChange={e => setFormData({...formData, email: e.target.value})}
                placeholder="nome@empresa.com"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700 ml-1 text-xs uppercase tracking-wider">Criar Senha</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="password" 
                required
                minLength={6}
                value={formData.password}
                onChange={e => setFormData({...formData, password: e.target.value})}
                placeholder="Mínimo 6 caracteres"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700 ml-1 text-xs uppercase tracking-wider">Perfil</label>
            <div className="grid grid-cols-2 gap-3">
              {ROLES.map((role) => (
                <label
                  key={role.value}
                  className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    formData.role === role.value 
                      ? 'border-blue-600 bg-blue-50 text-blue-700' 
                      : 'border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={role.value}
                    checked={formData.role === role.value}
                    onChange={e => setFormData({...formData, role: e.target.value})}
                    className="sr-only"
                  />
                  <div className={`mb-2 ${formData.role === role.value ? 'text-blue-600' : 'text-slate-400'}`}>
                    {getRoleIcon(role.value)}
                  </div>
                  <span className="font-bold text-sm">{role.label}</span>
                  <span className="text-[10px] text-slate-500 text-center mt-1">{role.desc}</span>
                </label>
              ))}
            </div>
          </div>

          <p className="text-[10px] text-slate-400 px-1 leading-relaxed">
            Ao clicar em Criar Conta, você concorda com nossos <a href="#" className="text-blue-600 underline">Termos de Uso</a> e <a href="#" className="text-blue-600 underline">Privacidade</a>.
          </p>

          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold py-4 rounded-xl shadow-lg transition-all"
          >
            {loading ? 'Processando...' : 'Criar Minha Conta'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Signup;
