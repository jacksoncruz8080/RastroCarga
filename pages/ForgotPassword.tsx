
import React, { useState } from 'react';
import { Mail, ArrowLeft, Send, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Simulação de envio de e-mail
    setTimeout(() => {
      setSent(true);
      setLoading(false);
    }, 1500);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 font-sans">
      <div className="w-full max-w-md">
        <div className="mb-6">
          <Link to="/appRastroCarga/login" className="inline-flex items-center gap-2 text-slate-400 hover:text-blue-600 transition-colors text-sm font-medium">
            <ArrowLeft size={16} /> Voltar para o login
          </Link>
        </div>

        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-8">
          {!sent ? (
            <>
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-100 text-blue-600 mb-4">
                  <Send size={28} />
                </div>
                <h1 className="text-2xl font-bold text-slate-900">Recuperar Senha</h1>
                <p className="text-slate-500 mt-2">Insira seu e-mail e enviaremos um link de recuperação.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700 ml-1">E-mail cadastrado</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="email" 
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="seu@empresa.com"
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold py-4 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  {loading ? 'Enviando...' : 'Enviar Link de Recuperação'}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-4">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-blue-50 text-blue-600 mb-6 animate-bounce">
                <CheckCircle size={48} />
              </div>
              <h1 className="text-2xl font-bold text-slate-900 mb-2">Verifique seu E-mail</h1>
              <p className="text-slate-500 mb-8 px-4">
                Se o e-mail <strong>{email}</strong> estiver em nossa base, você receberá instruções de recuperação em instantes.
              </p>
              <Link 
                to="/login"
                className="block w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-4 rounded-xl transition-all"
              >
                Voltar ao Login
              </Link>
              <button 
                onClick={() => setSent(false)}
                className="mt-6 text-sm text-blue-600 font-medium hover:underline"
              >
                Tentar outro e-mail
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
