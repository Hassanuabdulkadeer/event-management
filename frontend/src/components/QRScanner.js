import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  ArrowLeft, 
  QrCode, 
  Camera,
  CheckCircle,
  XCircle,
  Scan
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function QRScanner({ user }) {
  const navigate = useNavigate();
  const [isScanning, setIsScanning] = useState(false);
  const [lastScannedCode, setLastScannedCode] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [manualEventId, setManualEventId] = useState('');
  const [manualUserId, setManualUserId] = useState('');
  const [processing, setProcessing] = useState(false);

  // Simplified QR scanner - in a real app, you'd use a library like react-qr-scanner
  const handleManualCheckIn = async (e) => {
    e.preventDefault();
    if (!manualEventId || !manualUserId) return;

    setProcessing(true);
    try {
      await axios.post(`${API}/events/${manualEventId}/checkin/${manualUserId}`);
      setScanResult({
        success: true,
        message: 'Participant checked in successfully!'
      });
      setManualEventId('');
      setManualUserId('');
    } catch (error) {
      setScanResult({
        success: false,
        message: error.response?.data?.detail || 'Failed to check in participant'
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleSimulatedScan = async () => {
    // Simulate QR code scanning
    const mockEventId = 'event-123';
    const mockUserId = 'user-456';
    
    setProcessing(true);
    try {
      await axios.post(`${API}/events/${mockEventId}/checkin/${mockUserId}`);
      setScanResult({
        success: true,
        message: 'Participant checked in successfully!'
      });
    } catch (error) {
      setScanResult({
        success: false,
        message: error.response?.data?.detail || 'Failed to check in participant'
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8 animate-fadeInUp">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </button>
        
        <div className="text-center">
          <div className="mx-auto h-16 w-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center mb-4">
            <QrCode className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">QR Code Scanner</h1>
          <p className="text-gray-600">
            Scan participant QR codes for event check-in
          </p>
        </div>
      </div>

      {/* Scanner Section */}
      <div className="space-y-6">
        {/* Camera Scanner (Placeholder) */}
        <div className="card animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
          <div className="text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Camera Scanner</h2>
            
            {!isScanning ? (
              <div className="py-12">
                <div className="w-32 h-32 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-6">
                  <Camera className="h-16 w-16 text-gray-400" />
                </div>
                <p className="text-gray-600 mb-6">
                  Click the button below to start scanning QR codes
                </p>
                <button
                  onClick={() => setIsScanning(true)}
                  className="btn-primary flex items-center mx-auto"
                >
                  <Scan className="h-4 w-4 mr-2" />
                  Start Camera
                </button>
              </div>
            ) : (
              <div className="py-12">
                <div className="w-64 h-64 bg-black rounded-lg flex items-center justify-center mx-auto mb-6 relative">
                  <div className="absolute inset-4 border-2 border-white rounded-lg"></div>
                  <div className="text-white text-sm">Camera View</div>
                </div>
                <p className="text-gray-600 mb-6">
                  Point your camera at a QR code to scan
                </p>
                <div className="flex space-x-3 justify-center">
                  <button
                    onClick={handleSimulatedScan}
                    className="btn-primary"
                    disabled={processing}
                  >
                    {processing ? 'Processing...' : 'Simulate Scan'}
                  </button>
                  <button
                    onClick={() => setIsScanning(false)}
                    className="btn-secondary"
                  >
                    Stop Camera
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Manual Check-in */}
        <div className="card animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Manual Check-in</h2>
          <p className="text-gray-600 mb-6">
            If scanning isn't working, you can manually check in participants
          </p>
          
          <form onSubmit={handleManualCheckIn} className="space-y-4">
            <div className="form-group">
              <label className="form-label">Event ID</label>
              <input
                type="text"
                value={manualEventId}
                onChange={(e) => setManualEventId(e.target.value)}
                className="form-input"
                placeholder="Enter event ID"
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">User ID</label>
              <input
                type="text"
                value={manualUserId}
                onChange={(e) => setManualUserId(e.target.value)}
                className="form-input"
                placeholder="Enter user ID"
                required
              />
            </div>
            
            <button
              type="submit"
              disabled={processing}
              className="btn-primary w-full"
            >
              {processing ? 'Processing...' : 'Check In Participant'}
            </button>
          </form>
        </div>

        {/* Scan Result */}
        {scanResult && (
          <div className={`card animate-fadeIn ${scanResult.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
            <div className="flex items-center justify-center">
              {scanResult.success ? (
                <CheckCircle className="h-8 w-8 text-green-600 mr-3" />
              ) : (
                <XCircle className="h-8 w-8 text-red-600 mr-3" />
              )}
              <div>
                <h3 className={`text-lg font-semibold ${scanResult.success ? 'text-green-900' : 'text-red-900'}`}>
                  {scanResult.success ? 'Success!' : 'Error'}
                </h3>
                <p className={`${scanResult.success ? 'text-green-700' : 'text-red-700'}`}>
                  {scanResult.message}
                </p>
              </div>
            </div>
            <button
              onClick={() => setScanResult(null)}
              className="mt-4 text-sm text-gray-600 hover:text-gray-800 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Instructions */}
        <div className="card animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Instructions</h3>
          <ul className="text-sm text-gray-600 space-y-2">
            <li>• Use the camera scanner to scan QR codes from event details pages</li>
            <li>• Each QR code contains event information for quick check-in</li>
            <li>• If camera scanning fails, use manual check-in with event and user IDs</li>
            <li>• Participants must be registered for the event to check in successfully</li>
            <li>• Check-in status will be updated immediately in the participant list</li>
          </ul>
        </div>
      </div>
    </div>
  );
}