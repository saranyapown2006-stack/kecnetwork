import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from './context/AuthContext';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Feed from './pages/Feed';
import Layout from './Layout';
import Network from './pages/Network';
import Notes from './pages/Notes';
import Events from './pages/Events';
import Messages from './pages/Messages';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { token, loading } = useContext(AuthContext);
  
  if (loading) return <div className="h-screen flex items-center justify-center text-slate-500">Loading...</div>;
  if (!token) return <Navigate to="/" />;
  
  return children;
};

function App() {
  const { token } = useContext(AuthContext);

  return (
    <Router>
      <div className="font-sans text-slate-900 bg-slate-50 min-h-screen">
        <Routes>
          <Route path="/" element={token ? <Navigate to="/feed" /> : <Login />} />
          <Route path="/register" element={token ? <Navigate to="/feed" /> : <Register />} />
          
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/feed" element={<Feed />} />
            <Route path="/network" element={<Network />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/events" element={<Events />} />
            <Route path="/messages" element={<Messages />} />
          </Route>
          
          {/* We will add more routes like /notes, /events, /chat later */}
        </Routes>
      </div>
    </Router>
  );
}

export default App;
