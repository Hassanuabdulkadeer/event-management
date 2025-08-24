import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  Calendar, 
  MapPin, 
  Users, 
  Plus,
  Search,
  Filter,
  Clock,
  User
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function EventList({ user }) {
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all'); // all, upcoming, past

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    filterEvents();
  }, [events, searchTerm, filter]);

  const fetchEvents = async () => {
    try {
      const response = await axios.get(`${API}/events`);
      setEvents(response.data);
    } catch (error) {
      console.error('Error fetching events:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterEvents = () => {
    let filtered = events;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(event =>
        event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.venue.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Date filter
    const now = new Date();
    if (filter === 'upcoming') {
      filtered = filtered.filter(event => new Date(event.date) > now);
    } else if (filter === 'past') {
      filtered = filtered.filter(event => new Date(event.date) <= now);
    }

    // Sort by date (upcoming first, then past events in reverse chronological order)
    filtered.sort((a, b) => {
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      
      if (dateA > now && dateB > now) {
        return dateA - dateB; // Upcoming events: earliest first
      } else if (dateA <= now && dateB <= now) {
        return dateB - dateA; // Past events: most recent first
      } else {
        return dateA > now ? -1 : 1; // Upcoming events before past events
      }
    });

    setFilteredEvents(filtered);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const isUpcoming = (dateString) => {
    return new Date(dateString) > new Date();
  };

  const handleRegister = async (eventId) => {
    try {
      await axios.post(`${API}/participants`, {
        event_id: eventId,
        user_email: user.email
      });
      // Refresh events to show updated registration status
      fetchEvents();
    } catch (error) {
      console.error('Error registering for event:', error);
      alert(error.response?.data?.detail || 'Failed to register for event');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <div className="loading-spinner mx-auto mb-4" />
          <p className="text-gray-600">Loading events...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 animate-fadeInUp">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Events</h1>
          <p className="text-gray-600">
            Discover and register for upcoming events
          </p>
        </div>
        {(user.role === 'admin' || user.role === 'staff') && (
          <Link
            to="/events/new"
            className="btn-primary inline-flex items-center mt-4 sm:mt-0"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Event
          </Link>
        )}
      </div>

      {/* Search and Filter */}
      <div className="card mb-8 animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search events..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input pl-12"
            />
          </div>
          <div className="flex items-center space-x-2">
            <Filter className="h-5 w-5 text-gray-400" />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="form-input min-w-[120px]"
            >
              <option value="all">All Events</option>
              <option value="upcoming">Upcoming</option>
              <option value="past">Past</option>
            </select>
          </div>
        </div>
      </div>

      {/* Events Grid */}
      {filteredEvents.length === 0 ? (
        <div className="text-center py-12 animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
          <Calendar className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No events found</h3>
          <p className="text-gray-600 mb-6">
            {searchTerm || filter !== 'all' 
              ? 'Try adjusting your search or filter criteria'
              : 'No events have been created yet'
            }
          </p>
          {(user.role === 'admin' || user.role === 'staff') && !searchTerm && filter === 'all' && (
            <Link to="/events/new" className="btn-primary inline-flex items-center">
              <Plus className="h-4 w-4 mr-2" />
              Create First Event
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((event, index) => (
            <div
              key={event.id}
              className="event-card animate-fadeInUp"
              style={{ animationDelay: `${0.3 + index * 0.1}s` }}
            >
              {/* Event Image */}
              <div className="event-image bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                {event.image_url ? (
                  <img 
                    src={event.image_url} 
                    alt={event.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Calendar className="h-12 w-12 text-white" />
                )}
              </div>

              {/* Event Content */}
              <div className="event-content">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="event-title">{event.title}</h3>
                  {isUpcoming(event.date) ? (
                    <span className="status-success">Upcoming</span>
                  ) : (
                    <span className="status-warning">Past</span>
                  )}
                </div>

                <p className="event-description">
                  {event.description.length > 100 
                    ? `${event.description.substring(0, 100)}...`
                    : event.description
                  }
                </p>

                {/* Event Details */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <Clock className="h-4 w-4 mr-2" />
                    {formatDate(event.date)}
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <MapPin className="h-4 w-4 mr-2" />
                    {event.venue}
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Users className="h-4 w-4 mr-2" />
                    Capacity: {event.capacity}
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <User className="h-4 w-4 mr-2" />
                    Host: {event.host_name}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex space-x-2">
                  <Link
                    to={`/events/${event.id}`}
                    className="btn-secondary flex-1 text-center"
                  >
                    View Details
                  </Link>
                  {user.role === 'participant' && isUpcoming(event.date) && (
                    <button
                      onClick={() => handleRegister(event.id)}
                      className="btn-primary flex-1"
                    >
                      Register
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}