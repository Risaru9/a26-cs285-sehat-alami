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
import { getAuth } from './chatApi';
import './App.css';
import './styles/WorkspaceTheme.css';

function App() {
  const path=window.location.pathname;
  if(path==='/register') return <RegisterPage />;
  const auth=getAuth();
  if(path==='/login'||!auth) return <LoginPage />;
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
