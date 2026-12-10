import { Route } from 'react-router-dom';
import Dashboard from '../../pages/nexguard/Dashboard';
import Clients from '../../pages/nexguard/Clients';
import Keys from '../../pages/nexguard/Keys';
import Threats from '../../pages/nexguard/Threats';
import Payments from '../../pages/nexguard/Payments';
import Plans from '../../pages/nexguard/Plans';
import Legal from '../../pages/nexguard/Legal';
import Health from '../../pages/nexguard/Health';
import Settings from '../../pages/nexguard/Settings';

const routes = (
  <>
    <Route index element={<Dashboard />} />
    <Route path="dashboard" element={<Dashboard />} />
    <Route path="clients" element={<Clients />} />
    <Route path="keys" element={<Keys />} />
    <Route path="threats" element={<Threats />} />
    <Route path="payments" element={<Payments />} />
    <Route path="plans" element={<Plans />} />
    <Route path="legal" element={<Legal />} />
    <Route path="health" element={<Health />} />
    <Route path="settings" element={<Settings />} />
  </>
);

export default routes;