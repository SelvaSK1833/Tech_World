import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Producting_routes } from './Producting_routes';

import Sign_in from "./pages/signin";
import Dashboard from './pages/dashboard';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Sign_in />} />
        <Route element={<Producting_routes />}>
          <Route path="/dashboard" element={<Dashboard />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;