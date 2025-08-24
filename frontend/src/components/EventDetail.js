import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { 
  Calendar, 
  MapPin, 
  Users, 
  Clock,
  User,
  Edit,
  Trash2,
  ArrowLeft,
  QrCode,
  UserPlus,
  Download
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function EventDetail({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchEventDetails();
  }, [id]);

  const fetchEventDetails = async () => {
    try {
      const eventResponse = await axios.get(`${API}/events/${id}`);
      setEvent(eventResponse.data);

      // Fetch participants if user is admin/staff
      if (user.role === 'admin' || user.role === 'staff') {
        try {
          const participantsResponse = await axios.get(`${API}/events/${id}/participants`);
          setParticipants(participantsResponse.data);
        } catch (error) {
          console.error('Error fetching participants:', error);
        }
      }
    } catch (error) {
      console.error('Error fetching event details:', error);
      setError('Event not found');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setRegistering(true);
    try {
      await axios.post(`${API}/participants`, {
        event_id: id,
        user_email: user.email
      });
      fetchEventDetails(); // Refresh to show updated registration
    } catch (error) {
      console.error('Error registering for event:', error);
      alert(error.response?.data?.detail || 'Failed to register for event');
    } finally {
      setRegistering(false);
    }
  };

  const handleDelete = async () => {
    console.log('Delete button clicked for event:', id);
    if (window.confirm('Are you sure you want to delete this event?')) {
      console.log('User confirmed deletion');
      try {
        console.log('Sending delete request to:', `${API}/events/${id}`);
        const response = await axios.delete(`${API}/events/${id}`);
        console.log('Delete response:', response);
        alert('Event deleted successfully!');
        navigate('/events');
      } catch (error) {
        console.error('Error deleting event:', error);
        alert(`Failed to delete event: ${error.response?.data?.detail || error.message}`);
      }
    } else {
      console.log('User cancelled deletion');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const isUpcoming = (dateString) => {
    return new Date(dateString) > new Date();
  };

  const isUserRegistered = () => {
    return participants.some(p => p.user_email === user.email);
  };

  const canEditEvent = () => {
    console.log('canEditEvent check:', {
      userRole: user.role,
      userId: user.id,
      eventHostId: event?.host_id,
      isAdmin: user.role === 'admin',
      isHostStaff: user.role === 'staff' && event?.host_id === user.id
    });
    return user.role === 'admin' || (user.role === 'staff' && event?.host_id === user.id);
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <div className="loading-spinner mx-auto mb-4" />
          <p className="text-gray-600">Loading event details...</p>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Event Not Found</h3>
          <p className="text-gray-600 mb-6">The event you're looking for doesn't exist or has been removed.</p>
          <Link to="/events" className="btn-primary">
            Back to Events
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8 animate-fadeInUp">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </button>
        
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between">
          <div className="mb-4 sm:mb-0">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{event.title}</h1>
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              <div className="flex items-center">
                <User className="h-4 w-4 mr-1" />
                <span>Hosted by {event.host_name}</span>
              </div>
              {isUpcoming(event.date) ? (
                <span className="status-success">Upcoming</span>
              ) : (
                <span className="status-warning">Past Event</span>
              )}
            </div>
          </div>
          
          {canEditEvent() && (
            <div className="flex space-x-2">
              <button className="btn-secondary flex items-center">
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </button>
              <button 
                onClick={handleDelete}
                className="btn-secondary text-red-600 hover:bg-red-50 flex items-center"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Event Image */}
          <div className="card animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
            <div className="aspect-video bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
              {event.image_url ? (
                <img 
                  src={event.image_url} 
                  alt={event.title}
                  className="w-full h-full object-cover rounded-lg"
                />
              ) : (
                <Calendar className="h-16 w-16 text-white" />
              )}
            </div>
          </div>

          {/* Description */}
          <div className="card animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
            <h2 className="text-xl font-bold text-gray-900 mb-4">About This Event</h2>
            <p className="text-gray-700 leading-relaxed whitespace-pre-line">
              {event.description}
            </p>
          </div>

          {/* Participants (Admin/Staff only) */}
          {(user.role === 'admin' || user.role === 'staff') && (
            <div className="card animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">
                  Participants ({participants.length}/{event.capacity})
                </h2>
                <div className="flex space-x-2">
                  <Link 
                    to={`/events/${id}/participants`}
                    className="btn-secondary text-sm flex items-center"
                  >
                    <UserPlus className="h-4 w-4 mr-1" />
                    Manage
                  </Link>
                  <button className="btn-secondary text-sm flex items-center">
                    <Download className="h-4 w-4 mr-1" />
                    Export
                  </button>
                </div>
              </div>
              
              {participants.length === 0 ? (
                <p className="text-gray-600 text-center py-4">No participants yet</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {participants.slice(0, 10).map((participant) => (
                    <div key={participant.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">{participant.user_name}</p>
                        <p className="text-sm text-gray-600">{participant.user_email}</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          participant.status === 'attended' 
                            ? 'bg-green-100 text-green-800'
                            : participant.status === 'registered'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {participant.status}
                        </span>
                      </div>
                    </div>
                  ))}
                  {participants.length > 10 && (
                    <p className="text-sm text-gray-500 text-center pt-2">
                      and {participants.length - 10} more...
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Event Details */}
          <div className="card animate-fadeInUp" style={{ animationDelay: '0.4s' }}>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Event Details</h3>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <Calendar className="h-5 w-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-600">Date & Time</p>
                  <p className="font-medium text-gray-900">{formatDate(event.date)}</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <MapPin className="h-5 w-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-600">Venue</p>
                  <p className="font-medium text-gray-900">{event.venue}</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <Users className="h-5 w-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-600">Capacity</p>
                  <p className="font-medium text-gray-900">
                    {participants.length}/{event.capacity} registered
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Registration / QR Code */}
          <div className="card animate-fadeInUp" style={{ animationDelay: '0.5s' }}>
            {user.role === 'participant' ? (
              isUpcoming(event.date) ? (
                isUserRegistered() ? (
                  <div className="text-center">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Users className="h-8 w-8 text-green-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">You're Registered!</h3>
                    <p className="text-gray-600 mb-4">We'll see you at the event.</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Register for Event</h3>
                    <button
                      onClick={handleRegister}
                      disabled={registering || participants.length >= event.capacity}
                      className="btn-primary w-full"
                    >
                      {registering ? 'Registering...' : 
                       participants.length >= event.capacity ? 'Event Full' : 'Register Now'}
                    </button>
                  </div>
                )
              ) : (
                <div className="text-center">
                  <Clock className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600">This event has already occurred.</p>
                </div>
              )
            ) : (
              event.qr_code && (
                <div className="text-center">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Check-in QR Code</h3>
                  <div className="qr-container mx-auto mb-4">
                    <img src={event.qr_code} alt="Event QR Code" className="w-32 h-32" />
                  </div>
                  <p className="text-sm text-gray-600">
                    Participants can scan this code to check in
                  </p>
                  <Link to="/scan" className="btn-secondary mt-3 flex items-center justify-center">
                    <QrCode className="h-4 w-4 mr-2" />
                    Open Scanner
                  </Link>
                </div>
              )
            )}
          </div>

          {/* Quick Actions */}
          {(user.role === 'admin' || user.role === 'staff') && (
            <div className="card animate-fadeInUp" style={{ animationDelay: '0.6s' }}>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Link 
                  to={`/events/${id}/participants`}
                  className="btn-secondary w-full flex items-center justify-center"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Manage Participants
                </Link>
                <Link 
                  to="/scan"
                  className="btn-secondary w-full flex items-center justify-center"
                >
                  <QrCode className="h-4 w-4 mr-2" />
                  Scan QR Codes
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}