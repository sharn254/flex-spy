import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import Tracker from './components/Tracker';
import { ErrorBoundary } from './components/ErrorBoundary';
import Gate from './components/Gate';

export default function App() {
  return (
    <ErrorBoundary>
      <Router>
        <Routes>
          <Route path="/" element={<Gate><Dashboard /></Gate>} />
          <Route path="/track/:ownerId/:deviceId" element={<Tracker />} />
        </Routes>
      </Router>
    </ErrorBoundary>
  );
}
