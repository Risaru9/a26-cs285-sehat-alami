import ChatbotPage from './components/ChatbotPage';
import SettingsPage from './components/SettingsPage';
import LivePotential from './components/LivePotential';
import DashboardPage from './components/DashboardPage';
import LiveCustomers from './components/LiveCustomers';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import LiveBooking from './components/LiveBooking';
import LiveRecords from './components/LiveRecords';
import DashboardLayout from './layouts/DashboardLayout';
import { useEffect,useState } from 'react';
import { apiRequest,authKey,clearAuth,storeAuth } from './chatApi';
import './App.css';
import './styles/WorkspaceTheme.css';

function App() {
  const path=window.location.pathname;
  const publicPage=path==='/login'||path==='/register';
  const [session,setSession]=useState(null);
  const [checked,setChecked]=useState(publicPage);
  const [error,setError]=useState('');
  useEffect(()=>{
    if(publicPage){clearAuth();return;}
    let active=true;
    sessionStorage.removeItem(authKey);
    apiRequest('/auth/me').then(auth=>{if(active){storeAuth(auth);setSession(auth);setChecked(true);}})
      .catch(error=>{if(active){if(error.status!==401)setError(error.message);setChecked(true);}});
    return()=>{active=false;};
  },[publicPage]);
  if(path==='/register') return <RegisterPage />;
  if(path==='/login')return <LoginPage/>;
  if(!checked)return <main className="login-page"><p role="status">Memeriksa sesi akun…</p></main>;
  if(error)return <main className="login-page"><div role="alert"><p>{error}</p><button onClick={()=>window.location.reload()}>Coba lagi</button></div></main>;
  if(!session)return <LoginPage/>;
  const auth=session;
  const pages={
    '/dashboard':[DashboardPage,'dashboard-home-layout'],
    '/booking':[LiveBooking,'booking-layout'],
    '/pengingat-booking':[LiveBooking,'reminder-booking-layout'],
    '/rekam-medis':[LiveRecords,'record-layout'],
    '/pelanggan':[LiveCustomers,'customer-layout'],
    '/potensi-pelanggan':[LivePotential,'potential-layout'],
    '/chatbot-ai':[ChatbotPage,'chatbot-layout'],
    '/pengaturan':[SettingsPage,'settings-layout'],
  };
  const allowed=auth.user.role==='admin'||['/dashboard','/potensi-pelanggan','/chatbot-ai','/pengaturan'].includes(path);
  const [Page,layout]=allowed&&pages[path]?pages[path]:pages['/dashboard'];
  return <DashboardLayout className={layout} scrollToTopKey={path}><Page remindersOnly={path==='/pengingat-booking'}/></DashboardLayout>;
}
export default App;
